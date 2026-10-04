#!/usr/bin/env python3
"""Rebuild static 4-neighbor shores from archived generated artwork.

Default: verify saved PNG pixels and metadata without writing. --output: a NEW
directory outside this batch. Requires Python 3.10+, Pillow 10.1+, NumPy.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
import PIL
from PIL import Image, ImageDraw, ImageFont

BATCH = Path(__file__).resolve().parents[1]
CONFIG = json.loads((BATCH/'source/conversion.json').read_text())
PAL_DATA = json.loads((BATCH/'palette.json').read_text())
PAL = np.array([list(bytes.fromhex(c[1:])) for c in PAL_DATA['colors']], dtype=np.int32)
WATER = np.array([57,115,139], dtype=np.uint8)
GRASS = np.array([86,132,71], dtype=np.uint8)
NAMES = [f'shore_{m:02d}_f0' for m in range(15)] + ['water', 'grass_context']
PREFIX = 'overworld-shoreline-generated-r001'


def nearest(a):
    d = ((a.astype(np.int32)[...,None,:]-PAL)**2).sum(axis=-1)
    return PAL[d.argmin(axis=-1)].astype(np.uint8)


def quantize(im, size):
    return Image.fromarray(nearest(np.array(im.convert('RGB').resize(size,Image.Resampling.BOX)))).convert('RGBA')


def rgba(a):
    return Image.fromarray(a.astype(np.uint8)).convert('RGBA')


def write_json(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')


def source(name):
    c=CONFIG['images'][name];p=BATCH/'source'/c['path']
    assert hashlib.sha256(p.read_bytes()).hexdigest()==c['sha256'],name
    im=Image.open(p).convert('RGBA');assert list(im.size)==c['size']
    return im


def make_components():
    water_raw=quantize(source('water-v2').crop(CONFIG['water_crop']),(32,32))
    water=np.array(water_raw.convert('RGB'))
    water[:2]=water[-2:]=WATER;water[:,:2]=water[:,-2:]=WATER
    strip_raw=quantize(source('north_shore').crop(CONFIG['shore_crop']),(32,8))
    strip=np.array(strip_raw.convert('RGB'))
    strip[:2]=GRASS
    for offset in range(2):
        p=(strip[:,offset].astype(np.int32)+strip[:,-1-offset])//2
        strip[:,offset]=strip[:,-1-offset]=nearest(p)
    grass=source('grass_a-32')
    return water,strip,grass,water_raw,strip_raw


def compose(water,strip,mask):
    tile=water.copy();deep=np.ones((32,32),dtype=np.uint8)*255
    for y in range(32):
        for x in range(32):
            ds=[y if not mask&1 else 99,31-x if not mask&2 else 99,
                31-y if not mask&4 else 99,x if not mask&8 else 99]
            direction=int(np.argmin(ds));distance=ds[direction]
            if distance<8:
                tangent=x if direction in [0,2] else y
                tile[y,x]=strip[distance,tangent];deep[y,x]=0
    return rgba(tile),Image.fromarray(deep)


def sample_layout():
    """A visual lake, narrow rivers, bays and a separate one-cell pond."""
    rows=[
        '........................',
        '...................#....',
        '..#########........#....',
        '..#########.....####....',
        '..#########........#....',
        '..#########........#....',
        '..#########........#....',
        '..###..####.....####....',
        '..###..####.....#.......',
        '..#########.....#.......',
        '..#########.....######..',
        '......##................',
        '......##...........#....',
        '......######............',
        '........................',
    ]
    assert len({len(r) for r in rows})==1
    water={(x,y) for y,r in enumerate(rows) for x,v in enumerate(r) if v=='#'}
    cells=[]
    for y in range(len(rows)):
        for x in range(len(rows[0])):
            mask=sum(bit for dx,dy,bit in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)] if (x+dx,y+dy) in water)
            cells.append({'x':x,'y':y,'tile_id':mask if (x,y) in water else 16})
    return {'format':'dq1editor-tileset-preview','version':1,'width':len(rows[0]),'height':len(rows),
            'cells':cells,'note':'visual専用の池・湖・細い川・湾・内角限界の確認用。gameplayへ適用しません。'}


def verify_edges(tiles,size):
    a={m:np.array(tiles[m]) for m in range(17)}
    central=full=land=0;corner_mismatches=0;example=None
    low,high=size//4,size-size//4
    for m in range(16):
        assert np.all(a[m][:,:,3]==255)
        for bit,edge in [(1,a[m][0]),(2,a[m][:,-1]),(4,a[m][-1]),(8,a[m][:,0])]:
            if not m&bit:
                assert np.all(edge[:,:3]==GRASS),(size,m,bit)
                land+=len(edge)
    for m in range(16):
        for n in range(16):
            for compatible,same_context,e1,e2 in [
                (m&2 and n&8,(m&5)==(n&5),a[m][:,-1],a[n][:,0]),
                (m&4 and n&1,(m&10)==(n&10),a[m][-1],a[n][0])]:
                if not compatible:continue
                assert np.array_equal(e1[low:high],e2[low:high]),(size,m,n)
                central+=high-low
                if same_context:
                    assert np.array_equal(e1,e2),(size,m,n)
                    full+=size
                elif not np.array_equal(e1,e2):
                    corner_mismatches+=1
                    if example is None:example={'first_mask':m,'second_mask':n}
    return {'size':size,'central_lane_pixel_comparisons':central,
            'same_corner_context_full_edge_pixel_comparisons':full,
            'land_edge_pixel_comparisons':land,
            'different_corner_context_pairs_with_corner_mismatch':corner_mismatches,
            'limitation_example':example,'scope':'4-neighbor central lanes; full edges only when adjacent corner context agrees'}


def rebuild(out):
    for name in CONFIG['images']:source(name)
    water,strip,grass,water_raw,strip_raw=make_components()
    tiles={32:{},16:{}};masks={}
    for m in range(16):
        tile,mask=compose(water,strip,m);tiles[32][m]=tile;masks[m]=mask
        tiles[16][m]=quantize(tile,(16,16))
    tiles[32][16]=grass;tiles[16][16]=quantize(grass,(16,16))
    base_sample=sample_layout()
    report={'format':'dq1editor-shoreline-validation','version':1,
            'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},
            'new_water_shapes':16,'reused_ground_support':1,'frame':'f0 only',
            'images':[],'edges':[],'adjustments':[]}
    for name,raw,adjusted in [('water',water_raw,water),('north_shore_strip',strip_raw,strip)]:
        before=np.array(raw.convert('RGB'));coords=np.argwhere(np.any(before!=adjusted,axis=2))
        report['adjustments'].append({'component':name,'changed_pixels':len(coords),
            'pixels':[{'x':int(x),'y':int(y),'before':before[y,x].tolist(),'after':adjusted[y,x].tolist()} for y,x in coords]})
    for size in [32,16]:
        report['edges'].append(verify_edges(tiles[size],size))
        folder=f'generated-{size}';cid=f'{PREFIX}-{size}'
        atlas=Image.new('RGBA',(4*size,5*size))
        entries=[]
        for m,name in enumerate(NAMES):
            im=tiles[size][m];a=np.array(im);colors={tuple(p) for p in a[:,:,:3].reshape(-1,3)}
            assert colors<={tuple(p) for p in PAL.tolist()}
            atlas.paste(im,((m%4)*size,(m//4)*size))
            meta={'kind':'generated','path':f'source/{name}.png','derived':size==16,
                  'conversion_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json',
                  'composition':'source strip transformed over generated water; nearest closed edge'}
            if m==16:
                meta.update({'reused_support_only':True,'original_repository_path':'assets/tilesets/method-comparison-r001/generated-32/source/grass_a.png'})
            else:
                meta.update({'water_original_repository_path':f'assets/tilesets/{PREFIX}/source/generated/water-v2.png',
                             'shore_original_repository_path':f'assets/tilesets/{PREFIX}/source/generated/north_shore.png',
                             'mask':m,'frame':0})
            if size==16:meta['derived_from']={'tileset_id':PREFIX+'-32','tile_id':m,'size':{'width':32,'height':32}}
            entries.append({'id':m,'name':name,'note':f'水際 {m:02d} / 静止f0' if m<15 else ('水面 / 静止f0' if m==15 else '草地 / 既存比較版の表示補助'),
                            'tags':['candidate','generated','shoreline' if m<16 else 'reused-context'],
                            'group':'water' if m<16 else 'context','source':meta,
                            'rect':{'x':(m%4)*size,'y':(m//4)*size,'w':size,'h':size}})
            report['images'].append({'path':f'{folder}/source/{name}.png','size':[size,size],
                                    'colors':len(colors),'opaque':True,'rgba_sha256':hashlib.sha256(im.tobytes()).hexdigest()})
        manifest={'format':'dq1editor-tileset','version':1,'tileset_id':cid,
                  'name':f'生成水際16形状 / 静止f0 / {size}px / candidate',
                  'tile_size':{'width':size,'height':size},
                  'atlas':{'image':'atlas.png','width':size*4,'height':size*5,'margin':0,'spacing':0,'packing':'row-major'},
                  'tiles':entries,'animations':[],
                  'autotiles':[{'id':'generated-water-edge','mode':'bitmask-4','members':{str(m):m for m in range(16)}}],
                  'groups':[{'id':'water','name':'水際・水面'},{'id':'context','name':'配置用の既存草地'}],
                  'provenance':{'method':'image-generation-to-pixels-and-recorded-composition','status':'candidate','user_approved':False,'frame':'f0 only'}}
        production={'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':cid,
                    'status':'candidate','user_approved':False,'tiles':17,'new_water_shapes':16,'reused_context_tiles':1,
                    'tile_size':size,'derived':size==16,'master_collection_id':PREFIX+'-32',
                    'method':'image-generation-to-pixels-and-recorded-composition',
                    'pipeline':['generate water + north shore','recorded crops','BOX32 water / BOX32x8 shore','nearest shared16 palette',
                                'recorded edge normalization','nearest closed edge composition with rotations/reflections']
                                +(['BOX16 from assembled32','same nearest palette'] if size==16 else []),
                    'dither':False,'manual_aipaint_used':False,
                    'limitations':['静止f0の16形状です。残り48フレームは未制作です。','4近傍中央接続を検証。斜め内角や任意の角文脈で全辺が一致する47タイル方式ではありません。',
                                   'grass_contextは配置用の既存素材です。新しい地形制作数へ足しません。','候補です。既定マップへ自動適用しません。']}
        sample_image=Image.new('RGBA',(base_sample['width']*size,base_sample['height']*size))
        for c in base_sample['cells']:sample_image.paste(tiles[size][c['tile_id']],(c['x']*size,c['y']*size))
        outputs={**{f'source/{n}.png':tiles[size][m] for m,n in enumerate(NAMES)},'atlas.png':atlas,'sample-map.png':sample_image}
        for path,im in outputs.items():
            target=(out or BATCH)/folder/path
            if out:target.parent.mkdir(parents=True,exist_ok=True);im.save(target)
            else:
                with Image.open(target) as saved:assert saved.size==im.size and saved.convert('RGBA').tobytes()==im.tobytes(),path
        for path,data in [('manifest.json',manifest),('production.json',production),('sample-map.json',base_sample)]:
            target=(out or BATCH)/folder/path
            if out:write_json(target,data)
            else:assert json.loads(target.read_text())==data,path
    # A wave must still occupy multiple pixels, not disappear into the blue field.
    a=np.array(tiles[16][15]);report['water16_nonbase_pixels']=int(np.count_nonzero(np.any(a[:,:,:3]!=WATER,axis=2)))
    assert report['water16_nonbase_pixels']>=8
    if not out:
        components={'water-pre-edge-32.png':water_raw,'shore-strip-pre-edge-32x8.png':strip_raw,
                    'water-component-32.png':rgba(water),'shore-strip-component-32x8.png':rgba(strip)}
        for filename,expected in components.items():
            with Image.open(BATCH/'evidence'/filename) as saved:
                assert saved.size==expected.size and saved.convert('RGBA').tobytes()==expected.convert('RGBA').tobytes(),filename
        for m,expected in masks.items():
            with Image.open(BATCH/'masks'/f'shore_{m:02d}_deep-water-32.png') as saved:
                assert saved.size==expected.size and saved.convert('L').tobytes()==expected.tobytes(),m
    if out:
        ev=out/'evidence';ev.mkdir(exist_ok=True)
        water_raw.save(ev/'water-pre-edge-32.png');strip_raw.save(ev/'shore-strip-pre-edge-32x8.png')
        rgba(water).save(ev/'water-component-32.png');rgba(strip).save(ev/'shore-strip-component-32x8.png')
        (out/'masks').mkdir(exist_ok=True)
        for m,im in masks.items():im.save(out/'masks'/f'shore_{m:02d}_deep-water-32.png')
        font=ImageFont.load_default(size=17)
        board=Image.new('RGB',(1040,800),'#142022');d=ImageDraw.Draw(board)
        d.text((20,12),'Generated shoreline / static f0 / candidate / N1 E2 S4 W8',font=font,fill='#E7D9AC')
        d.text((20,40),'32px masters',font=font,fill='#92A0A0');d.text((535,40),'16px derivatives',font=font,fill='#92A0A0')
        for size,left in [(32,20),(16,535)]:
            for m in range(16):
                x=left+(m%4)*125;y=72+(m//4)*178
                board.paste(tiles[size][m].resize((112,112),Image.Resampling.NEAREST),(x,y))
                d.text((x,y+117),f'mask {m:02d}',font=font,fill='#E7D9AC')
                board.paste(tiles[size][m],(x,y+141))
        board.save(ev/'contact-sheet.png')
        with Image.open(out/'generated-16/sample-map.png') as im:im.resize((1152,720),Image.Resampling.NEAREST).save(ev/'sample-map-16-preview.png')
        # Intentionally expose the 4-neighbor concave corner limitation.
        corner=Image.new('RGBA',(32,32));corner.paste(tiles[16][6],(0,0));corner.paste(tiles[16][8],(16,0));corner.paste(tiles[16][1],(0,16));corner.paste(tiles[16][16],(16,16))
        corner.resize((256,256),Image.Resampling.NEAREST).save(ev/'four-neighbor-inner-corner-limit.png')
        write_json(ev/'pixel-validation.json',report)
    return report


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path);args=p.parse_args()
    out=args.output.resolve() if args.output else None
    if out:
        if out.exists() or out==BATCH or BATCH in out.parents:p.error('--output must be NEW and outside this batch')
        out.mkdir(parents=True)
    r=rebuild(out)
    print(json.dumps({'passed':True,'water_shapes':16,'context':1,'rgba_images':len(r['images']),
                      'water16_nonbase_pixels':r['water16_nonbase_pixels'],'edges':r['edges']}))


if __name__=='__main__':main()
