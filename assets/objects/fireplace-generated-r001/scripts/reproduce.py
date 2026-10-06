#!/usr/bin/env python3
"""Replay archived flame crops over immutable candidate fireplaces. --check is read-only."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,tempfile,argparse
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=json.loads((B/'source/conversion.json').read_text());PAL=np.array([tuple(bytes.fromhex(c[1:]))for c in C['palette']],np.int32)
def read(p):return json.loads(p.read_text())
def quant(im,size,contrast=False):
 a=np.array(im.convert('RGB').resize(size,Image.Resampling.BOX),np.int32)
 if contrast:a=np.clip((a-128)*1.7+138,0,255).astype(np.int32)
 ix=((a[:,:,None,:]-PAL)**2).sum(-1).argmin(-1);return Image.fromarray(PAL[ix].astype(np.uint8)).convert('RGBA')
def build(out):
 data={};ims={};files=[];deps={};mapping=[];stats=[]
 def dep(p):deps[str(p.relative_to(R))]=hashlib.sha256(p.read_bytes()).hexdigest()
 for f,sha in C['sources'].items():assert hashlib.sha256((B/f).read_bytes()).hexdigest()==sha
 generated=Image.open(B/'source/flame-phases.png').convert('RGBA');box=C['aperture32'];x0,y0,x1,y1=box;mask=np.zeros((64,64),bool);mask[y0:y1,x0:x1]=True;ims['source/aperture-mask-32.png']=Image.fromarray((mask*255).astype(np.uint8))
 patches=[quant(generated.crop(c),(x1-x0,y1-y0),True)for c in C['phase_crops']]
 for size in [32,16]:
  folder=f'generated-{size}';cid=f'fireplace-generated-r001-{size}';atlas=Image.new('RGBA',(size*8,size*4));tiles=[];animations=[];assemblies=[];assembled={};sampleframes=[]
  for ground,index in [('wood',0),('stone',1)]:
   originals={};whole={}
   for n in [32,16]:
    srcdir=R/f'assets/tilesets/interior-generated-r001/generated-{n}';m=read(srcdir/'manifest.json');dep(srcdir/'manifest.json');im=Image.new('RGBA',(2*n,2*n));originals[n]=[]
    for part in range(4):
     oldid=128+index*4+part;t=next(t for t in m['tiles']if t['id']==oldid);p=srcdir/t['source']['path'];dep(p);tile=Image.open(p).convert('RGBA');originals[n].append((oldid,p,tile));im.paste(tile,((part%2)*n,(part//2)*n))
    whole[n]=im
   phase32=[whole[32].copy()]
   for patch in patches:
    im=whole[32].copy();im.paste(patch,(x0,y0));phase32.append(im)
   fs=phase32 if size==32 else [whole[16].copy()]+[quant(im,(32,32))for im in phase32[1:]]
   maskn=mask if size==32 else np.array(Image.fromarray((mask*255).astype(np.uint8)).resize((32,32),Image.Resampling.BOX))>0
   arrays=[np.array(im)for im in fs];assert len({a.tobytes()for a in arrays})==4
   for phase,im in enumerate(fs):
    a=arrays[phase];assert np.all(a[:,:,3]==255);assert np.array_equal(a[~maskn],arrays[0][~maskn]),(size,ground,phase);assert set(map(tuple,a[:,:,:3].reshape(-1,3))).issubset(set(map(tuple,PAL)))
    changed=np.any(a!=arrays[0],axis=2);yy,xx=np.where(changed);stats.append(dict(size=size,ground=ground,phase=phase,f0_exact_source=phase==0,outside_aperture_changes=0,changed_pixels=int(changed.sum()),changes=[dict(x=int(x),y=int(y),before=arrays[0][y,x].tolist(),after=a[y,x].tolist())for y,x in zip(yy,xx)]))
    ims[f'evidence/assembled-{ground}-{size}-f{phase}.png']=im;assembled[ground,phase]=im
    for part in range(4):
     id=index*16+phase*4+part;name=f'fireplace_{ground}_f{phase}_{part%2}_{part//2}';tile=im.crop(((part%2)*size,(part//2)*size,(part%2+1)*size,(part//2+1)*size));ims[f'{folder}/source/{name}.png']=tile;ax=id%8*size;ay=id//8*size;atlas.paste(tile,(ax,ay));oldid,p,oldtile=originals[size][part]
     if phase==0:assert tile.tobytes()==oldtile.tobytes()
     src=dict(kind='generated',path=f'source/{name}.png',derived=phase!=0 or size==16,original_repository_path='assets/objects/fireplace-generated-r001/source/flame-phases.png'if phase else str(p.relative_to(R)),conversion_repository_path='assets/objects/fireplace-generated-r001/source/conversion.json',prompts_repository_path='assets/objects/fireplace-generated-r001/source/prompts.md')
     tiles.append(dict(id=id,name=name,note=f'{ground} 暖炉 f{phase} / {part%2+1}列{part//2+1}段 / candidate',group=ground,tags=['candidate','generated','fireplace','animation','opaque','assembly'],source=src,rect=dict(x=ax,y=ay,w=size,h=size)))
     mapping.append(dict(size=size,id=id,phase=phase,ground=ground,part=part,upstream_collection=f'interior-generated-r001-{size}',upstream_id=oldid,upstream_png=str(p.relative_to(R)),reuse_exact=phase==0))
   for part in range(4):animations.append(dict(id=f'fireplace-{ground}-{part}',frames=[index*16+phase*4+part for phase in range(4)],durations_ms=[150]*4,loop=True))
   assemblies.append(dict(ground=ground,layout_cells=[2,2],frames=[[index*16+phase*4+p for p in range(4)]for phase in range(4)],shared_clock=True))
   srcdir=R/f'assets/tilesets/interior-generated-r001/generated-{size}';m=read(srcdir/'manifest.json');floorpath=srcdir/next(t for t in m['tiles']if t['id']==index)['source']['path'];dep(floorpath);floor=Image.open(floorpath).convert('RGBA');fa=np.array(floor)
   for phase in range(4):
    a=arrays[phase]
    for side in range(4):
     edge=[a[0],a[:,-1],a[-1],a[:,0]][side];fe=[fa[-1],fa[:,0],fa[0],fa[:,-1]][side];assert np.array_equal(edge,np.concatenate([fe,fe])),(ground,size,phase,side)
   for phase in range(4):
    ctx=Image.new('RGBA',(size*6,size*4))
    for y in range(4):
     for x in range(6):ctx.paste(floor,(x*size,y*size))
    ctx.paste(fs[phase],(size*2,size));ims[f'evidence/context-{ground}-{size}-f{phase}.png']=ctx
  data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'床別暖炉4フレーム / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*8,height=size*4,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=animations,autotiles=[],groups=[dict(id=g,name='木床'if g=='wood'else'石床')for g in ['wood','stone']],provenance=dict(method='generated-flame-crops-over-existing-fireplace',status='candidate',user_approved=False))
  data[f'{folder}/production.json']=dict(format='dq1editor-content-batch',version=1,batch='fireplace-generated-r001',collection_id=cid,status='candidate',user_approved=False,tile_size=size,tiles=32,representatives=8,animations=8,autotiles=0,generation_calls_completed=1,limitations=['床込み2x2。4部材を同時位相で描画する。','f0は既存ID128〜135のPNG画素を保持。','炉内矩形だけを変更し、外枠・薪下部・床・外周は固定。','照明・ダメージ・接触・正式採用は別工程。'])
  data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=4,height=2,cells=[dict(x=i*2+p%2,y=p//2,tile_id=i*16+p)for i in range(2)for p in range(4)])
  for phase in range(4):
   sm=Image.new('RGBA',(size*4,size*2));sm.paste(assembled['wood',phase],(0,0));sm.paste(assembled['stone',phase],(size*2,0));ims[f'evidence/sample-map-{size}-f{phase}.png']=sm;sampleframes.append(sm.convert('RGB'));ims[f'evidence/preview-{size}-f{phase}.png']=sm.resize((768,384),Image.Resampling.NEAREST)
  p=out/f'evidence/loop-{size}.gif';p.parent.mkdir(parents=True,exist_ok=True);sampleframes[0].save(p,save_all=True,append_images=sampleframes[1:],duration=150,loop=0,disposal=2);files.append(str(p.relative_to(out)))
  ims[f'{folder}/atlas.png']=atlas;data[f'assemblies-{size}.json']=dict(size=size,assemblies=assemblies,period_ms=600,gameplay_applied=False)
 data['source-dependencies.json']=dict(sha256=deps);data['id-mapping.json']=dict(entries=mapping);data['palette.json']=dict(colors=C['palette'],limit=16);data['evidence/pixel-validation.json']=dict(passed=True,frames=stats,external_edge_pixels=2*2*4*4*2*(32+16)//2,scope='Whole assembled image fixed outside aperture; f0 exact existing PNGs; all external edges match corresponding region floor. Internal cuts reconstructed by tile positions.')
 for p,im in ims.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);im.save(q);files.append(p)
 for p,v in data.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);q.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');files.append(p)
 return files
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args()
 if a.check:
  with tempfile.TemporaryDirectory()as t:
   out=Path(t);files=build(out)
   for f in files:
    if f.endswith('.png'):assert Image.open(out/f).tobytes()==Image.open(B/f).tobytes(),f
    elif f.endswith('.gif'):assert (out/f).read_bytes()==(B/f).read_bytes(),f
    else:assert read(out/f)==read(B/f),f
 else:files=build(B)
 print(json.dumps(dict(passed=True,files=len(files),tiles_per_size=32,animations_per_size=8)))
