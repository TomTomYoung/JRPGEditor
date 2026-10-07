#!/usr/bin/env python3
"""Generated wall motifs, protected geometry, byte reuse. --check never rewrites the batch."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json, hashlib, shutil, tempfile, argparse
B=Path(__file__).resolve().parents[1]; R=B.parents[2]
C=json.loads((B/'source/conversion.json').read_text())
STYLES={'base':10,'damage':100,'moss':200}; BITS=[1,2,4,8]
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def edge(a,s):return [a[0],a[:,-1],a[-1],a[:,0]][s]
def palette(size,style):
    return C['base_palettes'][str(size)]+(C['moss_extra_palette'] if style=='moss' else [])
def quant(im,size,style):
    a=np.array(im.convert('RGB').resize((size,size),Image.Resampling.BOX)).astype(np.int32)
    pal=np.array([tuple(bytes.fromhex(c[1:]))for c in palette(size,style)],np.int32)
    ix=((a[:,:,None]-pal)**2).sum(3).argmin(2)
    return Image.fromarray(np.dstack([pal[ix].astype(np.uint8),np.full((size,size),255,np.uint8)]))
def build(out):
    ims={}; data={}; files=[]; dependencies={}; adjustments=[]; stats=[]; grids={}; all_edge_pixels=0; sample_edge_pixels=0
    originals={}
    for style,spec in C['sources'].items():
        p=B/spec['path'];assert sha(p)==spec['sha256']
        im=Image.open(p);assert list(im.size)==spec['dimensions']
        originals[style]=im.crop(spec['crop'])
    for size in [32,16]:
        origin=R/f'assets/tilesets/castle-generated-r001/generated-{size}/source'
        names={0:'stone_floor',1:'stone_floor_variant',**{10+m:f'wall_mask_{m:02}'for m in range(16)}}
        base={}
        for id,name in names.items():
            p=origin/(name+'.png');rel=str(p.relative_to(R));assert sha(p)==C['reuse_sha256'][rel]
            dependencies[rel]=sha(p);base[id]=Image.open(p).convert('RGBA')
        ims[f'source/reference-wall-{size}.png']=base[25].resize((512,512),Image.Resampling.NEAREST)
        x0,y0,x1,y1=C['core'][str(size)];mask=np.zeros((size,size),bool);mask[y0:y1,x0:x1]=True
        ims[f'source/core-mask-{size}.png']=Image.fromarray((mask*255).astype(np.uint8))
        fs={**base}
        for style in ['damage','moss']:
            before=quant(originals[style],32,style) if size==32 else quant(finished32[style],16,style)
            ims[f'evidence/before-protection-{style}-{size}.png']=before
            a=np.array(before)
            for m in range(16):
                id=STYLES[style]+m;b=np.array(base[10+m]);b[mask]=a[mask]
                fs[id]=Image.fromarray(b);names[id]=f'wall_{style}_{m:02}'
                ys,xs=np.where(np.any(a!=b,axis=2))
                adjustments.append(dict(size=size,id=id,name=names[id],protected_outside_core=True,
                    changes=[dict(x=int(x),y=int(y),before=a[y,x].tolist(),after=b[y,x].tolist())for y,x in zip(ys,xs)]))
                assert np.array_equal(b[~mask],np.array(base[10+m])[~mask])
        if size==32:finished32={s:fs[start+15]for s,start in STYLES.items()if s!='base'}
        arrays={id:np.array(im)for id,im in fs.items()}
        assert len({a.tobytes()for a in arrays.values()})==50
        atlas=Image.new('RGBA',(size*10,size*5));tiles=[]
        contact=Image.new('RGB',(800,450),'#15202a');draw=ImageDraw.Draw(contact)
        for i,id in enumerate(sorted(fs)):
            name=names[id];a=arrays[id];style='floor'if id<2 else next(s for s,st in STYLES.items()if st<=id<st+16)
            reused=id<26
            assert np.all(a[:,:,3]==255)
            path=f'generated-{size}/source/{name}.png'
            if reused:
                p=out/path;p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(origin/(name+'.png'),p);files.append(path)
                source=dict(kind='reused',path='source/'+name+'.png',original_repository_path=str((origin/(name+'.png')).relative_to(R)))
            else:
                ims[path]=fs[id]
                source=dict(kind='generated',path='source/'+name+'.png',derived=size==16,
                    original_repository_path=f'assets/tilesets/{B.name}/source/wall_{style}.png',
                    reference_repository_path=f'assets/tilesets/{B.name}/source/reference-wall-32.png',
                    conversion_repository_path=f'assets/tilesets/{B.name}/source/conversion.json',
                    prompts_repository_path=f'assets/tilesets/{B.name}/source/prompts.md',
                    recipe='generated motif within protected common core; remaining pixels copied from matching existing shape')
            rect=dict(x=(i%10)*size,y=(i//10)*size,w=size,h=size);atlas.paste(fs[id],(rect['x'],rect['y']))
            tiles.append(dict(id=id,name=name,note=('既存床'if style=='floor' else {'base':'基本壁','damage':'損傷壁','moss':'苔壁'}[style]+' '+f'{id-STYLES[style]:02}'),
                group=style,tags=['candidate','castle','static',style],source=source,rect=rect))
            contact.paste(fs[id].resize((64,64),Image.Resampling.NEAREST),((i%10)*80+8,(i//10)*90))
            draw.text(((i%10)*80+3,(i//10)*90+65),f'{id} {style}',fill='white')
            if style in ['damage','moss']:
                ref=arrays[10+id-STYLES[style]]
                changed=int(np.any(a!=ref,axis=2).sum());assert changed>0
                non_remap=any(len(np.unique(a[(ref==color).all(axis=2)],axis=0))>1 for color in np.unique(ref.reshape(-1,4),axis=0))
                assert non_remap
                greens=sum(int(np.all(a[:,:,:3]==tuple(bytes.fromhex(c[1:])),axis=2).sum())for c in C['moss_extra_palette'])
                if style=='moss':assert greens>0
                protected_mismatches=int(np.any(a[~mask]!=ref[~mask],axis=1).sum());assert protected_mismatches==0
            else:changed=0;non_remap=False;greens=0;protected_mismatches=0
            stats.append(dict(size=size,id=id,name=name,style=style,byte_reused=reused,changed_from_base=changed,
                protected_mismatches=protected_mismatches,not_global_color_remap=non_remap,moss_green_pixels=greens,rgba_sha256=hashlib.sha256(a.tobytes()).hexdigest()))
        ims[f'generated-{size}/atlas.png']=atlas;ims[f'evidence/atlas-{size}-preview.png']=contact
        for sa,ia in STYLES.items():
            for m in range(16):
                for side,bit in enumerate(BITS):
                    for sb,ib in STYLES.items():
                        for n in range(16):
                            if bool(m&bit)==bool(n&BITS[(side+2)%4]):
                                assert np.array_equal(edge(arrays[ia+m],side),edge(arrays[ib+n],(side+2)%4))
                                all_edge_pixels+=size
                    if not m&bit:
                        for floor in [0,1]:
                            assert np.array_equal(edge(arrays[ia+m],side),edge(arrays[floor],(side+2)%4));all_edge_pixels+=size
            for m in [0,10,15]:
                repeat=Image.new('RGBA',(size*3,size*3))
                for y in range(3):
                    for x in range(3):repeat.paste(fs[ia+m],(x*size,y*size))
                ims[f'evidence/repeat-{sa}-{m:02}-{size}.png']=repeat.resize((384,384),Image.Resampling.NEAREST)
        # Every style/mask occurs as the centre of a compatible mixed-style star.
        width,height=48,22;grid=np.fromfunction(lambda y,x:(x//4+y//4)%2,(height,width),dtype=int)
        starts=list(STYLES.values())
        for st,start in enumerate(starts):
            for m in range(16):
                cx=st*16+(m%4)*4+1;cy=(m//4)*4+1;grid[cy,cx]=start+m
                for side,(dx,dy)in enumerate([(0,-1),(1,0),(0,1),(-1,0)]):
                    if m&BITS[side]:grid[cy+dy,cx+dx]=starts[(st+side+1)%3]+BITS[(side+2)%4]
        for x in range(1,47):grid[19,x]=starts[(x//3)%3]+(2 if x==1 else 8 if x==46 else 10)
        sample=Image.new('RGBA',(width*size,height*size));cells=[]
        for y in range(height):
            for x in range(width):
                id=int(grid[y,x]);sample.paste(fs[id],(x*size,y*size));cells.append(dict(x=x,y=y,tile_id=id))
                if x+1<width:assert np.array_equal(edge(arrays[id],1),edge(arrays[int(grid[y,x+1])],3));sample_edge_pixels+=size
                if y+1<height:assert np.array_equal(edge(arrays[id],2),edge(arrays[int(grid[y+1,x])],0));sample_edge_pixels+=size
        assert set(grid.ravel())==set(fs)
        ims[f'evidence/sample-map-{size}.png']=sample;ims[f'evidence/sample-map-{size}-preview.png']=sample.resize((1536,704),Image.Resampling.NEAREST)
        folder=f'generated-{size}';cid=B.name+'-'+str(size)
        data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=width,height=height,cells=cells)
        rules=[dict(id='castle-wall-'+style,mode='bitmask-4',members={str(m):start+m for m in range(16)})for style,start in STYLES.items()]
        data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'城内壁3系統 / {size}px / candidate',
            tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*10,height=size*5,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=[],autotiles=rules,
            groups=[dict(id=g,name=n)for g,n in [('floor','床'),('base','基本壁'),('damage','損傷壁'),('moss','苔壁')]],provenance=dict(method='generated-image-to-pixels',status='candidate',user_approved=False))
        data[f'{folder}/production.json']=dict(format='dq1editor-content-batch',version=1,batch=B.name,collection_id=cid,status='candidate',user_approved=False,
            tile_size=size,derived=size==16,tiles=50,representatives=50,new_tiles=32,reused_tiles=18,animations=0,autotiles=3,generation_calls_completed=C['generation_calls'],
            limitations=['中央だけ変更した表面差分。壁面の輪郭・接続口・床は元PNGを保持。','各rule内の壁ブラシのみ。異なるruleは対応maskの手動配置。','大欠損・窓扉合成・他地域展開・ゲーム適用・正式採用は別工程。'])
    # Preserve/reproduce the discarded thin-crack attempt, with an objective contrast comparison.
    rejected=read(B/'source/rejected/conversion-v1.json');spec=rejected['sources']['damage']
    raw=B/spec['path'];assert sha(raw)==spec['sha256'];original=Image.open(raw).crop(spec['crop'])
    revision=[]
    for size in [32,16]:
        before=quant(original,32,'damage') if size==32 else quant(previous,16,'damage')
        base=Image.open(R/f'assets/tilesets/castle-generated-r001/generated-{size}/source/wall_mask_15.png').convert('RGBA')
        a=np.array(base);q=np.array(before);x0,y0,x1,y1=C['core'][str(size)]
        mask=np.zeros((size,size),bool);mask[y0:y1,x0:x1]=True;a[mask]=q[mask];previous=Image.fromarray(a)
        ims[f'evidence/rejected-damage-v1-{size}.png']=previous
        final=np.array(ims[f'generated-{size}/source/wall_damage_15.png']);ref=np.array(base)
        darkest=tuple(bytes.fromhex(C['base_palettes'][str(size)][0][1:]))
        dark_colors=[tuple(bytes.fromhex(c[1:]))for c in C['base_palettes'][str(size)][:2]]
        count=lambda array:sum(int(np.all(array[:,:,:3]==color,axis=2)[mask].sum())for color in dark_colors)
        deepest=lambda array:int(np.all(array[:,:,:3]==darkest,axis=2)[mask].sum())
        assert count(final)>count(a)
        revision.append(dict(size=size,dark_cluster_palette=C['base_palettes'][str(size)][:2],base_dark_cluster_pixels=count(ref),rejected_dark_cluster_pixels=count(a),selected_dark_cluster_pixels=count(final),base_darkest_pixels=deepest(ref),rejected_darkest_pixels=deepest(a),selected_darkest_pixels=deepest(final),
            rejected_changed_from_base=int(np.any(a!=ref,axis=2).sum()),selected_changed_from_base=int(np.any(final!=ref,axis=2).sum()),selected_more_dark_cluster_pixels=True))
    data['evidence/revision-comparison.json']=dict(reason='thin damage-v1 crack faded after reduction; image-generated v2 has a thicker dark core',rows=revision)
    data['source-dependencies.json']=dict(base_commit=C['base_commit'],sha256=dependencies)
    data['id-mapping.json']=dict(tiles=stats,styles=STYLES,source_collection='castle-generated-r001',floor_ids=[0,1])
    data['palette.json']=dict(base=C['base_palettes'],moss_extra=C['moss_extra_palette'],alpha=255)
    data['placement-rules.json']=dict(status='candidate',user_approved=False,styles=STYLES,bits=dict(N=1,E=2,S=4,W=8),editable_core=C['core'],
        automatic='same selected rule only',mixed='manual IDs with corresponding mask',gameplay_applied=False)
    data['evidence/protection-adjustments.json']=dict(records=adjustments,scope='before-protection image to each final tile; every modified coordinate and RGBA; all changes outside core')
    data['evidence/pixel-validation.json']=dict(passed=True,tiles=stats,all_pair_edge_pixels=all_edge_pixels,sample_adjacency_pixels=sample_edge_pixels,
        edge_mismatches=0,protected_mismatches=0,generation_calls=C['generation_calls'],sample_cells=1056,distinct_per_size=50)
    for rel,im in ims.items():p=out/rel;p.parent.mkdir(parents=True,exist_ok=True);im.save(p);files.append(rel)
    for rel,v in data.items():p=out/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');files.append(rel)
    return files
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args()
    if args.check:
        with tempfile.TemporaryDirectory()as d:
            out=Path(d);files=build(out)
            for f in files:
                if f.endswith('.png'):
                    a,b=Image.open(out/f),Image.open(B/f);assert(a.size,a.mode,a.tobytes())==(b.size,b.mode,b.tobytes()),f
                else:assert read(out/f)==read(B/f),f
            for size in [32,16]:
                for name in ['stone_floor','stone_floor_variant',*[f'wall_mask_{m:02}'for m in range(16)]]:
                    f=f'generated-{size}/source/{name}.png';assert (out/f).read_bytes()==(B/f).read_bytes()==(R/f'assets/tilesets/castle-generated-r001'/f).read_bytes()
    else:files=build(B)
    print(json.dumps(dict(passed=True,files=len(files),tiles=100,new_tiles=64,reused_tiles=36)))
