#!/usr/bin/env python3
"""Deterministic generated-original -> UI pipeline. Python3, Pillow, NumPy.

--check builds in a temporary directory and byte-compares every generated artifact.
Raw originals, prompts, contracts and browser evidence are immutable inputs/nonoutputs.
"""
from pathlib import Path
import argparse, hashlib, io, json, tempfile
import numpy as np
from PIL import Image

B=Path(__file__).resolve().parents[1]
def read(p): return json.loads((B/p).read_text())
CFG=read('source/conversion.json'); GEO=read('source/plan-geometry-contract.json')
PLAN=read('source/plan-next-batch.json'); LAYOUT=read('ui-layout.json')
PAL=np.array(read('source/palette.json')['colors'],dtype=np.int32)
NAMES=list(PLAN['ids']); PREFIX=B.name
OUTPUTS={}; CHANGES=[]
def png(p,a):
    im=a if isinstance(a,Image.Image) else Image.fromarray(np.asarray(a,dtype=np.uint8))
    f=io.BytesIO();im.save(f,format='PNG',optimize=False);OUTPUTS[p]=f.getvalue()
def js(p,obj,compact=False): OUTPUTS[p]=(json.dumps(obj,ensure_ascii=False,indent=None if compact else 2,separators=(',',':') if compact else None)+'\n').encode()
def correction(stage,before,after):
    ys,xs=np.where(np.any(before!=after,axis=2))
    CHANGES.append({'stage':stage,'size':[before.shape[1],before.shape[0]],'count':len(xs),'pixels':[[int(x),int(y),before[y,x].tolist(),after[y,x].tolist()] for y,x in zip(ys,xs)]})
def quant(a,stage):
    b=a.copy(); rgb=a[:,:,:3].astype(np.int32)
    indices=np.argmin(((rgb[:,:,None,:]-PAL[None,None,:,:])**2).sum(axis=3),axis=2)
    b[:,:,:3]=PAL[indices];b[:,:,3]=np.where(a[:,:,3]>=128,255,0);b[b[:,:,3]==0]=0
    correction(stage,a,b);return b
def raw(name): return Image.open(B/f'source/generated/{name}.png').convert('RGBA')
def blank(n,m=None): return np.zeros((n,m or n,4),dtype=np.uint8)
def tidy_symbol(a,name,size):
    before=a.copy(); x0,y0,x1,y1=GEO['symbols'][name][f'bounds{size}']
    part=a[y0:y1,x0:x1].copy()
    # Union with mirrored source preserves the generated point when slightly off-center.
    mirror=part[::-1] if name=='cursor_right' else part[:,::-1]
    prefer=(mirror[:,:,3]>part[:,:,3]);part[prefer]=mirror[prefer]
    if name=='cursor_right': part[len(part)//2:]=part[:len(part)//2][::-1]
    else: part[:,part.shape[1]//2:]=part[:,:part.shape[1]//2][:,::-1]
    if name=='selection_marker':
        part[len(part)//2:]=part[:len(part)//2][::-1]
    # BOX threshold can lose the terminal tip; fit the retained source silhouette back
    # to its contracted half-open bounds using nearest-neighbour geometry restoration.
    bounds=Image.fromarray(part[:,:,3]).getbbox()
    part=np.array(Image.fromarray(part).crop(bounds).resize((x1-x0,y1-y0),Image.Resampling.NEAREST))
    if name!='selection_marker':
        mask=part[:,:,3]>0; pad=np.pad(mask,1)
        interior=mask & pad[:-2,1:-1] & pad[2:,1:-1] & pad[1:-1,:-2] & pad[1:-1,2:]
        part[mask & ~interior,:3]=PAL[0]
    a[y0:y1,x0:x1]=part
    if name=='selection_marker':
        l,t,r,b=GEO['symbols'][name][f'protected_clear_center{size}'];a[t:b,l:r]=0
    a[a[:,:,3]==0]=0;correction(f'{name}-{size}-geometry-outline',before,a)
    return a
def frame(tiles,size,w,h):
    out=Image.new('RGBA',(w*size,h*size))
    for y in range(h):
        for x in range(w):
            row=0 if y==0 else 2 if y==h-1 else 1
            col=0 if x==0 else 2 if x==w-1 else 1
            out.paste(Image.fromarray(tiles[3*row+col]),(x*size,y*size))
    return out
def background(size,w,h,kind):
    if kind!='checker':return Image.new('RGBA',(w,h),tuple(LAYOUT['backgrounds'][kind])+ (255,))
    yy,xx=np.indices((h,w)); rgb=np.array(LAYOUT['backgrounds']['checker'],dtype=np.uint8)[(yy//(size//2)+xx//(size//2))%2]
    return Image.fromarray(np.dstack([rgb,np.full((h,w),255,dtype=np.uint8)]))
def components(mask):
    unseen=set(map(tuple,np.argwhere(mask)));n=0
    while unseen:
        n+=1;todo=[unseen.pop()]
        while todo:
            y,x=todo.pop()
            for p in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
                if p in unseen:unseen.remove(p);todo.append(p)
    return n

def build():
    # Generated frame normalization: source material is sampled before rail repetition.
    first=blank(96); im=raw('window-frame');crop=im.crop(CFG['original_crops']['window-frame'])
    first[2:94,2:94]=np.array(crop.resize((92,92),Image.Resampling.BOX));png('source/processed/frame-32-before.png',first)
    normal=quant(first,'frame-32-palette-alpha'); before=normal.copy()
    yy,xx=np.indices((96,96));dist=np.minimum.reduce([yy,xx,95-yy,95-xx])
    normal[:]=0;normal[dist>=6]=[*PAL[1],255]
    for d,index in enumerate(CFG['frame32']['rail_palette_indices'],2):normal[dist==d]=[*PAL[index],255]
    correction('frame-32-square-rails-flat-center',before,normal);png('source/processed/frame-32-complete.png',normal)
    js('source/processed/frame-rail-samples.json',{'samples':[{'xy':xy,'raw_rgba':list(im.getpixel(tuple(xy))),'palette_index':idx,'mapped_rgb':PAL[idx].tolist()} for xy,idx in zip(CFG['frame32']['rail_raw_samples'],CFG['frame32']['rail_palette_indices'])]})
    tiles32={i:normal[(i//3)*32:(i//3+1)*32,(i%3)*32:(i%3+1)*32].copy() for i in range(9)}
    subjects={'cursor_right':'cursor-right','menu_arrow_up':'arrow-up','selection_marker':'selection-marker'}
    for name,subject in subjects.items():
        l,t,r,b=GEO['symbols'][name]['bounds32']; a=blank(32)
        a[t:b,l:r]=np.array(raw(subject).crop(CFG['original_crops'][subject]).resize((r-l,b-t),Image.Resampling.BOX))
        png(f'source/processed/{name}-32-before.png',a)
        a=tidy_symbol(quant(a,name+'-32-palette-alpha'),name,32);tiles32[PLAN['ids'][name]]=a
    tiles32[11]=tiles32[10][::-1].copy()
    tiles16={}
    for i in range(13):
        a=np.array(Image.fromarray(tiles32[i]).resize((16,16),Image.Resampling.BOX));png(f'source/processed/{NAMES[i]}-16-box.png',a)
        a=quant(a,NAMES[i]+'-16-palette-alpha')
        if i in (9,10,12):a=tidy_symbol(a,NAMES[i],16)
        if i==12:
            before=a.copy()
            # Thin generated L arms lose all light fill under BOX. Preserve the lightest
            # completed32 color in each already-visible 2x2 footprint, without adding alpha.
            for y,x in np.argwhere(a[:,:,3]>0):
                block=tiles32[i][y*2:y*2+2,x*2:x*2+2].reshape(-1,4)
                light=block[np.argmax(block[:,:3].mean(axis=1))]
                if light[:3].mean()>=180 and a[y,x,:3].mean()>80:a[y,x,:3]=light[:3]
            correction('selection_marker-16-source-footprint-light-fill',before,a)
        tiles16[i]=a
    before=tiles16[11].copy();tiles16[11]=tiles16[10][::-1].copy();correction('menu_arrow_down-16-completed-up-reflection',before,tiles16[11])
    results=[];allcolors=set();totalpositions=0;seampixels=0
    for size,tiles in ((32,tiles32),(16,tiles16)):
        folder=f'generated-{size}'; cid=f'{PREFIX}-{size}';atlas=blank(size*4)
        manifest={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'UI最低5用途 / {size}px / candidate','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*4,'height':size*4,'margin':0,'spacing':0,'packing':'row-major'},'tiles':[],'groups':[],'animations':[],'autotiles':[]}
        for i in range(13):
            a=tiles[i];name=NAMES[i];assert a.shape==(size,size,4)
            assert set(np.unique(a[:,:,3]))<={0,255};assert not np.any(a[a[:,:,3]==0])
            allcolors.update(map(tuple,a[a[:,:,3]>0,:3].tolist()))
            assert all(list(c) in PAL.tolist() for c in allcolors)
            png(f'{folder}/source/{name}.png',a);png(f'source/masks/{name}-{size}.png',a[:,:,3])
            x,y=(i%4)*size,(i//4)*size;atlas[y:y+size,x:x+size]=a
            subject='window-frame' if i<9 else 'cursor-right' if i==9 else 'arrow-up' if i in (10,11) else 'selection-marker'
            src={'kind':'generated','path':f'source/{name}.png','derived':size==16,'original_repository_path':f'assets/ui/{PREFIX}/source/generated/{subject}.png','conversion_repository_path':f'assets/ui/{PREFIX}/source/conversion.json','prompts_repository_path':f'assets/ui/{PREFIX}/source/prompts.md'}
            if i==11:src['transformation']='vertical flip of completed menu_arrow_up'
            manifest['tiles'].append({'id':i,'name':name,'rect':{'x':x,'y':y,'w':size,'h':size},'tags':['ui','candidate','static','frame' if i<9 else 'symbol'],'group':'window' if i<9 else 'symbols','source':src})
        png(f'{folder}/atlas.png',atlas);js(f'{folder}/manifest.json',manifest)
        js(f'{folder}/production.json',{'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':cid,'status':'candidate','user_approved':False,'tile_size':size,'derived':size==16,'tiles':13,'new_tiles':13,'reused_tiles':0,'animations':0,'autotiles':0,'generation_calls_completed':4,'limitations':['整数セル9slice・最小3×3セル。任意px幅・小数倍は対象外。','sidecarと合成fixtureはバッチ専用。ゲームUIローダーやエディタCSSは変更しない。','文字・点滅・状態icon・正式採用・ゲーム適用は別工程。']})
        sample={'format':'dq1editor-tileset-preview','version':1,'name':'UI全13部材・平面表示','width':8,'height':6,'cells':[]};sampleim=Image.new('RGBA',(8*size,6*size))
        for y in range(6):
            for x in range(8):
                i=(9+x if x<4 else 4) if y==5 else (0 if y==0 else 2 if y==4 else 1)*3+(0 if x==0 else 2 if x==7 else 1)
                sample['cells'].append({'x':x,'y':y,'tile_id':i});sampleim.paste(Image.fromarray(tiles[i]),(x*size,y*size))
        assert {c['tile_id'] for c in sample['cells']}==set(range(13));js(f'{folder}/sample-map.json',sample);png(f'evidence/sample-map-{size}.png',sampleim)
        symbolchecks=[]
        for name,spec in GEO['symbols'].items():
            a=tiles[spec['id']];actual=Image.fromarray(a[:,:,3]).getbbox();assert list(actual)==spec[f'bounds{size}'],(name,size,actual)
            n=components(a[:,:,3]>0);assert n==(4 if name=='selection_marker' else 1),(name,size,n)
            if name=='selection_marker':
                l,t,r,b=spec[f'protected_clear_center{size}'];assert not np.any(a[t:b,l:r])
            assert np.any(np.mean(a[a[:,:,3]>0,:3],axis=1)>=180),(name,size,'light fill lost')
            symbolchecks.append({'id':spec['id'],'bounds':actual,'components':n,'passed':True})
        assert np.array_equal(tiles[11],tiles[10][::-1])
        cases=[]
        # Independently inspect final assembled RGBA against region constraints and every actual cell junction.
        for w,h in GEO['frame']['cases_cells']:
            out=frame(tiles,size,w,h);a=np.array(out);yy,xx=np.indices(a.shape[:2]);d=np.minimum.reduce([xx,yy,w*size-1-xx,h*size-1-yy]);margin=size//16;band=size//8
            assert not np.any(a[d<margin]);assert np.all(a[d>=margin,3]==255)
            assert np.all(a[d>=margin+band]==np.array([*PAL[1],255]))
            for x in range(size,w*size,size):assert np.array_equal(a[:,x-1],a[:,x]);seampixels+=h*size
            for y in range(size,h*size,size):assert np.array_equal(a[y-1],a[y]);seampixels+=w*size
            totalpositions+=w*h*size*size;png(f'evidence/frame-{size}-{w}x{h}.png',out);cases.append({'cells':[w,h],'rgba_positions':w*h*size*size,'passed':True})
        for scene in LAYOUT['scenes']:
            w,h=scene['cells']; fg=frame(tiles,size,w,h) if scene.get('frame',True) else Image.new('RGBA',(w*size,h*size))
            if scene['id']=='selection':
                floor=Image.open(B/f'source/preview-references/floor-{size}.png').convert('RGBA');hero=Image.open(B/f'source/preview-references/hero-{size}.png').convert('RGBA')
                for y in range(h):
                    for x in range(w):fg.alpha_composite(floor,(x*size,y*size))
                fg.alpha_composite(hero,(size,size))
            for symbol in scene['symbols']:fg.alpha_composite(Image.fromarray(tiles[symbol['id']]),tuple(v*size for v in symbol['cell']))
            for bg in LAYOUT['backgrounds']:
                out=background(size,w*size,h*size,bg);out.alpha_composite(fg);png(f'evidence/scene-{scene["id"]}-{size}-{bg}-no-text.png',out)
        # Readability contact sheet: each of all13 assets on all3 backgrounds, native row plus nearest3x.
        sheet=Image.new('RGBA',(13*size*3,3*size*4),(39,45,57,255))
        for row,bg in enumerate(LAYOUT['backgrounds']):
            for i in range(13):
                tile=background(size,size,size,bg);tile.alpha_composite(Image.fromarray(tiles[i]));sheet.paste(tile,(i*size*3,row*size*4));sheet.paste(tile.resize((size*3,size*3),Image.Resampling.NEAREST),(i*size*3,row*size*4+size))
        png(f'evidence/contact-{size}.png',sheet)
        results.append({'size':size,'tiles':13,'frame_cases':cases,'symbols':symbolchecks,'up_down_reflection':True,'alpha_values':[0,255],'transparent_rgb_zero':True,'atlas_unused_cells_transparent':not np.any(atlas[3*size:,size:])})
    assert len(allcolors)<=16
    js('source/corrections.json',{'format':'dq1-ui-pixel-corrections','version':1,'tuple':'[x,y,before_rgba,after_rgba]','stages':CHANGES,'total_changed_pixels_across_stages':sum(x['count'] for x in CHANGES)},compact=True)
    js('evidence/pixel-validation.json',{'passed':True,'results':results,'shared_visible_rgb_colors':sorted(allcolors),'palette_size':len(allcolors),'assembled_region_positions':totalpositions,'matched_cell_junction_pixels':seampixels,'correction_stages':len(CHANGES),'correction_entries':sum(x['count'] for x in CHANGES),'source_origin':'4 original image_gen images; geometry/color normalization fully recorded','text_in_asset_pngs':False})

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
    for version in read('source/generation-history.json')['versions']:
        assert hashlib.sha256((B/version['raw_path']).read_bytes()).hexdigest()==version['sha256']
    for dep in read('source-dependencies.json')['files']:
        assert hashlib.sha256((B/dep['copy_path']).read_bytes()).hexdigest()==dep['sha256']
    build()
    if args.check:
        with tempfile.TemporaryDirectory() as tmp:
            for name,data in OUTPUTS.items():
                p=Path(tmp)/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
                assert (B/name).read_bytes()==p.read_bytes(),f'non-reproducible: {name}'
        result={'passed':True,'byte_identical_outputs':len(OUTPUTS),'files':[{ 'path':n,'sha256':hashlib.sha256(d).hexdigest()} for n,d in sorted(OUTPUTS.items())]}
        (B/'evidence/reproduction.json').write_text(json.dumps(result,indent=2)+'\n')
    else:
        for name,data in OUTPUTS.items():
            p=B/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
    print(json.dumps({'passed':True,'mode':'check' if args.check else 'write','outputs':len(OUTPUTS),'correction_entries':sum(x['count'] for x in CHANGES)}))
if __name__=='__main__':main()
