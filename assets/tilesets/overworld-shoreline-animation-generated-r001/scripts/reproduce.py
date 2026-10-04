#!/usr/bin/env python3
"""Verify archived generated water animation; --output writes a NEW external directory.

Python 3.10+, Pillow 10.1+, NumPy. No network or image generation on replay.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
import PIL
from PIL import Image, ImageDraw, ImageFont

BATCH = Path(__file__).resolve().parents[1]
ROOT = BATCH.parents[2]
CONFIG = json.loads((BATCH/'source/conversion.json').read_text())
STATIC = ROOT/CONFIG['static_batch']
PREFIX = BATCH.name
PAL = np.array([list(bytes.fromhex(c[1:])) for c in json.loads((BATCH/'palette.json').read_text())['colors']], dtype=np.int32)
WATER = np.array([57,115,139],dtype=np.uint8)
GRASS = np.array([86,132,71],dtype=np.uint8)

def digest(b): return hashlib.sha256(b).hexdigest()
def write_json(p,d):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def rgba(a): return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def nearest(a):
    return PAL[((a.astype(np.int32)[...,None,:]-PAL)**2).sum(axis=-1).argmin(axis=-1)].astype(np.uint8)
def quantize(im,size):
    return rgba(nearest(np.array(im.convert('RGB').resize(size,Image.Resampling.BOX))))
def source(name):
    c=CONFIG['images'][name];p=BATCH/'source'/c['path']
    assert digest(p.read_bytes())==c['sha256'],name
    im=Image.open(p).convert('RGBA');assert list(im.size)==c['size'],name
    if 'reused_from_repository_path' in c:
        assert p.read_bytes()==(ROOT/c['reused_from_repository_path']).read_bytes(),name
    return im
def tile_id(mask,frame): return mask if frame==0 else 17+(frame-1)*16+mask
def name_for(mask,frame):
    return f'shore_{mask:02d}_f{frame}' if mask<15 else ('water' if frame==0 else f'water_frame_{frame:02d}')
def compose(water,strip,mask):
    out=water.copy();deep=np.ones((32,32),dtype=bool)
    for y in range(32):
        for x in range(32):
            ds=[y if not mask&1 else 99,31-x if not mask&2 else 99,31-y if not mask&4 else 99,x if not mask&8 else 99]
            direction=int(np.argmin(ds));distance=ds[direction]
            if distance<8:
                out[y,x]=strip[distance,x if direction in (0,2) else y];deep[y,x]=False
    return rgba(out),deep
def validate_edges(tiles,size):
    central=full=land=0;corners=0;low,high=size//4,size*3//4
    for f in range(4):
        for m in range(16):
            a=np.array(tiles[tile_id(m,f)])
            for bit,e in [(1,a[0]),(2,a[:,-1]),(4,a[-1]),(8,a[:,0])]:
                if not m&bit:
                    assert np.all(e[:,:3]==GRASS),(size,f,m,bit)
                    land+=size
            for g in range(4):
                for n in range(16):
                    b=np.array(tiles[tile_id(n,g)])
                    for compatible,same,e1,e2 in [
                        (m&2 and n&8,(m&5)==(n&5),a[:,-1],b[:,0]),
                        (m&4 and n&1,(m&10)==(n&10),a[-1],b[0])]:
                        if not compatible:continue
                        assert np.array_equal(e1[low:high],e2[low:high]),(size,f,m,g,n)
                        central+=high-low
                        if same:
                            assert np.array_equal(e1,e2),(size,f,m,g,n)
                            full+=size
                        elif not np.array_equal(e1,e2):corners+=1
    return {'size':size,'frame_pairs':16,'central_lane_pixels':central,'same_corner_full_edge_pixels':full,'closed_land_edge_pixels':land,'known_different_corner_context_mismatch_pairs':corners,'scope':'All phase pairs; central lanes for all compatible shapes; full edge only with equal corner context. 4-neighbor diagonal limitation retained.'}
def build():
    for key in CONFIG['images']:source(key)
    water=[np.array(source('water-f0-32.png').convert('RGB'))]
    extras={};adjustments=[]
    for f in range(1,4):
        raw=quantize(source(f'water-f{f}.png').crop(CONFIG['images'][f'water-f{f}.png']['crop']),(32,32))
        a=np.array(raw.convert('RGB'));before=a.copy()
        a[:2]=a[-2:]=WATER;a[:,:2]=a[:,-2:]=WATER
        coords=np.argwhere(np.any(before!=a,axis=2))
        adjustments.append({'frame':f,'changed_pixels':len(coords),'pixels':[{'x':int(x),'y':int(y),'before':before[y,x].tolist(),'after':a[y,x].tolist()} for y,x in coords]})
        extras[f'evidence/water-f{f}-pre-edge-32.png']=raw
        extras[f'evidence/water-f{f}-component-32.png']=rgba(a);water.append(a)
    strip=np.array(source('shore-strip-32x8.png').convert('RGB'))
    tiles={32:{16:source('grass-32.png')},16:{}}
    tiles[16][16]=quantize(tiles[32][16],(16,16))
    for size in (32,16):
        with Image.open(STATIC/f'generated-{size}/source/grass_context.png') as old:
            assert old.convert('RGBA').tobytes()==tiles[size][16].tobytes(),('grass changed',size)
    masks={};temporal=[]
    for m in range(16):
        for f in range(4):
            im,deep=compose(water[f],strip,m);i=tile_id(m,f)
            tiles[32][i]=im;tiles[16][i]=quantize(im,(16,16));masks[m]=deep
        oldmask=Image.open(STATIC/f'masks/shore_{m:02d}_deep-water-32.png').convert('L')
        assert np.array_equal(np.array(oldmask)>0,deep)
        extras[f'masks/shore_{m:02d}_deep-water-32.png']=Image.fromarray(deep.astype(np.uint8)*255)
        for size in (32,16):
            ims=[tiles[size][tile_id(m,f)] for f in range(4)]
            old=Image.open(STATIC/f'generated-{size}/source/{name_for(m,0)}.png').convert('RGBA')
            assert old.tobytes()==ims[0].tobytes(),('f0 changed',m,size)
            assert len({digest(im.tobytes()) for im in ims})==4,('duplicate phase',m,size)
            region=deep if size==32 else deep.reshape(16,2,16,2).all(axis=(1,3))
            base=np.array(ims[0]);changes=[]
            for f,im in enumerate(ims):
                a=np.array(im);assert np.array_equal(a[~region],base[~region]),('bank changed',size,m,f)
                assert np.array_equal(a[0],base[0]) and np.array_equal(a[-1],base[-1])
                assert np.array_equal(a[:,0],base[:,0]) and np.array_equal(a[:,-1],base[:,-1])
                delta=int(np.any(a!=np.array(ims[(f+1)%4]),axis=2).sum());assert delta>0
                changes.append(delta)
            temporal.append({'size':size,'mask':m,'unique_frames':4,'fixed_bank_pixels':int((~region).sum()),'bank_changes':0,'edge_changes':0,'transition_changed_pixels_f0_f1_f2_f3_f0':changes,'wrap_to_largest_internal_ratio':round(changes[-1]/max(changes[:-1]),3)})
    outputs=dict(extras);jsons={};images=[]
    sample=json.loads((STATIC/'generated-32/sample-map.json').read_text())
    sample['note']='閲覧専用の水際アニメーション配置。f0の論理IDで配置し、16定義を同じ時刻で再生。gameplayへ適用しません。'
    samples={}
    for size in (32,16):
        folder=f'generated-{size}';cid=f'{PREFIX}-{size}';atlas=Image.new('RGBA',(8*size,9*size));entries=[]
        for i in range(65):
            m,f=(i,0) if i<17 else ((i-17)%16,1+(i-17)//16)
            name='grass_context' if i==16 else name_for(m,f)
            im=tiles[size][i];a=np.array(im);colors={tuple(x) for x in a[:,:,:3].reshape(-1,3)}
            assert colors<={tuple(x) for x in PAL.tolist()} and np.all(a[:,:,3]==255)
            atlas.paste(im,((i%8)*size,(i//8)*size))
            meta={'kind':'generated','path':f'source/{name}.png','derived':size==16,'conversion_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json'}
            if i==16:
                meta.update({'reused_support_only':True,'original_repository_path':CONFIG['images']['grass-32.png']['reused_from_repository_path']})
            else:
                meta.update({'mask':m,'frame':f,'water_original_repository_path':f'assets/tilesets/{PREFIX}/source/'+('reference/water-f0-original.png' if f==0 else f'generated/water-f{f}.png'),'fixed_bank_repository_path':f'assets/tilesets/{PREFIX}/source/reference/shore-strip-32x8.png','composition':'generated water in archived deep-water mask; fixed bank'})
                if f==0:meta['reused_from_repository_path']=f'{CONFIG["static_batch"]}/generated-{size}/source/{name}.png'
            if size==16:meta['derived_from']={'tileset_id':PREFIX+'-32','tile_id':i,'size':{'width':32,'height':32}}
            entries.append({'id':i,'name':name,'note':'草地 / 既存表示補助' if i==16 else f'水系 {m:02d} / f{f}',
                            'tags':['candidate','generated','reused-context' if i==16 else 'water-animation'],
                            'group':'context' if i==16 else 'water','source':meta,'rect':{'x':(i%8)*size,'y':(i//8)*size,'w':size,'h':size}})
            outputs[f'{folder}/source/{name}.png']=im
            images.append({'path':f'{folder}/source/{name}.png','size':[size,size],'colors':len(colors),'opaque':True,'rgba_sha256':digest(im.tobytes())})
        animations=[{'id':f'generated-water-{m:02d}','frames':[tile_id(m,f) for f in range(4)],'durations_ms':CONFIG['duration_ms'],'loop':True} for m in range(16)]
        manifest={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'生成水際16形状 × 4フレーム / {size}px / candidate','tile_size':{'width':size,'height':size},
                  'atlas':{'image':'atlas.png','width':size*8,'height':size*9,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':animations,
                  'autotiles':[{'id':'generated-water-edge','mode':'bitmask-4','members':{str(m):m for m in range(16)}}],
                  'groups':[{'id':'water','name':'水際・水面アニメーション'},{'id':'context','name':'配置用の既存草地'}],
                  'provenance':{'method':'image-generation-to-pixels-and-fixed-bank-composition','status':'candidate','user_approved':False,'frames':'f0..f3','static_f0_pixel_preserved':True}}
        production={'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':cid,'status':'candidate','user_approved':False,'tiles':65,'water_shapes':16,'water_frames':64,'new_frames':48,'reused_static_frames':16,'reused_context_tiles':1,'tile_size':size,'derived':size==16,'master_collection_id':PREFIX+'-32','method':'image-generation-to-pixels-and-fixed-bank-composition','manual_aipaint_used':False,'dither':False,
                    'pipeline':['three built-in edits of archived f0 water original','full-image BOX32','nearest common16 palette','outer2px water normalization','fixed archived bank and deep-water masks']+(['assembled32 BOX16 and nearest palette'] if size==16 else []),
                    'limitations':['4近傍の斜め内角制約は静止版と同じ。','全タイルで同じ位相の水面が反復し、ランダム位相や流向はありません。','表示65枚のうちf0の16枚と草地1枚は再利用です。','candidate。正式採用や既存マップへの自動適用は行いません。']}
        jsons[f'{folder}/manifest.json']=manifest;jsons[f'{folder}/production.json']=production;jsons[f'{folder}/sample-map.json']=sample;outputs[f'{folder}/atlas.png']=atlas
        frames=[]
        for f in range(4):
            im=Image.new('RGBA',(sample['width']*size,sample['height']*size))
            for c in sample['cells']:
                i=16 if c['tile_id']==16 else tile_id(c['tile_id'],f)
                im.paste(tiles[size][i],(c['x']*size,c['y']*size))
            frames.append(im);outputs[f'evidence/sample-map-{size}-f{f}.png']=im
        outputs[f'{folder}/sample-map.png']=frames[0];samples[size]=frames
    report={'format':'dq1editor-water-animation-validation','version':1,'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},'new_frames_per_size':48,'reused_static_frames_per_size':16,'water_shapes':16,'frames_per_shape':4,'duration_ms':CONFIG['duration_ms'],'cycle_ms':sum(CONFIG['duration_ms']),'images':images,'adjustments':adjustments,'temporal':temporal,'edges':[validate_edges(tiles[size],size) for size in (32,16)]}
    return outputs,jsons,report,tiles,samples
def to_indexed(im):
    a=np.array(im.convert('RGB'));indices=((a.astype(np.int32)[...,None,:]-PAL)**2).sum(axis=-1).argmin(axis=-1).astype(np.uint8)
    assert np.array_equal(PAL[indices].astype(np.uint8),a)
    p=Image.fromarray(indices).convert('P');p.putpalette(PAL.flatten().tolist()+[0]*(768-PAL.size));return p
def gif_frames(samples,size):
    scale=2 if size==32 else 3
    return [to_indexed(im.resize((im.width*scale,im.height*scale),Image.Resampling.NEAREST)) for im in samples[size]]
def save_previews(out,tiles,samples):
    font=ImageFont.load_default(size=16)
    for size in (32,16):
        board=Image.new('RGB',(744,16*116+55),'#142022');d=ImageDraw.Draw(board)
        d.text((12,12),f'{size}px / 16 shapes x 4 phases / 180ms each / candidate',font=font,fill='#E7D9AC')
        for m in range(16):
            y=50+m*116;d.text((8,y+25),f'{m:02d}',font=font,fill='#E7D9AC')
            for f in range(4):
                x=55+f*170;im=tiles[size][tile_id(m,f)];board.paste(im.resize((96,96),Image.Resampling.NEAREST),(x,y));board.paste(im,(x+102,y));d.text((x+102,y+38),f'f{f}',font=font,fill='#92A0A0')
        board.save(out/f'evidence/contact-sheet-{size}.png')
        fs=gif_frames(samples,size);fs[0].save(out/f'evidence/sample-map-{size}-loop.gif',save_all=True,append_images=fs[1:],duration=CONFIG['duration_ms'],loop=0,disposal=2,optimize=False)
def run(out):
    outputs,jsons,report,tiles,samples=build();target=out or BATCH
    for path,im in outputs.items():
        p=target/path
        if out:p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
        else:
            with Image.open(p) as saved:assert saved.size==im.size and saved.convert('RGBA').tobytes()==im.convert('RGBA').tobytes(),path
    for path,d in jsons.items():
        if out:write_json(target/path,d)
        else:assert json.loads((target/path).read_text())==d,path
    if out:save_previews(out,tiles,samples);write_json(out/'evidence/pixel-validation.json',report)
    else:
        saved=json.loads((BATCH/'evidence/pixel-validation.json').read_text());saved.pop('runtime');current=dict(report);current.pop('runtime');assert saved==current
    for size in (32,16):
        expected=gif_frames(samples,size)
        with Image.open(target/f'evidence/sample-map-{size}-loop.gif') as gif:
            assert gif.n_frames==4 and gif.info['loop']==0
            for f in range(4):
                gif.seek(f);assert gif.info['duration']==CONFIG['duration_ms'][f]
                assert gif.convert('RGB').tobytes()==expected[f].convert('RGB').tobytes(),('GIF pixels',size,f)
    return report
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output',type=Path);args=parser.parse_args();out=args.output.resolve() if args.output else None
    if out:
        if out.exists() or out==BATCH or BATCH in out.parents:parser.error('--output must be NEW and outside the archived batch')
        out.mkdir(parents=True)
    r=run(out);print(json.dumps({'passed':True,'new_frames_per_size':48,'source_pngs':len(r['images']),'all32_animation_sets_four_distinct':True,'bank_changes':0,'edge_changes':0,'edges':r['edges'],'wrap_ratio_range':[min(t['wrap_to_largest_internal_ratio'] for t in r['temporal']),max(t['wrap_to_largest_internal_ratio'] for t in r['temporal'])]}))
