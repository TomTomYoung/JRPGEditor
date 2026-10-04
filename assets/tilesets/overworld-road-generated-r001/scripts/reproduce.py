#!/usr/bin/env python3
"""Verify generated road candidates. --output writes a NEW directory outside this batch.
Python 3.10+, Pillow 10.1+, NumPy. Replay uses only archived images.
"""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
import PIL
from PIL import Image,ImageDraw,ImageFont
BATCH=Path(__file__).resolve().parents[1];ROOT=BATCH.parents[2];PREFIX=BATCH.name
C=json.loads((BATCH/'source/conversion.json').read_text())
PAL=np.array([list(bytes.fromhex(c[1:])) for c in json.loads((BATCH/'palette.json').read_text())['colors']],dtype=np.int32)
GRASS=PAL[3].astype(np.uint8);DIRT=PAL[8].astype(np.uint8);BORDER=PAL[7].astype(np.uint8)
NAMES=['path_isolated','path_end_n','path_end_e','path_corner_ne','path_end_s','path_vertical','path_corner_se','path_t_nes','path_end_w','path_corner_nw','path_horizontal','path_t_new','path_corner_sw','path_t_nsw','path_t_esw','path_cross','grass_context']
def digest(b):return hashlib.sha256(b).hexdigest()
def rgba(a):return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def nearest(a):return PAL[((a.astype(np.int32)[...,None,:]-PAL)**2).sum(axis=-1).argmin(axis=-1)].astype(np.uint8)
def quantize(im,size):return rgba(nearest(np.array(im.convert('RGB').resize(size,Image.Resampling.BOX))))
def write_json(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def source(name):
    x=C['images'][name];p=BATCH/'source'/x['path'];assert digest(p.read_bytes())==x['sha256'],name
    im=Image.open(p).convert('RGBA');assert list(im.size)==x['size']
    if 'reused_from_repository_path' in x:assert p.read_bytes()==(ROOT/x['reused_from_repository_path']).read_bytes()
    return im
def soil(a):return np.any(np.all(a[...,None,:]==PAL[C['port_warp']['road_palette_indices']],axis=-1),axis=-1)
def rotate_mask(mask,turns):
    for _ in range(turns):mask=((mask<<1)&15)|(mask>>3)
    return mask
def normalize(raw,mask):
    a=np.array(raw.convert('RGB'));warps=[]
    for k,bit in enumerate([1,2,4,8]):
        if not mask&bit:continue
        r=np.rot90(a,k).copy()
        for d in range(C['port_warp']['depth']):
            row=r[d].copy();xs=np.flatnonzero(soil(row));assert len(xs)>1,(mask,bit,d)
            lo,hi=int(xs[0]),int(xs[-1]);assert 0<lo<hi<31,(mask,bit,d,lo,hi)
            weight=(8-d)/8;left=int(np.floor(lo+(11-lo)*weight+.5));right=int(np.floor(hi+(20-hi)*weight+.5))
            mapping=np.interp(np.arange(32),[0,left,right,31],[0,lo,hi,31]);indices=np.floor(mapping+.5).astype(int)
            r[d]=row[indices];warps.append({'edge_bit':bit,'depth':d,'source_bounds':[lo,hi],'target_bounds':[left,right],'source_x_for_target':indices.tolist()})
        a=np.rot90(r,-k).copy()
    profile=np.tile(GRASS,(32,1));profile[11:21]=DIRT;profile[[10,21]]=BORDER
    for k,bit in enumerate([1,2,4,8]):
        r=np.rot90(a,k).copy();r[:2]=profile if mask&bit else GRASS;a=np.rot90(r,-k).copy()
    before=np.array(raw.convert('RGB'));coords=np.argwhere(np.any(before!=a,axis=2))
    changes=[{'x':int(x),'y':int(y),'before':before[y,x].tolist(),'after':a[y,x].tolist()} for y,x in coords]
    return rgba(a),{'mask':mask,'warps':warps,'changed_pixels':len(coords),'pixels':changes}
def layout():
    roads=set()
    def line(x1,y1,x2,y2):
        assert x1==x2 or y1==y2
        roads.update((x,y) for y in range(min(y1,y2),max(y1,y2)+1) for x in range(min(x1,x2),max(x1,x2)+1))
    for edge in [(3,3,12,3),(12,3,12,11),(12,11,3,11),(3,11,3,3),(1,7,21,7),(8,1,8,14),(17,2,17,12),(17,3,21,3),(21,3,21,11),(21,11,17,11),(1,5,3,5),(12,9,14,9)]:line(*edge)
    line(5,3,5,5);line(5,9,5,11)
    roads.add((22,14))
    cells=[]
    for y in range(16):
        for x in range(24):
            mask=sum(bit for dx,dy,bit in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)] if (x+dx,y+dy) in roads)
            cells.append({'x':x,'y':y,'tile_id':mask if (x,y) in roads else 16})
    return {'format':'dq1editor-tileset-preview','version':1,'width':24,'height':16,'cells':cells,'note':'閲覧専用の道路網。孤立路・行き止まり・角・T字・十字を含む。gameplayへ適用しません。'}
def topology(im,mask):
    a=np.array(im.convert('RGB'));road=soil(a);size=len(a);seed=(size//2,size//2);assert road[seed],('center not road',mask,size)
    seen={seed};queue=[seed]
    while queue:
        y,x=queue.pop()
        for dy,dx in [(-1,0),(0,1),(1,0),(0,-1)]:
            p=(y+dy,x+dx)
            if 0<=p[0]<size and 0<=p[1]<size and road[p] and p not in seen:seen.add(p);queue.append(p)
    connected=np.zeros((size,size),bool)
    for p in seen:connected[p]=True
    actual=sum(bit for bit,e in [(1,connected[0]),(2,connected[:,-1]),(4,connected[-1]),(8,connected[:,0])] if e.any())
    assert actual==mask,('topology',size,mask,actual)
    return {'size':size,'mask':mask,'center_component_pixels':len(seen),'actual_exit_bits':actual}
def edges(tiles,size):
    arrays={m:np.array(im) for m,im in tiles.items()};open_pixels=closed_pixels=land_pixels=0
    for m in range(16):
        a=arrays[m]
        for bit,e in [(1,a[0]),(2,a[:,-1]),(4,a[-1]),(8,a[:,0])]:
            if not m&bit:assert np.all(e[:,:3]==GRASS);land_pixels+=size
        for n in range(16):
            b=arrays[n]
            for first,second,e1,e2 in [(bool(m&2),bool(n&8),a[:,-1],b[:,0]),(bool(m&4),bool(n&1),a[-1],b[0])]:
                if first!=second:continue
                assert np.array_equal(e1,e2),(size,m,n,first)
                if first:open_pixels+=size
                else:closed_pixels+=size
    return {'size':size,'open_pair_full_edge_pixels':open_pixels,'closed_pair_full_edge_pixels':closed_pixels,'closed_to_grass_pixels':land_pixels,'scope':'all full edges with reciprocal equal open/closed state; no diagonal-dependent shoreline corners'}
def build():
    for name in C['images']:source(name)
    extraction=json.loads((BATCH/'source/reference/comparison-extraction.json').read_text())
    original=source('comparison-atlas.png')
    for mask in C['connection_adjusted_existing_masks']:
        name=C['base_sources'][str(mask)];crop=next(x['box_xyxy'] for x in extraction['crops'] if x['id']==name.removesuffix('.png'))
        assert quantize(original.crop(crop),(32,32)).tobytes()==source(name).tobytes(),('comparison crop mismatch',mask)
    bases={};raws={};adjustments=[]
    for key,name in C['base_sources'].items():
        mask=int(key);im=source(name)
        if 'crop' in C['images'][name]:im=quantize(im.crop(C['images'][name]['crop']),(32,32))
        raws[mask]=im;bases[mask],record=normalize(im,mask);adjustments.append(record)
    tiles32={};origins={}
    for base,turns in [(0,[0]),(1,[0,1,2,3]),(3,[0,1,2,3]),(5,[0]),(7,[0,1,2,3]),(10,[0]),(15,[0])]:
        for turn in turns:
            mask=rotate_mask(base,turn);assert mask not in tiles32
            tiles32[mask]=rgba(np.rot90(np.array(bases[base].convert('RGB')),-turn));origins[mask]={'base_mask':base,'clockwise_degrees':turn*90,'source_image':C['base_sources'][str(base)]}
    assert set(tiles32)==set(range(16));tiles32[16]=source('grass_a.png')
    tiles={32:tiles32,16:{m:quantize(im,(16,16)) for m,im in tiles32.items()}}
    for size in (32,16):
        with Image.open(ROOT/f'assets/tilesets/method-comparison-r001/generated-{size}/source/grass_a.png') as old:
            assert old.convert('RGBA').tobytes()==tiles[size][16].tobytes(),('grass changed',size)
    outputs={};jsons={};report={'format':'dq1editor-road-validation','version':1,'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},'new_topology_masks':C['new_shape_masks'],'adjusted_existing_masks':C['connection_adjusted_existing_masks'],'adjustments':adjustments,'images':[],'topology':[],'edges':[],'old_ports':[]}
    for mask,im in raws.items():
        outputs[f'evidence/base-{mask:02d}-pre-adjustment-32.png']=im;outputs[f'evidence/base-{mask:02d}-adjusted-32.png']=bases[mask]
        before=np.array(im);after=np.array(bases[mask]);diff=np.zeros_like(before);diff[np.any(before!=after,axis=2)]=[231,217,172,255]
        outputs[f'evidence/base-{mask:02d}-changed-pixels-32.png']=Image.fromarray(diff)
        if mask in C['connection_adjusted_existing_masks']:
            a=np.array(im.convert('RGB'));report['old_ports'].append({'mask':mask,'name':NAMES[mask],'soil_positions':{label:np.flatnonzero(soil(e)).tolist() for label,e in [('north',a[0]),('east',a[:,-1]),('south',a[-1]),('west',a[:,0])]}})
    sample=layout();report['sample_masks']=sorted({c['tile_id'] for c in sample['cells'] if c['tile_id']!=16})
    assert report['sample_masks']==list(range(16))
    for size in (32,16):
        assert len({digest(tiles[size][m].tobytes()) for m in range(16)})==16
        folder=f'generated-{size}';cid=f'{PREFIX}-{size}';atlas=Image.new('RGBA',(size*4,size*5));entries=[]
        for m in range(17):
            im=tiles[size][m];a=np.array(im);colors={tuple(p) for p in a[:,:,:3].reshape(-1,3)};assert colors<={tuple(p) for p in PAL.tolist()} and np.all(a[:,:,3]==255)
            if m<16:report['topology'].append(topology(im,m))
            atlas.paste(im,((m%4)*size,(m//4)*size));name=NAMES[m]
            meta={'kind':'generated','path':f'source/{name}.png','derived':size==16,'conversion_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json'}
            if m<16:
                o=origins[m];meta.update(o);meta['mask']=m;meta['original_repository_path']=f'assets/tilesets/{PREFIX}/source/'+C['images'][o['source_image']]['path'];meta['comparison_original_repository_path']=C['images']['comparison-atlas.png']['reused_from_repository_path'];meta['new_topology_slot']=m in C['new_shape_masks']
            else:meta.update({'reused_support_only':True,'original_repository_path':C['images']['grass_a.png']['reused_from_repository_path']})
            if size==16:meta['derived_from']={'tileset_id':PREFIX+'-32','tile_id':m,'size':{'width':32,'height':32}}
            entries.append({'id':m,'name':name,'note':f'道 {m:02d} / '+('新規形状' if m in C['new_shape_masks'] else '接続調整版') if m<16 else '草地 / 既存表示補助','tags':['candidate','generated','road' if m<16 else 'reused-context'],'group':'road' if m<16 else 'context','source':meta,'rect':{'x':(m%4)*size,'y':(m//4)*size,'w':size,'h':size}})
            path=f'{folder}/source/{name}.png';outputs[path]=im;report['images'].append({'path':path,'size':[size,size],'opaque':True,'colors':len(colors),'rgba_sha256':digest(im.tobytes())})
        manifest={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'生成道路16形状 / {size}px / candidate','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*4,'height':size*5,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[],'autotiles':[{'id':'generated-road','mode':'bitmask-4','members':{str(m):m for m in range(16)}}],'groups':[{'id':'road','name':'土道'},{'id':'context','name':'配置用の既存草地'}],'provenance':{'method':'image-generation-to-pixels-recorded-port-normalization-and-rotation','status':'candidate','user_approved':False}}
        production={'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':cid,'status':'candidate','user_approved':False,'tiles':17,'road_shapes':16,'new_topology_shapes':12,'connection_adjusted_existing_shapes':4,'reused_context_tiles':1,'tile_size':size,'derived':size==16,'master_collection_id':PREFIX+'-32','method':'image-generation-to-pixels-recorded-port-normalization-and-rotation','dither':False,'manual_aipaint_used':False,'pipeline':['three generated canonical bases','full-image BOX32 and nearest shared16 palette','four archived comparison bases','recorded eight-row port warp and two-row common edge','recorded clockwise rotations']+(['BOX16 from adjusted32 and same palette'] if size==16 else []),'limitations':['比較版4形状との混在接続は保証しません。道路の接続はこの16形状セット内で確認しています。','回転形状は同じ地表模様を共有します。','橋端部・町の敷地・異種地形境界は後続です。','candidate。既存マップへ自動適用しません。']}
        jsons[f'{folder}/manifest.json']=manifest;jsons[f'{folder}/production.json']=production;jsons[f'{folder}/sample-map.json']=sample;outputs[f'{folder}/atlas.png']=atlas
        sim=Image.new('RGBA',(sample['width']*size,sample['height']*size))
        for c in sample['cells']:sim.paste(tiles[size][c['tile_id']],(c['x']*size,c['y']*size))
        scale=2 if size==32 else 3
        outputs[f'{folder}/sample-map.png']=sim;outputs[f'evidence/sample-map-{size}-preview.png']=sim.resize((sim.width*scale,sim.height*scale),Image.Resampling.NEAREST)
        report['edges'].append(edges(tiles[size],size))
    return outputs,jsons,report,tiles,raws,bases
def boards(out,tiles,raws,bases):
    font=ImageFont.load_default(size=16)
    board=Image.new('RGB',(1040,720),'#142022');d=ImageDraw.Draw(board);d.text((16,12),'Generated roads / new topology12 + adjusted4 / N1 E2 S4 W8 / candidate',font=font,fill='#E7D9AC')
    for size,left in [(32,16),(16,536)]:
        d.text((left,42),f'{size}px native + integer zoom',font=font,fill='#92A0A0')
        for m in range(16):
            x=left+(m%4)*124;y=72+(m//4)*160;im=tiles[size][m]
            board.paste(im.resize((96,96),Image.Resampling.NEAREST),(x,y));board.paste(im,(x,y+122));d.text((x,y+101),f'mask {m:02d}',font=font,fill='#E7D9AC')
    board.save(out/'evidence/contact-sheet.png')
    board=Image.new('RGB',(960,240),'#142022');d=ImageDraw.Draw(board);d.text((12,8),'Comparison sources -> connection-adjusted candidates (32px x3)',font=font,fill='#E7D9AC')
    for i,m in enumerate([3,5,10,15]):
        x=i*240+12;d.text((x,38),NAMES[m],font=font,fill='#92A0A0');board.paste(raws[m].resize((96,96),Image.Resampling.NEAREST),(x,72));board.paste(bases[m].resize((96,96),Image.Resampling.NEAREST),(x+112,72));d.text((x,183),'before       adjusted',font=font,fill='#E7D9AC')
    board.save(out/'evidence/comparison-adjustments.png')
def run(out):
    outputs,jsons,report,tiles,raws,bases=build();target=out or BATCH
    for path,im in outputs.items():
        p=target/path
        if out:p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
        else:
            with Image.open(p) as saved:assert saved.size==im.size and saved.convert('RGBA').tobytes()==im.convert('RGBA').tobytes(),path
    for path,data in jsons.items():
        if out:write_json(target/path,data)
        else:assert json.loads((target/path).read_text())==data,path
    if out:boards(out,tiles,raws,bases);write_json(out/'evidence/pixel-validation.json',report)
    else:
        saved=json.loads((target/'evidence/pixel-validation.json').read_text());saved.pop('runtime');r=dict(report);r.pop('runtime');assert r==saved
    return report
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path);args=p.parse_args();out=args.output.resolve() if args.output else None
    if out:
        if out.exists() or out==BATCH or BATCH in out.parents:p.error('--output must be NEW and outside this batch')
        out.mkdir(parents=True)
    r=run(out);print(json.dumps({'passed':True,'road_shapes':16,'new_topology':12,'adjusted_existing':4,'source_pngs':len(r['images']),'topology_checks':len(r['topology']),'sample_masks':r['sample_masks'],'edges':r['edges']}))
