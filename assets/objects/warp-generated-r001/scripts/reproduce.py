#!/usr/bin/env python3
"""Deterministic image-to-pixel warp light candidate. --check performs no writes."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,tempfile,argparse
B=Path(__file__).resolve().parents[1]; R=B.parents[2]
def read(p): return json.loads(p.read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
C=read(B/'source/conversion.json'); PAL=np.array([tuple(bytes.fromhex(c[1:])) for c in C['palette']],np.int32)
def quant(im,size):
 a=np.array(im.resize(size,Image.Resampling.BOX).convert('RGBA'))
 ix=((a[:,:,:3,None].transpose(0,1,3,2).astype(np.int32)-PAL)**2).sum(3).argmin(2)
 o=np.zeros(a.shape,np.uint8);o[:,:,:3]=PAL[ix];o[:,:,3]=np.where(a[:,:,3]>=128,255,0);o[o[:,:,3]==0]=0
 return Image.fromarray(o)
def build(out):
 source=B/C['source']['path'];assert sha(source)==C['source']['sha256'];original=Image.open(source).convert('RGBA')
 ims={};data={};files=[];frames=[];dependencies={};stats=[];mapping=[]
 for i,crop in enumerate(C['crops']):
  a=np.array(original.crop(crop));a[:,:,3]=np.where(a[:,:,3]>=C['source_alpha_threshold'],255,0);a[a[:,:,3]==0]=0
  im=Image.fromarray(a);ims[f'source/mask-f{i}.png']=im.getchannel('A')
  tile=Image.new('RGBA',(32,32));tile.paste(quant(im,tuple(C['fit_size'])),tuple(C['offset']));frames.append(tile)
 for size in [32,16]:
  fs=frames if size==32 else [quant(f,(16,16)) for f in frames];folder=f'generated-{size}';cid=f'warp-generated-r001-{size}'
  arrays=[np.array(im) for im in fs];assert len({a.tobytes() for a in arrays})==4
  markerpath=R/f'assets/objects/objects-generated-r001/generated-{size}/source/warp_marker.png';assert sha(markerpath)==C['marker_sha256'][str(size)]
  marker=Image.open(markerpath).convert('RGBA');dependencies[str(markerpath.relative_to(R))]=sha(markerpath)
  atlas=Image.new('RGBA',(size*4,size));tiles=[];composites=[]
  for i,im in enumerate(fs):
   a=arrays[i];alpha=a[:,:,3];ys,xs=np.where(alpha>0);assert set(np.unique(alpha))=={0,255};assert np.all(a[alpha==0]==0)
   assert xs.min()>0 and xs.max()<size-1 and ys.min()>0 and ys.max()<size-1
   assert set(map(tuple,a[alpha>0,:3])).issubset(set(map(tuple,PAL)))
   bbox=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1];center=[(bbox[0]+bbox[2])/2,(bbox[1]+bbox[3])/2]
   assert all(abs(v-size/2)<=1 for v in center),center
   assert np.count_nonzero(alpha[size//2-1:size//2+1,size//2-2:size//2+2])==0,'open center'
   name=f'warp_light_f{i}';ims[f'{folder}/source/{name}.png']=im;atlas.paste(im,(i*size,0))
   combined=marker.copy();combined.alpha_composite(im);composites.append(combined);ims[f'evidence/marker-overlay-{size}-f{i}.png']=combined
   mapping.append(dict(id=i,size=size,name=name,crop=C['crops'][i],rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest()))
   tiles.append(dict(id=i,name=name,note=f'ワープ光 f{i} / candidate / 静止マーカー別',group='warp-light',tags=['candidate','generated','warp','animation','overlay'],rect=dict(x=i*size,y=0,w=size,h=size),source=dict(kind='generated',path=f'source/{name}.png',derived=size==16,original_repository_path='assets/objects/warp-generated-r001/source/warp-sheet.png',conversion_repository_path='assets/objects/warp-generated-r001/source/conversion.json',prompts_repository_path='assets/objects/warp-generated-r001/source/prompts.md')))
   stats.append(dict(size=size,frame=i,bbox=bbox,bbox_center=center,registration_center=[size/2,size/2],opaque_pixels=int((alpha>0).sum()),changed_from_previous=int(np.any(a!=arrays[(i-1)%4],axis=2).sum()),center_open=True))
  ims[f'{folder}/atlas.png']=atlas;ims[f'evidence/atlas-{size}-preview.png']=atlas.resize((768,192),Image.Resampling.NEAREST)
  data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'ワープ光4フレーム / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*4,height=size,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=[dict(id='warp-light',frames=[0,1,2,3],durations_ms=[200]*4,loop=True)],autotiles=[],groups=[dict(id='warp-light',name='ワープ光')],provenance=dict(method='generated-image-to-pixels',status='candidate',user_approved=False))
  data[f'{folder}/production.json']=dict(format='dq1editor-content-batch',version=1,batch='warp-generated-r001',collection_id=cid,status='candidate',user_approved=False,tile_size=size,derived=size==16,tiles=4,representatives=1,generation_calls_completed=1,animations=1,autotiles=0,limitations=['透過1セルの動く光。静止転移マーカーは別参照で変更しない。','中心固定、200ms×4、800msループ。','転移先・発火条件・当たり判定・ゲーム適用・正式採用は別工程。'])
  data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=4,height=1,cells=[dict(x=i,y=0,tile_id=0) for i in range(4)])
  for phase,im in enumerate(fs):
   sample=Image.new('RGBA',(size*4,size))
   for i in range(4): sample.alpha_composite(im,(i*size,0))
   ims[f'evidence/sample-map-{size}-f{phase}.png']=sample
  gifframes=[]
  for phase in range(4):
   panel=Image.new('RGBA',(size*10,size*15),(24,29,37,255))
   for j,key in enumerate(['overworld-integrated','town','interior','castle','dungeon']):
    path=R/f'assets/tilesets/{key}-generated-r001/generated-{size}';m=read(path/'manifest.json');fp=path/next(t for t in m['tiles'] if t['id']==0)['source']['path'];floor=Image.open(fp).convert('RGBA')
    for p in [fp,path/'manifest.json']:dependencies[str(p.relative_to(R))]=sha(p)
    for y in range(3):
     for x in range(10):panel.paste(floor,(x*size,(j*3+y)*size))
    hp=R/f'assets/characters/hero-generated-r001/generated-{size}/source/hero_down_0.png';dependencies[str(hp.relative_to(R))]=sha(hp);hero=Image.open(hp).convert('RGBA')
    # Each region: light only, marker only, marker+light; adjacent hero for scale.
    for x,obj in [(1,fs[phase]),(4,marker),(7,composites[phase])]:
     panel.alpha_composite(obj,(x*size,(j*3+1)*size));panel.alpha_composite(hero,((x+1)*size,(j*3+1)*size))
   ims[f'evidence/context-{size}-f{phase}.png']=panel;gifframes.append(panel.convert('RGB'))
  p=out/f'evidence/context-{size}-loop.gif';p.parent.mkdir(parents=True,exist_ok=True);gifframes[0].save(p,save_all=True,append_images=gifframes[1:],duration=200,loop=0,disposal=2);files.append(str(p.relative_to(out)))
 data['source-dependencies.json']=dict(base_commit=C['base_commit'],sha256=dependencies)
 data['id-mapping.json']=dict(frames=mapping)
 data['palette.json']=dict(opaque_colors=C['palette'],transparency='binary alpha; transparent RGB zero')
 data['placement-rules.json']=dict(status='candidate',gameplay_applied=False,layout_cells=[1,1],anchor32=[16,16],anchor16=[8,8],period_ms=800,layers=['region floor','unchanged static warp_marker (optional)','warp_light_fN'],static_marker_paths={str(s):f'assets/objects/objects-generated-r001/generated-{s}/source/warp_marker.png' for s in [32,16]},context_columns=['light only','marker only','marker plus light'],destination=None,trigger=None,collision=None)
 data['evidence/pixel-validation.json']=dict(passed=True,frames=stats,marker_sha256=C['marker_sha256'],static_marker_unchanged=True,contexts=['field','town','interior','castle','dungeon'],generation_calls=1)
 for p,im in ims.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);im.save(q);files.append(p)
 for p,v in data.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);q.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');files.append(p)
 return files
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args()
 if a.check:
  with tempfile.TemporaryDirectory() as t:
   out=Path(t);files=build(out)
   for f in files:
    if f.endswith('.png'): assert Image.open(out/f).tobytes()==Image.open(B/f).tobytes(),f
    elif f.endswith('.gif'): assert (out/f).read_bytes()==(B/f).read_bytes(),f
    else: assert read(out/f)==read(B/f),f
 else:files=build(B)
 print(json.dumps(dict(passed=True,files=len(files),frames_per_size=4,sizes=[32,16],contexts=5)))
