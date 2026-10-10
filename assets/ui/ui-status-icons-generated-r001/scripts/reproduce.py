#!/usr/bin/env python3
"""Rebuild final static icons and pixel evidence from preserved generated originals."""
from pathlib import Path
from PIL import Image
import argparse, gzip, hashlib, io, json
import numpy as np
B=Path(__file__).resolve().parents[1];R=B.parents[2]
def read(p):return json.loads(p.read_text())
CFG=read(B/'source/conversion.json');PLAN=read(B/'source/plan/next-batch.json');GEO=read(B/'source/plan/geometry-contract.json');PAL=np.array(read(B/'source/palette.json')['colors'],dtype=np.int32)
NAMES=list(PLAN['ids']);OUTPUTS={};CHANGES=[]
def js(path,value):OUTPUTS[path]=(json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
def png(path,a):
    im=a if isinstance(a,Image.Image) else Image.fromarray(np.asarray(a,dtype='uint8'));f=io.BytesIO();im.save(f,format='PNG',optimize=False);OUTPUTS[path]=f.getvalue()
def sha(b):return hashlib.sha256(b).hexdigest()
def record(stage,before,after):
    ys,xs=np.where(np.any(before!=after,axis=2));rows=[{'x':int(x),'y':int(y),'before':before[y,x].tolist(),'after':after[y,x].tolist()} for y,x in zip(ys,xs)]
    path=f'source/corrections/{stage}.jsonl.gz';OUTPUTS[path]=gzip.compress((''.join(json.dumps(row,separators=(',',':'))+'\n' for row in rows)).encode(),mtime=0)
    CHANGES.append(dict(stage=stage,size=[before.shape[1],before.shape[0]],changed_pixels=len(rows),path=path,before_rgba_sha256=sha(before.tobytes()),after_rgba_sha256=sha(after.tobytes())))
def quant(a,key,stage):
    pal=PAL[CFG['subjects'][key]['palette_indices']];ind=np.argmin(((a[:,:,:3].astype('int32')[:,:,None,:]-pal)**2).sum(3),2);b=np.zeros_like(a);b[:,:,:3]=pal[ind];b[:,:,3]=np.where(a[:,:,3]>=128,255,0);b[b[:,:,3]==0]=0;record(stage,a,b);return b
def erode(m):
    a=np.pad(m,1);return m&a[:-2,1:-1]&a[2:,1:-1]&a[1:-1,:-2]&a[1:-1,2:]
def dilate(m):
    a=np.pad(m,1);return m|a[:-2,1:-1]|a[2:,1:-1]|a[1:-1,:-2]|a[1:-1,2:]
def components(m):
    unseen=set(map(tuple,np.argwhere(m)));out=[]
    while unseen:
        todo=[unseen.pop()];pts=[]
        while todo:
            y,x=todo.pop();pts.append((y,x))
            for dy in [-1,0,1]:
                for dx in [-1,0,1]:
                    q=(y+dy,x+dx)
                    if q in unseen:unseen.remove(q);todo.append(q)
        out.append(pts)
    return sorted(out,key=len,reverse=True)
def background(size,w,h,kind):
    colors={'dark':(16,22,32,255),'light':(235,228,213,255)}
    if kind in colors:return Image.new('RGBA',(w,h),colors[kind])
    yy,xx=np.indices((h,w));rgb=np.array([[87,93,104],[124,132,144]],dtype='uint8')[(yy//(size//2)+xx//(size//2))%2];return Image.fromarray(np.dstack([rgb,np.full((h,w),255,dtype='uint8')]))
def frame(size,cols,rows):
    folder=R/f'assets/ui/ui-basic-generated-r001/generated-{size}';m=read(folder/'manifest.json');tiles=[Image.open(folder/t['source']['path']).convert('RGBA') for t in m['tiles'][:9]];out=Image.new('RGBA',(cols*size,rows*size))
    for y in range(rows):
        for x in range(cols):out.paste(tiles[(0 if y==0 else 2 if y==rows-1 else 1)*3+(0 if x==0 else 2 if x==cols-1 else 1)],(x*size,y*size))
    return out
def audit_dependencies():
    baseline=read(B/'source/baseline.json');snapshots={'assets/catalog.json':'catalog-90.json','doc/asset-production-plan.md':'asset-production-plan.md','doc/asset-missing-list.md':'asset-missing-list.md'};result=[]
    for e in baseline['entries']:
        f=B/'source'/snapshots[e['path']] if e['path'] in snapshots else R/e['path'];b=f.read_bytes();blob=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();assert blob==e['git_blob'],e['path'];result.append(dict(path=e['path'],read_from=str(f.relative_to(R)),bytes=len(b),git_blob=blob,sha256=sha(b)))
    js('source-dependencies.json',dict(base_commit=baseline['base_commit'],files=result));return len(result)
def feature_check(key,a):
    n=len(a);k=n//16;m=a[:,:,3]>0;cc=components(m);dark=np.all(a[:,:,:3]==PAL[0],2)&m;light=np.all(a[:,:,:3]==PAL[1],2)&m;recorded={'key':key,'size':n,'alpha_components8':len(cc),'component_areas':[len(c) for c in cc]}
    if key=='status_poison':
        assert len(cc)==2 and len(cc[1])>=2
        gap=min(max(abs(y-v),abs(x-u)) for y,x in cc[0] for v,u in cc[1])-1;assert gap>=1
        recorded['transparent_gap_px']=int(gap)
    elif key=='status_sleep':
        assert len(cc)==1 and not np.any(m[6*k:10*k,10*k:14*k]);assert np.any(m[2*k:5*k,10*k:14*k]) and np.any(m[11*k:14*k,10*k:14*k]);recorded['right_opening_clear']=True
    elif key=='status_silence':
        pts=np.argwhere(light);assert len(pts)>=5*k and np.cov(pts.T)[0,1]<0
        coral=np.any(np.all(a[:,:,:3,None]==PAL[[10,11]].T,axis=2),axis=2)&m;assert np.any(coral[:,:8*k]) and np.any(coral[:,8*k:]);recorded['diagonal_highlight_pixels']=len(pts);recorded['mouth_color_on_both_sides']=True
    elif key=='status_curse':
        assert len(cc)==1
        inside=erode(m);yy,xx=np.indices(m.shape);pts=np.argwhere(dark&inside&(xx>=6*k)&(xx<10*k)&(yy>=3*k)&(yy<13*k));assert len(pts)>=6*k and np.ptp(pts[:,0])>=5*k and np.ptp(pts[:,1])>=k
        centers=[float(pts[pts[:,0]==y,1].mean()) for y in sorted(set(pts[:,0]))];steps=np.diff(centers);signs=np.sign(steps[steps!=0]);turns=int(np.count_nonzero(signs[1:]!=signs[:-1]));assert turns>=2
        # Solid row spans prove a closed diamond silhouette, rather than a severed token.
        for row in m:
            xs=np.where(row)[0]
            if len(xs):assert np.all(row[xs.min():xs.max()+1])
        recorded['internal_crack_pixels']=len(pts);recorded['crack_direction_changes']=turns;recorded['closed_silhouette']=True
    elif key=='status_buff':
        assert len(cc)==1 and np.all(m[8*k:11*k,7*k:9*k]);assert int(m[12*k:14*k].sum())>int(m[8*k:10*k].sum());assert int(m[5*k:7*k].sum())>int(m[2*k:4*k].sum());recorded['shaft_and_wide_lower_base']=True
    elif key=='status_debuff':
        assert not np.any(m[2*k:4*k,7*k:9*k]);assert np.any(m[2*k:4*k,:6*k]) and np.any(m[2*k:4*k,10*k:]);assert np.all(m[6*k:8*k,7*k:9*k]);assert int(m[9*k:11*k].sum())>int(m[11*k:13*k].sum());recorded['split_upper_base_and_down_tip']=True
    return recorded

def build():
    for version in read(B/'source/generation.json')['all_versions']:assert sha((B/version['raw_path']).read_bytes())==version['sha256']
    depcount=audit_dependencies();tiles={32:[],16:[]};raw_checks=[]
    for key in NAMES:
        c=CFG['subjects'][key];im=Image.open(B/c['raw_path']).convert('RGBA');a=np.array(im);bbox=Image.fromarray(np.where(a[:,:,3]>=128,255,0).astype('uint8')).getbbox();assert list(bbox)==c['alpha128_bounds'];box=c['square_crop'];assert box[2]-box[0]==box[3]-box[1];assert box[0]<=bbox[0] and box[1]<=bbox[1] and box[2]>=bbox[2] and box[3]>=bbox[3]
        crop=im.crop(box);png(f'source/processed/{key}-crop.png',crop);before=Image.new('RGBA',(32,32));before.paste(crop.resize(tuple(c['resize']),Image.Resampling.BOX),tuple(c['placement32']));a=np.array(before);png(f'source/processed/{key}-32-before.png',a);a=quant(a,key,key+'-32-palette-alpha');png(f'source/processed/{key}-32-draft.png',a)
        initial16=np.array(Image.fromarray(a).resize((16,16),Image.Resampling.BOX));draft16=quant(initial16,key,key+'-16-initial-palette-alpha');png(f'source/processed/{key}-16-draft.png',draft16)
        before=a.copy();m=a[:,:,3]>0;interior=erode(erode(m))
        if key=='status_curse':a[dilate(np.all(a[:,:,:3]==PAL[0],2)&interior)&interior,:3]=PAL[0]
        if key=='status_silence':
            yy,xx=np.indices(m.shape);band=(xx+yy>=27)&(xx+yy<=34);feature=np.all(a[:,:,:3]==PAL[1],2)&m&band;a[dilate(feature)&m&band,:3]=PAL[1]
        if key=='status_debuff':a[np.all(a[:,:,:3]==PAL[14],2)&erode(m),:3]=PAL[15]
        assert np.array_equal(before[:,:,3],a[:,:,3])
        record(key+'-32-feature-preservation',before,a);tiles[32].append(a.copy())
        before16=np.array(Image.fromarray(a).resize((16,16),Image.Resampling.BOX));png(f'source/processed/{key}-16-box.png',before16);b=quant(before16,key,key+'-16-final-palette-alpha');before=b.copy();mask=b[:,:,3]>0;edge=mask&~erode(mask)
        for y,x in np.argwhere(edge):
            block=a[y*2:y*2+2,x*2:x*2+2];dark=np.all(block[:,:,:3]==PAL[0],2)&(block[:,:,3]>0)
            if dark.sum()>=1:b[y,x,:3]=PAL[0]
        if key=='status_silence':
            for y,x in np.argwhere(mask):
                block=a[y*2:y*2+2,x*2:x*2+2];bright=np.all(block[:,:,:3]==PAL[1],2)&(block[:,:,3]>0)
                if bright.sum()>=2:b[y,x,:3]=PAL[1]
        assert np.array_equal(before[:,:,3],b[:,:,3]);record(key+'-16-source-footprint-contrast',before,b);tiles[16].append(b)
        raw_checks.append(dict(key=key,raw_size=list(im.size),raw_sha256=sha((B/c['raw_path']).read_bytes()),alpha128_bounds=list(bbox),square_crop=box,alpha128_pixels_lost_by_crop=0))
    results=[];features=[];colors=set();scenes=[];collections=[]
    for size in [32,16]:
        factor=size//16;folder=f'generated-{size}';cid=f'{B.name}-{size}';atlas=np.zeros((2*size,3*size,4),dtype='uint8');manifest=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'状態アイコン6用途 / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=3*size,height=2*size,margin=0,spacing=0,packing='row-major'),tiles=[],groups=[],animations=[],autotiles=[])
        for i,(key,a) in enumerate(zip(NAMES,tiles[size])):
            assert a.shape==(size,size,4) and set(np.unique(a[:,:,3]))=={0,255} and not np.any(a[a[:,:,3]==0]);box=Image.fromarray(a[:,:,3]).getbbox();assert box and min(box[0],box[1],size-box[2],size-box[3])>=2*factor
            colors.update(map(tuple,a[a[:,:,3]>0,:3].tolist()));assert len(colors)<=16
            png(f'{folder}/source/{key}.png',a);x,y=(i%3)*size,(i//3)*size;atlas[y:y+size,x:x+size]=a
            source=dict(kind='generated',path=f'source/{key}.png',derived=size==16,original_repository_path=f'assets/ui/{B.name}/source/raw/{key}.png',conversion_repository_path=f'assets/ui/{B.name}/source/conversion.json',prompts_repository_path=f'assets/ui/{B.name}/source/prompts.md')
            manifest['tiles'].append(dict(id=i,name=key,rect=dict(x=x,y=y,w=size,h=size),tags=['ui','status','static','candidate'],group='status',source=source));features.append(feature_check(key,a));results.append(dict(key=key,size=size,bounds=list(box),visible_pixels=int((a[:,:,3]>0).sum()),rgba_sha256=sha(a.tobytes()),alpha_sha256=sha(a[:,:,3].tobytes())))
        assert len({r['rgba_sha256'] for r in results if r['size']==size})==6
        assert len({r['alpha_sha256'] for r in results if r['size']==size})==6
        png(f'{folder}/atlas.png',atlas);js(f'{folder}/manifest.json',manifest)
        sample=dict(format='dq1editor-tileset-preview',version=1,name='状態アイコン全6用途',width=3,height=2,cells=[dict(x=i%3,y=i//3,tile_id=i) for i in range(6)]);js(f'{folder}/sample-map.json',sample);png(f'evidence/sample-map-{size}.png',atlas)
        js(f'{folder}/production.json',dict(format='dq1editor-content-batch',version=1,batch=B.name,collection_id=cid,status='candidate',user_approved=False,tile_size=size,derived=size==16,tiles=6,new_tiles=6,reused_tiles=0,animations=0,autotiles=0,generation_calls_completed=6,limitations=['状態の継続を示す静止アイコン。効果量・能力別区分・残り時間は表さない。','配置sidecarとpreviewはバッチ専用。状態計算・発火・解除・正式採用は別工程。']))
        collections.append(dict(id=cid,kind='tileset',name=f'状態アイコン6用途 {size}px',description='毒・睡眠・沈黙・呪い・強化・弱化 / static / candidate',manifest=f'assets/ui/{B.name}/{folder}/manifest.json',production=f'assets/ui/{B.name}/{folder}/production.json',sample=f'assets/ui/{B.name}/{folder}/sample-map.json'))
        for layout in GEO['layouts']:
            cols,rows=layout['panel_cells'];fg=frame(size,cols,rows)
            for bg in ['dark','light','checker']:
                for variant,ids in [('all',list(range(6))),('none',[])]+[(f'one-{i}',[i]) for i in range(6)]:
                    out=background(size,cols*size,rows*size,bg);out.alpha_composite(fg)
                    for i in ids:out.alpha_composite(Image.fromarray(tiles[size][i]),tuple(v*factor for v in layout['slots16'][i][:2]))
                    path=f'evidence/scene-{size}-{layout["id"]}-{bg}-{variant}-no-text.png';png(path,out);scenes.append(dict(size=size,layout=layout['id'],background=bg,variant=variant,path=path,rgba_sha256=sha(out.tobytes())))
        for gray in [False,True]:
            sheet=Image.new('RGBA',(6*size*4,3*size*5),(39,45,57,255))
            for row,bg in enumerate(['dark','light','checker']):
                for i,a in enumerate(tiles[size]):
                    icon=Image.fromarray(a)
                    if gray:
                        lum=icon.convert('L');icon=Image.merge('RGBA',(lum,lum,lum,icon.getchannel('A')))
                    tile=background(size,size,size,bg);tile.alpha_composite(icon);sheet.paste(tile,(i*size*4,row*size*5));sheet.paste(tile.resize((size*4,size*4),Image.Resampling.NEAREST),(i*size*4,row*size*5+size))
            png(f'evidence/contact-{size}'+('-grayscale' if gray else '')+'.png',sheet)
        # Compare existing static arrows and transient effect peaks alongside the new icons.
        old_ui=R/f'assets/ui/ui-basic-generated-r001/generated-{size}/source';refs=[Image.open(old_ui/'menu_arrow_up.png').convert('RGBA'),Image.open(old_ui/'menu_arrow_down.png').convert('RGBA')]
        fxsize=32 if size==16 else 64
        for batch,anim in [('battle-effect-elements-generated-r001','poison'),('battle-effect-status-generated-r001','buff'),('battle-effect-status-generated-r001','debuff')]:
            f=R/f'assets/battle/effects/{batch}/generated-{fxsize}';m=read(f/'manifest.json');id=next(a for a in m['animations'] if a['id']==anim)['frames'][2];t=next(t for t in m['tiles'] if t['id']==id);refs.append(Image.open(f/t['source']['path']).convert('RGBA'))
        compare=Image.new('RGBA',(11*size*2,6*size),(24,36,56,255))
        for i,im in enumerate([Image.fromarray(a) for a in tiles[size]]+refs):compare.alpha_composite(im,((i*2*size)+(2*size-im.width)//2,size));
        png(f'evidence/comparison-{size}.png',compare)
    js('collections.json',dict(collections=collections));js('status-layout.json',dict(format='dq1editor-status-layout-candidate',version=1,status='candidate',runtime_support=False,ids=PLAN['ids'],labels={s['key']:s['label_ja'] for s in PLAN['subjects']},anchor=GEO['anchor'],layouts=GEO['layouts'],fixture_order_is_gameplay_policy=False))
    js('source/corrections.json',dict(stages=CHANGES,changed_pixels=sum(x['changed_pixels'] for x in CHANGES),meaning='all same-canvas pixel corrections; dimension-changing square crop and BOX resampling are specified in conversion.json, with raw and intermediate PNGs retained'))
    js('evidence/pixel-validation.json',dict(passed=True,dependencies=depcount,raws=raw_checks,source_pngs=12,visible_rgb_count=len(colors),visible_rgb_colors=sorted(map(list,colors)),alpha=[0,255],transparent_rgb_zero=True,minimum_padding32=4,minimum_padding16=2,atlas_matches=12,unique_images_per_size=6,unique_silhouettes_per_size=6,images=results,features=features,scene_count=len(scenes),scenes=scenes))

ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args();build()
report=dict(passed=True,outputs=len(OUTPUTS),files=[dict(path=p,bytes=len(b),sha256=sha(b)) for p,b in sorted(OUTPUTS.items())]);js('evidence/reproduction.json',report)
for path,b in OUTPUTS.items():
    p=B/path
    if args.check:assert p.read_bytes()==b,path
    else:p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
for size in [32,16]:
    folder=B/f'generated-{size}';manifest=read(folder/'manifest.json');atlas=Image.open(folder/'atlas.png').convert('RGBA')
    for tile in manifest['tiles']:
        r=tile['rect'];source=Image.open(folder/tile['source']['path']).convert('RGBA');assert source.size==(size,size);assert source.tobytes()==atlas.crop((r['x'],r['y'],r['x']+size,r['y']+size)).tobytes()
print(json.dumps(dict(passed=True,outputs=len(OUTPUTS),source_pngs=12,scenes=96,correction_stages=len(CHANGES),changed_pixels=sum(x['changed_pixels'] for x in CHANGES))))
