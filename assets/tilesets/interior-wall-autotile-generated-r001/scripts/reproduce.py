#!/usr/bin/env python3
"""Produce the pinned generated material, protected floors and reused legacy parts.
--check reproduces in a temporary directory and never rewrites this batch.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import argparse, hashlib, json, shutil, tempfile

B=Path(__file__).resolve().parents[1];R=B.parents[2]
C=json.loads((B/'source/conversion.json').read_text())
PAL=np.array([tuple(bytes.fromhex(c[1:])) for c in C['palette']],np.int32)
BITS=[1,2,4,8];DIRS=[(0,-1),(1,0),(0,1),(-1,0)]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text())
def rgba(a):return Image.fromarray(np.asarray(a,np.uint8)).convert('RGBA')
def quant(im,size,indices=None):
    a=np.array(im.convert('RGB').resize(size,Image.Resampling.BOX),np.int32)
    pal=PAL if indices is None else PAL[indices]
    return rgba(pal[((a[:,:,None]-pal)**2).sum(3).argmin(2)])
def write(out,path,data):
    p=out/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def save(out,path,im):
    p=out/path;p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
def changes(a,b):
    a=np.array(a.convert('RGBA'));b=np.array(b.convert('RGBA'))
    return [dict(x=int(x),y=int(y),before=a[y,x].tolist(),after=b[y,x].tolist())for y,x in np.argwhere(np.any(a!=b,axis=2))]
def shape(size,mask):
    spec=C['geometry'][str(size)];lo,ly,hi,hy=spec['core'];assert (lo,hi)==(ly,hy)
    def occupied(x,y):return (lo<=x<hi and lo<=y<hi or mask&1 and lo<=x<hi and y<lo or mask&2 and x>=hi and lo<=y<hi or mask&4 and lo<=x<hi and y>=hi or mask&8 and x<lo and lo<=y<hi)
    a=np.zeros((size,size),np.uint8);rim=spec['side_rim_px'];face=spec['south_face_px']
    for y in range(size):
        for x in range(size):
            if not occupied(x,y):continue
            a[y,x]=1
            if any(not occupied(x,y-d)for d in range(1,rim+1)):a[y,x]=3
            if any(not occupied(x-d,y)or not occupied(x+d,y)for d in range(1,rim+1)):a[y,x]=2
            if any(not occupied(x,y+d)for d in range(1,face+1)):a[y,x]=4
    return a
def edge(a,s):return [a[0],a[:,-1],a[-1],a[:,0]][s]

def build(out):
    deps={};checks={};mapping=[];adjust=[];stats=[]
    def dependency(path):
        p=R/path if isinstance(path,str)else path;rel=str(p.relative_to(R));raw=p.read_bytes()
        assert sha(p)==C['dependency_sha256'][rel],rel
        deps[rel]=dict(bytes=len(raw),sha256=sha(p),git_blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest())
        return p
    origin=R/'assets/tilesets/interior-generated-r001'
    rules=read(dependency(origin/'room-layout-rules.json'))
    assert read(dependency(origin/'palette.json'))['colors']==C['palette']
    for name,h in C['plan_files'].items():assert sha(B/'source'/('plan-'+name))==h
    plan=read(B/'source/plan-next-batch.json');contract=read(B/'source/plan-geometry-contract.json');layout=read(B/'source/plan-planned-layout.json')
    assert sha(B/C['reference']['path'])==C['reference']['sha256']
    source=B/C['source']['path'];assert sha(source)==C['source']['sha256']
    raw=Image.open(source);assert list(raw.size)==C['source']['dimensions']
    before=quant(raw.crop(C['source']['crop']),(32,32),C['wall_palette_indices'])
    a=np.array(before);a[-2:]=a[:2];a[:,-2:]=a[:,:2];a[:2]=a[-2:]=a[0];a[:,:2]=a[:,-2:]=a[:,0,None]
    material=rgba(a);south=quant(material,(32,32),C['south_palette_indices'])
    save(out,'source/processed/material-before-seams-32.png',before);save(out,'source/processed/material-32.png',material)
    save(out,'source/processed/south-face-32.png',south)
    write(out,'evidence/material-adjustments.json',dict(stage='paired2px opposite material edges',pixels=changes(before,material)))
    saved32={};manifests={};all_samples={}
    for size in [32,16]:
        oldfolder=origin/f'generated-{size}';old=read(dependency(oldfolder/'manifest.json'))
        folder=f'generated-{size}';tiles={};metadata={};names={}
        for tid in C['tile_ids']:
            t=next(t for t in old['tiles']if t['id']==tid);src=dependency(oldfolder/t['source']['path']);im=Image.open(src).convert('RGBA')
            assert sha(src)==C['reuse_sha256'][str(src.relative_to(R))]
            name=t['name'];p=out/f'{folder}/source/{name}.png';p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,p)
            tiles[tid]=im;names[tid]=name;metadata[tid]=dict(group=t['group'],note=t['note'],source=dict(kind='reused',path='source/'+name+'.png',original_repository_path=str(src.relative_to(R)),byte_exact=True))
        if size==32:save(out,'source/reference-wall-32.png',tiles[3].resize((512,512),Image.Resampling.NEAREST))
        for mask in range(16):
            g=shape(size,mask);mask_im=Image.fromarray((g>0).astype(np.uint8)*255)
            save(out,f'source/masks/shape-{size}-{mask:02}.png',mask_im)
            expected=next(r for r in contract['rows']if r['size']==size and r['mask']==mask)
            assert int(np.sum(g>0))==expected['wall_pixels']
            assert [list(map(int,edge(g,s)))for s in range(4)]==list(expected['edge_profiles'].values())
            for floor,start in [('wood',100),('stone',200)]:
                tid=start+mask;fid=0 if floor=='wood'else 1;ground=np.array(tiles[fid]);name=f'partition_{floor}_mask_{mask:02}'
                if size==32:
                    b=ground.copy();b[g>0]=np.array(material)[g>0];before_shape=rgba(b)
                    b[g==2]=[*PAL[0],255];b[g==3]=[*PAL[15],255];b[g==4]=np.array(south)[g==4]
                    im=rgba(b);saved32[tid]=im
                else:
                    before_shape=quant(saved32[tid],(16,16));b=np.array(before_shape);b[g==0]=ground[g==0];im=rgba(b)
                    assert np.array_equal(shape(32,mask),np.repeat(np.repeat(g,2,axis=0),2,axis=1))
                assert np.array_equal(b[g==0],ground[g==0]);assert np.any(b[g>0]!=ground[g>0])
                tiles[tid]=im;names[tid]=name
                save(out,f'evidence/before-adjustments/{size}-{tid}.png',before_shape)
                adjust.append(dict(size=size,id=tid,stage='exposed rims and south face'if size==32 else 'restore original16px protected floor after BOX/palette',pixels=changes(before_shape,im)))
                src=dict(kind='generated',path='source/'+name+'.png',derived=size==16,original_repository_path=f'assets/tilesets/{B.name}/source/generated/partition-material.png',reference_repository_path=f'assets/tilesets/{B.name}/source/reference-wall-32.png',conversion_repository_path=f'assets/tilesets/{B.name}/source/conversion.json',prompts_repository_path=f'assets/tilesets/{B.name}/source/prompts.md',recipe='generated material / planned geometry / original protected '+floor+' floor')
                if size==16:src['derived_from']=dict(tileset_id=B.name+'-32',tile_id=tid,size=dict(width=32,height=32))
                metadata[tid]=dict(group='partition-'+floor,note=('木床用'if floor=='wood'else'石床用')+'間仕切り '+f'{mask:02}',source=src)
                save(out,f'{folder}/source/{name}.png',im)
        assert len(tiles)==56 and len({im.tobytes()for im in tiles.values()})==56
        arrays={tid:np.array(im)for tid,im in tiles.items()}
        def equal(tid,side,other,scope):
            assert np.array_equal(edge(arrays[tid],side),edge(arrays[other],(side+2)%4)),(size,scope,tid,side,other)
            checks[scope]=checks.get(scope,0)+size
        def render(grid,scope):
            h,w=grid.shape;im=Image.new('RGBA',(w*size,h*size))
            for y in range(h):
                for x in range(w):
                    tid=int(grid[y,x]);im.paste(tiles[tid],(x*size,y*size))
                    if x+1<w:equal(tid,1,int(grid[y,x+1]),scope)
                    if y+1<h:equal(tid,2,int(grid[y+1,x]),scope)
            return im
        for floor,start,fid in [('wood',100,0),('stone',200,1)]:
            for m in range(16):
                for side,bit in enumerate(BITS):
                    for n in range(16):
                        if bool(m&bit)==bool(n&BITS[(side+2)%4]):equal(start+m,side,start+n,'new_rule_all_matching_ports')
                    if not m&bit:equal(start+m,side,fid,'new_rule_to_floor')
            star=np.full((20,20),fid,int)
            for m in range(16):
                x=(m%4)*5+2;y=(m//4)*5+2;star[y,x]=start+m
                for side,(dx,dy)in enumerate(DIRS):
                    if m&BITS[side]:star[y+dy,x+dx]=start+BITS[(side+2)%4]
            save(out,f'evidence/all-masks-{floor}-{size}.png',render(star,'all_mask_star_layout'))
            for m in [0,5,10,15]:save(out,f'evidence/repeat-{floor}-{m:02}-{size}.png',render(np.full((3,3),start+m,int),'repeat_layout').resize((384,384),Image.Resampling.NEAREST))
            r=rules['floors'][floor];p=r['perimeter']
            for w,h in [(3,3),(5,4),(9,7)]:
                grid=np.full((h+2,w+2),2,int);grid[1:-1,1:-1]=fid;grid[1,2:w]=p['n'];grid[h,2:w]=p['s'];grid[2:h,1]=p['w'];grid[2:h,w]=p['e']
                for x,y,n in [(1,1,'nw'),(w,1,'ne'),(1,h,'sw'),(w,h,'se')]:grid[y,x]=p[n]
                for state in ['closed','open']:
                    grid[1,1+w//2]=r['door_'+state];render(grid,'legacy_rooms_and_doors')
        grid=np.array(layout['expected_ids']);union=set()
        for state in ['closed','open']:
            gg=grid.copy()
            if state=='open':
                for room in layout['rooms']:gg[gg==room['closed_door']]=room['open_door']
            union.update(map(int,gg.ravel()));sample=dict(format='dq1editor-tileset-preview',version=1,name='室内間仕切り・木床と石床・'+('閉扉'if state=='closed'else'開扉'),width=layout['width'],height=layout['height'],cells=[dict(x=x,y=y,tile_id=int(gg[y,x]))for y in range(gg.shape[0])for x in range(gg.shape[1])])
            write(out,f'{folder}/sample-map'+(''if state=='closed'else'-open')+'.json',sample)
            im=render(gg,'partition_rooms_both_door_states');save(out,f'evidence/sample-map-{state}-{size}.png',im)
            save(out,f'evidence/sample-map-{state}-{size}-preview.png',im.resize((1600,832),Image.Resampling.NEAREST))
        assert union==set(tiles)-{3};all_samples[size]=dict(cells=1300,partition_cells=160,combined_door_states_ids=sorted(union),not_placed=[dict(id=3,reason='full wall material is verified by gallery/repeat, not a perimeter part')])
        atlas=Image.new('RGBA',(size*8,size*7));entries=[];contact=Image.new('RGB',(960,7*110+28),'#18272f');draw=ImageDraw.Draw(contact);draw.text((8,8),f'Interior partitions / {size}px / 56 tiles / candidate',fill='white')
        for i,tid in enumerate(sorted(tiles)):
            im=tiles[tid];assert im.size==(size,size);assert np.all(arrays[tid][:,:,3]==255)
            rect=dict(x=(i%8)*size,y=(i//8)*size,w=size,h=size);atlas.paste(im,(rect['x'],rect['y']))
            entries.append(dict(id=tid,name=names[tid],rect=rect,tags=['interior','candidate','static',metadata[tid]['group']],**metadata[tid]))
            mapping.append(dict(size=size,id=tid,name=names[tid],byte_reused=tid<100,source=metadata[tid]['source']))
            stats.append(dict(size=size,id=tid,name=names[tid],byte_reused=tid<100,rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest(),protected_floor_mismatches=0 if tid>=100 else None))
            x=(i%8)*120;y=28+(i//8)*110;contact.paste(im.resize((80,80),Image.Resampling.NEAREST),(x+20,y));draw.text((x+3,y+82),str(tid)+' '+metadata[tid]['group'],fill='white')
        m=dict(format='dq1editor-tileset',version=1,tileset_id=B.name+f'-{size}',name=f'室内間仕切り16状態 / 生成 / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=atlas.width,height=atlas.height,margin=0,spacing=0,packing='row-major'),tiles=entries,autotiles=C['autotiles'],animations=[],groups=[])
        manifests[size]=m;write(out,f'{folder}/manifest.json',m);save(out,f'{folder}/atlas.png',atlas);save(out,f'evidence/atlas-{size}-preview.png',contact)
        write(out,f'{folder}/production.json',dict(format='dq1editor-content-batch',version=1,batch=B.name,collection_id=m['tileset_id'],status='candidate',user_approved=False,tile_size=size,derived=size==16,tiles=56,new_tiles=32,reused_tiles=24,animations=0,autotiles=2,generation_calls_completed=C['generation_calls'],limitations=['同一床の幅1セル間仕切り。既存外周/扉・別床には接続せず1セル以上の床を空ける。','厚壁・斜め内角・消去ブラシ・上書きガードは対象外。','ゲーム適用・正式採用は別工程。']))
    write(out,'palette.json',dict(colors=C['palette'],wall_palette_indices=C['wall_palette_indices'],south_palette_indices=C['south_palette_indices']))
    write(out,'id-mapping.json',dict(tiles=mapping));write(out,'source-dependencies.json',dict(base_commit=C['base_commit'],files=deps))
    write(out,'placement-rules.json',dict(status='candidate',user_approved=False,placement=plan['placement'],autotiles=C['autotiles'],legacy=rules['floors'],layout=layout,sample_notes=all_samples))
    write(out,'evidence/shape-adjustments.json',dict(stages=adjust))
    report=dict(passed=True,generation_calls=C['generation_calls'],tiles=112,new_tiles=64,reused_tiles=48,distinct_rgba_per_size=56,source_dependencies=len(deps),material_seam_adjustment_pixels=len(changes(before,material)),shape_adjustment_pixels={str(n):sum(len(r['pixels'])for r in adjust if r['size']==n)for n in [32,16]},edge_pixels=sum(checks.values()),edge_pixels_by_scope=checks,protected_floor_mismatches=0,stats=stats,samples=all_samples)
    write(out,'evidence/pixel-validation.json',report)
    return report

def main():
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args()
    with tempfile.TemporaryDirectory()as temp:
        out=Path(temp);report=build(out);files=sorted(p for p in out.rglob('*')if p.is_file())
        for p in files:
            target=B/p.relative_to(out)
            if args.check:assert target.exists()and target.read_bytes()==p.read_bytes(),str(target)
            else:target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(p.read_bytes())
        result=dict(passed=True,reproduced_files=len(files),tiles=112,new_tiles=64,reused_tiles=48,edge_pixels=report['edge_pixels'])
        if not args.check:write(B,'evidence/reproduction-validation.json',result)
        else:assert read(B/'evidence/reproduction-validation.json')==result
        print(json.dumps(result))
if __name__=='__main__':main()
