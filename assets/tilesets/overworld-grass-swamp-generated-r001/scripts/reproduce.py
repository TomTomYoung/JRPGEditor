#!/usr/bin/env python3
"""Verify grass/swamp candidates. --output writes a NEW directory outside this batch.
Python3.10+, Pillow10.1+, NumPy. Replay uses archived generated images only.
"""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
import PIL
from PIL import Image,ImageDraw,ImageFont
BATCH=Path(__file__).resolve().parents[1];ROOT=BATCH.parents[2];PREFIX=BATCH.name
C=json.loads((BATCH/'source/conversion.json').read_text())
PAL=np.array([list(bytes.fromhex(c[1:])) for c in json.loads((BATCH/'palette.json').read_text())['colors']],dtype=np.int32)
NAMES=['grass_a']+[f'grass_swamp_{m:02d}' for m in range(1,15)]+['swamp_connected','grass_b_context']
def digest(b):return hashlib.sha256(b).hexdigest()
def rgba(a):return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def quantize(im,size):
    a=np.array(im.convert('RGB').resize(size,Image.Resampling.BOX)).astype(np.int32)
    return rgba(PAL[((a[...,None,:]-PAL)**2).sum(axis=-1).argmin(axis=-1)])
def write_json(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def source(name):
    x=C['images'][name];p=BATCH/'source'/x['path'];assert digest(p.read_bytes())==x['sha256'],name
    im=Image.open(p).convert('RGBA');assert list(im.size)==x['size']
    if 'reused_from_repository_path' in x:assert p.read_bytes()==(ROOT/x['reused_from_repository_path']).read_bytes()
    return im
def marsh(a):return np.any(np.all(a[...,None,:]==PAL[C['marsh_palette_indices']],axis=-1),axis=-1)
def rotate_mask(mask,turns):
    for _ in range(turns):mask=((mask<<1)&15)|(mask>>3)
    return mask
def normalize(raw,mask):
    a=np.array(raw.convert('RGB'));warps=[]
    for k,(first,second) in enumerate([(1,2),(2,4),(4,8),(8,1)]):
        start,end=bool(mask&first),bool(mask&second)
        if start==end:continue
        r=np.rot90(a,k).copy()
        for d in range(8):
            row=r[d].copy();actual=marsh(row)
            b=min(range(1,32),key=lambda b:(int(np.count_nonzero(actual!=np.where(np.arange(32)<b,start,end))),abs(b-16),b))
            target=int(np.floor(b+(16-b)*(8-d)/8+.5))
            indices=np.floor(np.interp(np.arange(32),[0,target-.5,31],[0,b-.5,31])+.5).astype(int)
            r[d]=row[indices];warps.append({'edge':['north','east','south','west'][k],'depth':d,'source_split':b,'target_split':target,'source_x_for_target':indices.tolist()})
        a=np.rot90(r,-k).copy()
    profile=PAL[C['edge_normalization']['grass_to_swamp_profile_indices']]
    for k,(first,second) in enumerate([(1,2),(2,4),(4,8),(8,1)]):
        start,end=bool(mask&first),bool(mask&second);r=np.rot90(a,k).copy()
        r[:2]=PAL[2 if start else 3] if start==end else (profile[::-1] if start else profile)
        a=np.rot90(r,-k).copy()
    before=np.array(raw.convert('RGB'));coords=np.argwhere(np.any(before!=a,axis=2))
    return rgba(a),{'mask':mask,'warps':warps,'changed_pixels':len(coords),'pixels':[{'x':int(x),'y':int(y),'before':before[y,x].tolist(),'after':a[y,x].tolist()} for y,x in coords]}
def layout():
    v=np.zeros((19,25),bool);v[2:11,2:12]=True;v[6:9,11:15]=True;v[5:8,5:8]=False
    for x,y in [(17,3),(18,7),(19,8),(21,7),(20,8)]:v[y,x]=True
    v[14,3:10]=True;v[12:17,15:23]=True;v[14,18]=False
    cells=[]
    for y in range(18):
        for x in range(24):
            m=sum(bit for dx,dy,bit in [(0,0,1),(1,0,2),(1,1,4),(0,1,8)] if v[y+dy,x+dx])
            cells.append({'x':x,'y':y,'tile_id':16 if m==0 and (x+y)%4==0 else m})
    return {'format':'dq1editor-tileset-preview','version':1,'width':24,'height':18,'cells':cells,'note':'四隅が同じ材質になるタイルを手動配置した閲覧用サンプル。gameplayへの採用なし。'},v.astype(int).tolist()
def topology(im,mask):
    a=marsh(np.array(im.convert('RGB')));n=len(a);corners=[(0,0),(0,n-1),(n-1,n-1),(n-1,0)];groups={}
    for material in (False,True):
        remaining={i for i,p in enumerate(corners) if bool(mask&(1<<i))==material};result=[]
        while remaining:
            i=min(remaining);seed=corners[i];assert a[seed]==material,(n,mask,i)
            seen={seed};queue=[seed]
            while queue:
                y,x=queue.pop()
                for dy,dx in [(-1,0),(0,1),(1,0),(0,-1)]:
                    p=(y+dy,x+dx)
                    if 0<=p[0]<n and 0<=p[1]<n and a[p]==material and p not in seen:seen.add(p);queue.append(p)
            joined={j for j in remaining if corners[j] in seen};result.append(sum(1<<j for j in joined));remaining-=joined
        groups['swamp' if material else 'grass']=sorted(result)
    expected_swamp=sorted([bit for bit in (1,2,4,8) if mask&bit]) if mask in (5,10) else ([mask] if mask else [])
    expected_grass=[15^mask] if mask!=15 else []
    assert groups['swamp']==expected_swamp and groups['grass']==expected_grass,(n,mask,groups)
    if mask in (5,10):assert not a[n//2,n//2],('diagonal center',n,mask)
    return {'size':n,'corner_mask':mask,'corner_components':groups}
def edges(tiles,size,sample):
    a={m:np.array(im) for m,im in tiles.items()};pairs=0;grass=0
    for m in range(16):
        for n in range(16):
            tests=[((bool(m&2),bool(m&4))==(bool(n&1),bool(n&8)),a[m][:,-1],a[n][:,0]),((bool(m&8),bool(m&4))==(bool(n&1),bool(n&2)),a[m][-1],a[n][0])]
            for valid,p,q in tests:
                if valid:assert np.array_equal(p,q),(size,m,n);pairs+=1
        for bits,p,q in [(3,a[m][0],a[16][-1]),(6,a[m][:,-1],a[16][:,0]),(12,a[m][-1],a[16][0]),(9,a[m][:,0],a[16][:,-1])]:
            if not m&bits:assert np.array_equal(p,q);grass+=1
    cells={(c['x'],c['y']):c['tile_id'] for c in sample['cells']};sample_pairs=0
    for (x,y),m in cells.items():
        for dx,dy in [(1,0),(0,1)]:
            if (x+dx,y+dy) in cells:
                n=cells[x+dx,y+dy];p,q=(a[m][:,-1],a[n][:,0]) if dx else (a[m][-1],a[n][0]);assert np.array_equal(p,q),(size,x,y,m,n);sample_pairs+=1
    assert pairs==128 and grass==16 and sample_pairs==822
    return {'size':size,'compatible_oriented_pairs':pairs,'grass_b_pairs':grass,'sample_adjacencies':sample_pairs,'compared_full_edge_pixels':size*(pairs+grass+sample_pairs),'scope':'all full edges whose shared corner materials agree; mismatched corner labels excluded'}
def water(a):return np.any(np.all(a[...,None,:]==PAL[C['mask']['water_palette_indices']],axis=-1),axis=-1)
def animation_masks(tiles,outputs,jsons,report):
    masks={32:{},16:{}};regions={};basin_counts={}
    for m in [1,3,7,5,15]:
        basins=[]
        for polygon in C['mask']['basin_polygons_xy32'][str(m)]:
            im=Image.new('1',(32,32));ImageDraw.Draw(im).polygon([tuple(p) for p in polygon],fill=1);basins.append(np.array(im))
        region=np.logical_or.reduce(basins);m16=region.reshape(16,2,16,2).all(axis=(1,3))&water(np.array(tiles[16][m].convert('RGB')));m16[[0,15]]=False;m16[:,[0,15]]=False
        m32=np.repeat(np.repeat(m16,2,0),2,1)&water(np.array(tiles[32][m].convert('RGB')))
        assert np.array_equal(m32.reshape(16,2,16,2).any(axis=(1,3)),m16)
        basin_counts[str(m)]=[int((m16&b.reshape(16,2,16,2).all(axis=(1,3))).sum()) for b in basins];assert all(basin_counts[str(m)]),(m,basin_counts[str(m)])
        for degrees in ([0] if m==15 else C['rotations_clockwise'][str(m)]):
            target=rotate_mask(m,degrees//90)
            for size,a in [(32,m32),(16,m16)]:masks[size][target]=np.rot90(a,-degrees//90)
    records=[]
    for size in [32,16]:
        for m in [0,16]:masks[size][m]=np.zeros((size,size),bool)
    for size in [32,16]:
        for m in range(17):
            active=masks[size][m];fixed=~active;a=np.array(tiles[size][m].convert('RGB'));assert not (active&~water(a)).any()
            edge=2 if size==32 else 1;assert not(active[:edge].any() or active[-edge:].any() or active[:,:edge].any() or active[:,-edge:].any())
            for kind,value in [('editable',active),('fixed',fixed)]:outputs[f'masks/{NAMES[m]}-{kind}-{size}.png']=Image.fromarray(value.astype(np.uint8)*255)
            records.append({'size':size,'tile_id':m,'active_pixels':int(active.sum()),'fixed_pixels':int(fixed.sum()),'active_cells_xy':[[int(x),int(y)] for y,x in np.argwhere(active)],'partition_complete':bool((active^fixed).all()),'nonwater_active_pixels':0,'edge_active_pixels':0})
            if size==32:assert np.array_equal(active.reshape(16,2,16,2).any(axis=(1,3)),masks[16][m])
    report['animation_mask_preparation']={'animations':0,'canonical_pool_active16_counts':basin_counts,'records':records}
    jsons['masks/README.json']={'format':'dq1editor-static-boundary-water-masks','version':1,'white':255,'black':0,'editable':'white water pixels potentially replaceable by generated future phases','fixed':'white pixels that remain exactly f0','configuration_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json','scope':'static f0 only; masks do not constitute completed animation'}
def build():
    for name in C['images']:source(name)
    original=source('comparison-atlas.png')
    for name,crop in C['reference_crops'].items():assert quantize(original.crop(crop),(32,32)).tobytes()==source(name+'-32.png').tobytes()
    raws={};bases={};adjustments=[];tiles32={};origins={}
    for m in [1,3,7,5]:
        name=f'grass-swamp-{m:02d}.png';raws[m]=quantize(source(name).crop(C['images'][name]['crop']),(32,32));bases[m],record=normalize(raws[m],m);adjustments.append(record)
        for degrees in C['rotations_clockwise'][str(m)]:
            target=rotate_mask(m,degrees//90);tiles32[target]=rgba(np.rot90(np.array(bases[m].convert('RGB')),-degrees//90));origins[target]={'canonical_corner_mask':m,'clockwise_degrees':degrees,'original_repository_path':f'assets/tilesets/{PREFIX}/source/generated/{name}'}
    raws[15]=source('swamp-32.png');bases[15],record=normalize(raws[15],15);adjustments.append(record)
    tiles32[0]=source('grass_a-32.png');tiles32[15]=bases[15];tiles32[16]=source('grass_b-32.png')
    tiles={32:tiles32,16:{m:quantize(im,(16,16)) for m,im in tiles32.items()}}
    for size in (32,16):
        for m,name in [(0,'grass_a'),(16,'grass_b')]:
            with Image.open(ROOT/f'assets/tilesets/method-comparison-r001/generated-{size}/source/{name}.png') as old:assert old.convert('RGBA').tobytes()==tiles[size][m].tobytes()
    outputs={};jsons={};report={'format':'dq1editor-grass-swamp-validation','version':1,'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},'adjustments':adjustments,'images':[],'topology':[],'edges':[]}
    for m in raws:
        outputs[f'evidence/base-{m:02d}-pre-adjustment-32.png']=raws[m];outputs[f'evidence/base-{m:02d}-adjusted-32.png']=bases[m]
        before=np.array(raws[m]);after=np.array(bases[m]);diff=np.zeros_like(before);diff[np.any(before!=after,axis=2)]=[231,217,172,255];outputs[f'evidence/base-{m:02d}-changed-pixels-32.png']=Image.fromarray(diff)
    report['reference_swamp_changed_pixels']={}
    for size in (32,16):
        old=np.array(Image.open(ROOT/f'assets/tilesets/overworld-generated-r001/generated-{size}/source/swamp.png').convert('RGBA'));current=np.array(tiles[size][15]);report['reference_swamp_changed_pixels'][str(size)]=int(np.any(old!=current,axis=2).sum())
        edge=size//16;assert np.array_equal(old[edge:-edge,edge:-edge],current[edge:-edge,edge:-edge])
    assert report['reference_swamp_changed_pixels']['32'] <= 240
    sample,vertices=layout();report['sample_masks']=sorted({0 if c['tile_id']==16 else c['tile_id'] for c in sample['cells']});assert report['sample_masks']==list(range(16))
    jsons['source/sample-vertices.json']={'width':25,'height':19,'values':vertices,'material_0':'grass','material_1':'swamp'}
    jsons['corner-layout-rule.json']={'format':'dq1editor-corner-layout-reference','version':1,'corner_bits':C['corner_bits'],'material_1':'swamp','material_0':'grass','mask_to_tile_id':{str(m):m for m in range(16)},'grass_alternate_tile_id':16,'diagonal_policy':C['diagonal_policy'],'placement':'manual; informational rule only','editor_autotile_supported':False,'warning':'Existing bitmask-4 brush means center-cell N/E/S/W neighbors. Do not register this corner rule as that brush.'}
    for size in (32,16):
        assert len({digest(tiles[size][m].tobytes()) for m in range(16)})==16
        report.setdefault('distinct_rgba_tiles',{})[str(size)]=len({digest(im.tobytes()) for im in tiles[size].values()})
        folder=f'generated-{size}';cid=f'{PREFIX}-{size}';atlas=Image.new('RGBA',(size*4,size*5));entries=[]
        for m in range(17):
            im=tiles[size][m];a=np.array(im);colors={tuple(p) for p in a[:,:,:3].reshape(-1,3)};assert colors<={tuple(p) for p in PAL.tolist()} and np.all(a[:,:,3]==255)
            report['topology'].append(topology(im,m if m<16 else 0));name=NAMES[m];atlas.paste(im,((m%4)*size,(m//4)*size))
            meta={'kind':'generated','path':f'source/{name}.png','derived':size==16,'corner_mask':m if m<16 else 0,'conversion_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json'}
            if m in origins:meta.update(origins[m]);meta['new_topology_slot']=True
            else:meta.update({'reused_support_only':m!=15,'connection_adjusted_existing':m==15,'original_repository_path':C['images'][{0:'grass_a-32.png',15:'swamp-32.png',16:'grass_b-32.png'}[m]]['reused_from_repository_path']})
            if size==16:meta['derived_from']={'tileset_id':PREFIX+'-32','tile_id':m,'size':{'width':32,'height':32}}
            meta['editable_mask_repository_path']=f'assets/tilesets/{PREFIX}/masks/{name}-editable-{size}.png';meta['fixed_mask_repository_path']=f'assets/tilesets/{PREFIX}/masks/{name}-fixed-{size}.png'
            entries.append({'id':m,'name':name,'note':f'草／沼 corner mask {m:02d}' if m<16 else '草地B / 既存表示補助','tags':['candidate','generated','grass-swamp'],'group':'boundary' if 0<m<15 else 'context','source':meta,'rect':{'x':(m%4)*size,'y':(m//4)*size,'w':size,'h':size}})
            path=f'{folder}/source/{name}.png';outputs[path]=im;report['images'].append({'path':path,'size':[size,size],'opaque':True,'colors':len(colors),'rgba_sha256':digest(im.tobytes())})
        jsons[f'{folder}/manifest.json']={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'生成 草／沼境界14種 / {size}px / candidate','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*4,'height':size*5,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[],'autotiles':[],'groups':[{'id':'boundary','name':'草／沼境界'},{'id':'context','name':'接続用の草地・沼'}],'provenance':{'method':'image-generation-to-pixels-recorded-corner-normalization-and-rotation','status':'candidate','user_approved':False,'placement':'manual corner masks; not center-cell cardinal autotiles'}}
        jsons[f'{folder}/production.json']={'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':cid,'status':'candidate','user_approved':False,'tiles':17,'new_boundary_shapes':14,'connection_adjusted_existing_shapes':1,'reused_context_tiles':2,'tile_size':size,'derived':size==16,'master_collection_id':PREFIX+'-32','method':'image-generation-to-pixels-recorded-corner-normalization-and-rotation','dither':False,'manual_aipaint_used':False,'generated_calls':4,'pipeline':['four generated canonical corner bases','full-image BOX32 and nearest shared16 palette','recorded eight-row edge warp and two-row shared edge','recorded clockwise rotations','existing generated swamp outer2 adjustment; grassA/B unchanged']+(['BOX16 from adjusted32 and same palette'] if size==16 else []),'limitations':['四隅の材質が一致する辺を手動で組み合わせます。既存のN/E/S/W自動接続ブラシとは異なります。','対角mask5/10は沼を分離、中央の草を接続する1方式です。','水面・固定マスクは後続工程の準備です。このバッチは静止f0のみです。','回転形状は地表模様を共有します。','生成補完r001の32px沼との混在接続は保証せず、連続した沼にはswamp_connectedを使います。','candidate。既存マップへ自動適用しません。']}
        jsons[f'{folder}/sample-map.json']=sample;outputs[f'{folder}/atlas.png']=atlas
        sim=Image.new('RGBA',(24*size,18*size))
        for c in sample['cells']:sim.paste(tiles[size][c['tile_id']],(c['x']*size,c['y']*size))
        outputs[f'{folder}/sample-map.png']=sim;scale=2 if size==32 else 3;outputs[f'evidence/sample-map-{size}-preview.png']=sim.resize((sim.width*scale,sim.height*scale),Image.Resampling.NEAREST)
        report['edges'].append(edges(tiles[size],size,sample))
    animation_masks(tiles,outputs,jsons,report)
    return outputs,jsons,report,tiles,raws,bases
def boards(out,tiles,raws,bases):
    font=ImageFont.load_default(size=16);board=Image.new('RGB',(1040,890),'#142022');d=ImageDraw.Draw(board)
    d.text((16,12),'Grass / swamp boundary14 + swamp1 + grass2 / NW1 NE2 SE4 SW8 / candidate',font=font,fill='#E7D9AC')
    for size,left in [(32,16),(16,536)]:
        d.text((left,42),f'{size}px native + integer zoom',font=font,fill='#92A0A0')
        for m in range(17):
            x=left+(m%4)*124;y=72+(m//4)*160;im=tiles[size][m];board.paste(im.resize((96,96),Image.Resampling.NEAREST),(x,y));board.paste(im,(x,y+122));d.text((x,y+101),f'mask {m:02d}' if m<16 else 'grass B',font=font,fill='#E7D9AC')
    board.save(out/'evidence/contact-sheet.png')
    board=Image.new('RGB',(1220,240),'#142022');d=ImageDraw.Draw(board);d.text((12,8),'Raw BOX32 -> edge-adjusted candidates (x3). Original swamp remains unchanged.',font=font,fill='#E7D9AC')
    for i,m in enumerate([1,3,7,5,15]):
        x=i*240+12;d.text((x,38),f'canonical mask {m}',font=font,fill='#92A0A0');board.paste(raws[m].resize((96,96),Image.Resampling.NEAREST),(x,72));board.paste(bases[m].resize((96,96),Image.Resampling.NEAREST),(x+112,72));d.text((x,183),'before       adjusted',font=font,fill='#E7D9AC')
    board.save(out/'evidence/source-adjustments.png')
    board=Image.new('RGB',(820,780),'#142022');d=ImageDraw.Draw(board)
    d.text((12,8),'16px material comparison / 8x nearest / static candidates',font=font,fill='#E7D9AC')
    for row,material in enumerate(['grass','dirt','water','swamp']):
        for col,m in enumerate([1,3,5,7,15]):
            x=12+col*160;y=56+row*180
            if material=='swamp':im=tiles[16][m]
            elif material=='grass':im=tiles[16][16 if col%2 else 0]
            elif material=='water':im=Image.open(ROOT/'assets/tilesets/overworld-shoreline-generated-r001/generated-16/source/water.png').convert('RGBA')
            else:
                name='dirt_connected' if m==15 else f'grass_dirt_{m:02d}'
                im=Image.open(ROOT/f'assets/tilesets/overworld-grass-dirt-generated-r001/generated-16/source/{name}.png').convert('RGBA')
            board.paste(im.resize((128,128),Image.Resampling.NEAREST),(x,y));d.text((x,y-20),f'{material} '+(f'mask{m}' if material in ['dirt','swamp'] else 'context'),font=font,fill='#E7D9AC')
    board.save(out/'evidence/material-comparison-16.png')
    board=Image.new('RGB',(1220,520),'#142022');d=ImageDraw.Draw(board)
    d.text((12,8),'Future water mask / white editable; other pixels fixed / static f0 only',font=font,fill='#E7D9AC')
    for row,size in enumerate([32,16]):
        for col,m in enumerate([1,3,7,5,15]):
            x=12+col*240;y=52+row*240;d.text((x,y-20),f'mask{m} / {size}px',font=font,fill='#92A0A0');im=tiles[size][m];active=np.array(Image.open(out/f'masks/{NAMES[m]}-editable-{size}.png'))>0;a=np.array(im);a[active]=[231,217,172,255]
            board.paste(im.resize((104,104),Image.Resampling.NEAREST),(x,y));board.paste(Image.fromarray(a).resize((104,104),Image.Resampling.NEAREST),(x+112,y));mask=Image.fromarray((active*255).astype(np.uint8)).convert('RGB');board.paste(mask.resize((104,104),Image.Resampling.NEAREST),(x+112,y+114))
    board.save(out/'evidence/water-mask-review.png')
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
    r=run(out);print(json.dumps({'passed':True,'new_boundary_shapes':14,'adjusted_existing':1,'source_pngs':len(r['images']),'topology_checks':len(r['topology']),'sample_masks':r['sample_masks'],'edges':r['edges']}))
