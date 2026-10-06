#!/usr/bin/env python3
"""Build candidate brazier pixels from archived image_gen RGBA; --check is read-only."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,hashlib,tempfile,argparse
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=json.loads((B/'source/conversion.json').read_text());PAL=np.array([tuple(bytes.fromhex(c[1:]))for c in C['palette']],np.int32)
def read(p):return json.loads(p.read_text())
def quant(im,size):
 a=np.array(im.resize(size,Image.Resampling.BOX).convert('RGBA'));ix=((a[:,:,:3,None].transpose(0,1,3,2).astype(np.int32)-PAL)**2).sum(3).argmin(2);o=np.zeros(a.shape,np.uint8);o[:,:,:3]=PAL[ix];o[:,:,3]=np.where(a[:,:,3]>=128,255,0);o[o[:,:,3]==0]=0;return Image.fromarray(o)
def build(out):
 data={};ims={};files=[];source=B/C['source']['path'];assert hashlib.sha256(source.read_bytes()).hexdigest()==C['source']['sha256'];original=Image.open(source).convert('RGBA');frames=[];raw=[]
 for crop in C['crops']:
  im=original.crop(crop);a=np.array(im);a[:,:,3]=np.where(a[:,:,3]>=128,255,0);a[a[:,:,3]==0]=0;im=Image.fromarray(a);c=Image.new('RGBA',(32,32));c.paste(quant(im,(28,28)),(2,2));raw.append(np.array(c))
 yy=np.indices((32,32))[0];base=raw[0];support_colors={tuple(c)for c in PAL[6:]};support=(base[:,:,3]>0)&((yy>=20)|((yy>=14)&np.array([[tuple(v)in support_colors for v in row]for row in base[:,:,:3]])))
 ims['source/support-mask-32.png']=Image.fromarray((support*255).astype(np.uint8));adjustments=[]
 for i,a in enumerate(raw):
  b=a.copy();is_support=np.array([[tuple(v)in support_colors for v in row]for row in b[:,:,:3]])
  b[(yy>=20)|((yy>=14)&is_support)]=0;b[support]=base[support];frames.append(Image.fromarray(b));ys,xs=np.where(np.any(a!=b,axis=2));adjustments.append(dict(size=32,frame=i,changes=[dict(x=int(x),y=int(y),before=a[y,x].tolist(),after=b[y,x].tolist())for y,x in zip(ys,xs)]));ims[f'evidence/before-support-lock-f{i}.png']=Image.fromarray(a)
 stats=[];dependencies={};mapping=[]
 for size in [32,16]:
  fs=[f if size==32 else quant(f,(16,16))for f in frames];folder=f'generated-{size}';cid=f'brazier-generated-r001-{size}';atlas=Image.new('RGBA',(size*4,size));tiles=[]
  if size==16:
   aa=[np.array(im)for im in fs];mm=[(a[:,:,3]>0)&np.array([[tuple(v)in support_colors for v in row]for row in a[:,:,:3]])for a in aa];ms=mm[0];locked=[];ims['source/support-mask-16.png']=Image.fromarray((ms*255).astype(np.uint8))
   for i,(a,m)in enumerate(zip(aa,mm)):
    b=a.copy();b[m]=0;b[ms]=aa[0][ms];locked.append(Image.fromarray(b));ys,xs=np.where(np.any(a!=b,axis=2));adjustments.append(dict(size=16,frame=i,changes=[dict(x=int(x),y=int(y),before=a[y,x].tolist(),after=b[y,x].tolist())for y,x in zip(ys,xs)]))
   fs=locked
  arrays=[np.array(im)for im in fs];fixed=20 if size==32 else 10
  supports=[np.where(((a[:,:,3]>0)&np.array([[tuple(v)in support_colors for v in row]for row in a[:,:,:3]]))[:,:,None],a,0)for a in arrays]
  assert all(np.array_equal(a,supports[0])for a in supports)
  assert all(np.array_equal(a[fixed:],arrays[0][fixed:])for a in arrays);assert len({a[:fixed].tobytes()for a in arrays})==4
  for i,im in enumerate(fs):
   a=arrays[i];alpha=a[:,:,3];ys,xs=np.where(alpha>0);assert set(np.unique(alpha))=={0,255};assert np.all(a[alpha==0]==0);assert xs.min()>0 and xs.max()<size-1 and ys.min()>0 and ys.max()<size-1;assert set(map(tuple,a[alpha>0,:3])).issubset(set(map(tuple,PAL)))
   name=f'brazier_f{i}';ims[f'{folder}/source/{name}.png']=im;atlas.paste(im,(i*size,0));mapping.append(dict(id=i,size=size,name=name,crop=C['crops'][i],rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest()))
   tiles.append(dict(id=i,name=name,note=f'篝火 f{i} / candidate',group='brazier',tags=['candidate','generated','brazier','animation'],rect=dict(x=i*size,y=0,w=size,h=size),source=dict(kind='generated',path=f'source/{name}.png',derived=size==16,original_repository_path='assets/objects/brazier-generated-r001/source/brazier-sheet.png',conversion_repository_path='assets/objects/brazier-generated-r001/source/conversion.json',prompts_repository_path='assets/objects/brazier-generated-r001/source/prompts.md')))
   stats.append(dict(size=size,frame=i,bbox=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1],opaque_pixels=int((alpha>0).sum()),changed_from_previous=int(np.any(a!=arrays[(i-1)%4],axis=2).sum()),support_fixed=True))
  ims[f'{folder}/atlas.png']=atlas;ims[f'evidence/atlas-{size}-preview.png']=atlas.resize((768,192),Image.Resampling.NEAREST)
  data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'篝火4フレーム / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*4,height=size,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=[dict(id='brazier-flame',frames=[0,1,2,3],durations_ms=[150]*4,loop=True)],autotiles=[],groups=[dict(id='brazier',name='篝火')],provenance=dict(method='generated-image-to-pixels',status='candidate',user_approved=False))
  data[f'{folder}/production.json']=dict(format='dq1editor-content-batch',version=1,batch='brazier-generated-r001',collection_id=cid,status='candidate',user_approved=False,tile_size=size,derived=size==16,tiles=4,representatives=1,generation_calls_completed=1,animations=1,autotiles=0,limitations=['独立した1セルの器付き篝火。器と台座はf0共通。','支持部はf0共通化、炎は4コマ、150ms×4。','照明・ダメージ・接触・イベント・正式採用は別工程。'])
  data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=4,height=1,cells=[dict(x=i,y=0,tile_id=0)for i in range(4)])
  for phase,im in enumerate(fs):
   sample=Image.new('RGBA',(size*4,size))
   for i in range(4):sample.alpha_composite(im,(i*size,0))
   ims[f'evidence/sample-map-{size}-f{phase}.png']=sample
  gifframes=[]
  for phase in range(4):
   panel=Image.new('RGBA',(size*10,size*3*5),(24,29,37,255))
   for j,key in enumerate(['overworld-integrated','town','interior','castle','dungeon']):
    path=R/f'assets/tilesets/{key}-generated-r001/generated-{size}';m=read(path/'manifest.json');tile=next(t for t in m['tiles']if t['id']==0);fp=path/tile['source']['path'];floor=Image.open(fp).convert('RGBA');dependencies[str(fp.relative_to(R))]=hashlib.sha256(fp.read_bytes()).hexdigest();dependencies[str((path/'manifest.json').relative_to(R))]=hashlib.sha256((path/'manifest.json').read_bytes()).hexdigest()
    for y in range(3):
     for x in range(10):panel.paste(floor,(x*size,(j*3+y)*size))
    heroPath=R/f'assets/characters/hero-generated-r001/generated-{size}/source/hero_down_0.png';dependencies[str(heroPath.relative_to(R))]=hashlib.sha256(heroPath.read_bytes()).hexdigest();hero=Image.open(heroPath).convert('RGBA')
    for x in [1,4,7]:panel.alpha_composite(fs[phase],(x*size,(j*3+1)*size));panel.alpha_composite(hero,((x+1)*size,(j*3+1)*size))
   ims[f'evidence/context-{size}-f{phase}.png']=panel;gifframes.append(panel.convert('RGB'))
  q=out/f'evidence/context-{size}-loop.gif';q.parent.mkdir(parents=True,exist_ok=True);gifframes[0].save(q,save_all=True,append_images=gifframes[1:],duration=150,loop=0,disposal=2);files.append(str(q.relative_to(out)))
 data['source-dependencies.json']=dict(sha256=dependencies);data['id-mapping.json']=dict(frames=mapping);data['palette.json']=dict(opaque_colors=C['palette'],transparency='binary alpha; transparent RGB zero');data['placement-rules.json']=dict(status='candidate',gameplay_applied=False,layout_cells=[1,1],anchor32=[16,30],anchor16=[8,15],shared_lower_rows32=[20,32],shared_lower_rows16=[10,16],support_mask='source/support-mask-32.png',period_ms=600,lighting=False,damage=False)
 data['evidence/pixel-validation.json']=dict(passed=True,frames=stats,support_adjustments=adjustments,contexts=['field','town','interior','castle','dungeon'],generation_calls=1)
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
 print(json.dumps(dict(passed=True,files=len(files),frames_per_size=4,sizes=[32,16],contexts=5)))
