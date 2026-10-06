#!/usr/bin/env python3
"""Rebuild from archived generated sources and referenced repository PNGs. Default: read-only verification."""
from pathlib import Path
import json,hashlib,argparse,tempfile
import numpy as np
from PIL import Image,ImageDraw
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=json.loads((B/'source/conversion.json').read_text());PAL=np.array([tuple(bytes.fromhex(x[1:])) for x in C['palette']],dtype=np.int32)
def read(p):return json.loads(p.read_text())
def quant(im,size=None):
 if size:im=im.resize(size,Image.Resampling.BOX)
 a=np.array(im.convert('RGBA'));idx=((a[:,:,:3].astype(np.int32)[:,:,None,:]-PAL[None,None,:,:])**2).sum(3).argmin(2);o=np.zeros(a.shape,dtype=np.uint8);o[:,:,:3]=PAL[idx];o[:,:,3]=np.where(a[:,:,3]>=C['alpha_resized_threshold'],255,0);o[o[:,:,3]==0]=0;return Image.fromarray(o)
def build(out):
 images={};data={};stats=dict(passed=True,frames=[],sources=3,animations=0,autotiles=0,contexts=5);masters=[]
 for v in C['sources'].values():assert hashlib.sha256((B/v['path']).read_bytes()).hexdigest()==v['sha256']
 for p,sha in C['dependencies'].items():assert hashlib.sha256((R/p).read_bytes()).hexdigest()==sha,p
 for f in C['frames']:
  im=Image.open(B/C['sources'][f['source']]['path']).convert('RGBA').crop(f['crop']);a=np.array(im);a[:,:,3]=np.where(a[:,:,3]>=C['alpha_source_threshold'],255,0);a[a[:,:,3]==0]=0;im=Image.fromarray(a);images[f"source/masks/{f['name']}.png"]=im.getchannel('A')
  w=f['width32'];h=round(im.height*w/im.width);assert h<=28;canvas=Image.new('RGBA',(32,32));canvas.paste(quant(im,(w,h)),((32-w)//2,f['baseline32']-h));masters.append(canvas)
 before=np.array(masters[1]);after=before.copy();start,end=C['chest_shared_rows32'];after[start:end]=np.array(masters[0])[start:end];masters[1]=Image.fromarray(after);images['evidence/chest-open-before-base-lock.png']=Image.fromarray(before)
 yy,xx=np.where(np.any(before!=after,axis=2));stats['chest_base_corrections']=[dict(x=int(x),y=int(y),before=before[y,x].tolist(),after=after[y,x].tolist()) for y,x in zip(yy,xx)]
 mapping=[];role_entries=[]
 for size in [32,16]:
  frames=[im.copy() if size==32 else quant(im,(16,16)) for im in masters];folder=f'generated-{size}';cid=f'objects-generated-r001-{size}';atlas=Image.new('RGBA',(size*4,size));tiles=[]
  for f,im in zip(C['frames'],frames):
   i=f['id'];a=np.array(im);alpha=a[:,:,3];ys,xs=np.where(alpha>0);assert set(np.unique(alpha))=={0,255};assert np.all(a[alpha==0]==0);assert set(map(tuple,a[alpha>0,:3])).issubset(set(map(tuple,PAL)));assert xs.min()>0 and xs.max()<size-1 and ys.min()>0 and ys.max()<size-1
   assert ys.max()==f['baseline32']*(size/32)-1
   images[f"{folder}/source/{f['name']}.png"]=im;atlas.paste(im,(i*size,0));stats['frames'].append(dict(id=i,size=size,bbox=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1],opaque_pixels=int((alpha>0).sum())))
   src=dict(kind='generated',path=f"source/{f['name']}.png",derived=size==16,original_repository_path='assets/objects/objects-generated-r001/'+C['sources'][f['source']]['path'],conversion_repository_path='assets/objects/objects-generated-r001/source/conversion.json',prompts_repository_path='assets/objects/objects-generated-r001/source/prompts.md')
   tiles.append(dict(id=i,name=f['name'],note=f"{f['name']} / candidate",tags=['candidate','generated','object','state' if i<2 else 'static'],group='chest' if i<2 else 'marker',source=src,rect=dict(x=i*size,y=0,w=size,h=size)))
   mapping.append(dict(id=i,name=f['name'],size=size,source_crop=f['crop'],pixel_sha256=hashlib.sha256(im.tobytes()).hexdigest()))
   role_entries.append(dict(role=f['name'],size=size,collection=cid,tile_ids=[i],layout_cells=[1,1],pixel_dimensions=[size,size],source_paths=[f'assets/objects/objects-generated-r001/{folder}/source/{f["name"]}.png'],background='transparent_overlay',reuse=False))
  shared_start=21 if size==32 else 11;assert np.array_equal(np.array(frames[0])[shared_start:],np.array(frames[1])[shared_start:]);assert frames[0].tobytes()!=frames[1].tobytes()
  stats.setdefault('chest_state_checks',[]).append(dict(size=size,shared_rows=[shared_start,size],base_equal=True,differing_pixels=int(np.any(np.array(frames[0])!=np.array(frames[1]),axis=2).sum()),automatic_animation=False))
  images[f'{folder}/atlas.png']=atlas;images[f'evidence/atlas-{size}-preview.png']=atlas.resize((768,192),Image.Resampling.NEAREST)
  data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'マップ物体4枠 / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*4,height=size,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=[],autotiles=[],groups=[dict(id='chest',name='宝箱の状態'),dict(id='marker',name='静止マーカー')],provenance=dict(method='generated-image-to-pixels',status='candidate',user_approved=False))
  data[f'{folder}/production.json']=dict(format='dq1editor-content-batch',version=1,batch='objects-generated-r001',collection_id=cid,status='candidate',user_approved=False,tile_size=size,derived=size==16,tiles=4,representatives=4,generation_calls_completed=3,animations=0,autotiles=0,limitations=['宝箱閉・開は状態差分。時間再生を定義しない。','報酬・開封済み・接触・転移先・イベント発火・正式採用は未設定。','再利用8用途はrole-mapping.jsonで参照し、新規4枚のatlasへ複製しない。'])
  data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=4,height=1,cells=[dict(x=i,y=0,tile_id=i) for i in range(4)])
  images[f'evidence/sample-map-{size}.png']=atlas
  hero=Image.open(R/f'assets/characters/hero-generated-r001/generated-{size}/source/hero_down_0.png').convert('RGBA');panels=[]
  for ctx in C['contexts']:
   path=R/f"assets/tilesets/{ctx['batch']}/generated-{size}";m=read(path/'manifest.json');tile=next(t for t in m['tiles'] if t['id']==ctx['floor']);floor=Image.open(path/tile['source']['path']).convert('RGBA');bg=Image.new('RGBA',(size*12,size*4))
   for y in range(4):
    for x in range(12):bg.paste(floor,(x*size,y*size))
   for i in range(4):bg.alpha_composite(frames[i],((i*3)*size,2*size));bg.alpha_composite(hero,((i*3+1)*size,2*size))
   images[f"evidence/context-{ctx['key']}-{size}.png"]=bg;panels.append(bg)
  panel=Image.new('RGB',(size*12,size*4*5+36*5),(24,29,37));draw=ImageDraw.Draw(panel)
  for j,(ctx,im) in enumerate(zip(C['contexts'],panels)):
   y=j*(size*4+36);draw.text((2,y+2),ctx['key']+f' / {size}px\nclosed open warp quest',fill='white');panel.paste(im,(0,y+36))
  factor=2 if size==32 else 4;images[f'evidence/context-comparison-{size}.png']=panel.resize((panel.width*factor,panel.height*factor),Image.Resampling.NEAREST)
  refs=[x for x in C['reused_roles'] if x['size']==size];unique={}
  for ref in refs:unique.setdefault(ref['role'],ref)
  refpanel=Image.new('RGBA',(size*16,size*3),(180,180,180,255))
  for i,ref in enumerate(unique.values()):
   for j,p in enumerate(ref['source_paths']):refpanel.alpha_composite(Image.open(R/p).convert('RGBA'),((i*2+j%ref['layout_cells'][0])*size,(j//ref['layout_cells'][0])*size))
  images[f'evidence/reused-roles-{size}.png']=refpanel.resize((1024,192),Image.Resampling.NEAREST)
 role_entries+=C['reused_roles'];expected={'chest_closed','chest_open','sign_generic','door_closed','door_open','stairs_up','stairs_down','warp_marker','shop_sign','inn_sign','healer_sign','quest_object_generic'}
 for size in [32,16]:assert {x['role'] for x in role_entries if x['size']==size}==expected
 data['role-mapping.json']=dict(version=1,status='candidate',gameplay_applied=False,roles_per_size=12,new_roles=4,reused_roles=8,entries=role_entries)
 data['id-mapping.json']=dict(version=1,frames=mapping);data['palette.json']=dict(opaque_colors=C['palette'],transparency='binary alpha; transparent RGB zero');data['evidence/pixel-validation.json']=stats
 data['placement-rules.json']=dict(version=1,chest=dict(anchor32=[16,30],anchor16=[8,15],shared_rows32=[21,32],shared_rows16=[11,16],states={'closed':0,'open':1},automatic_animation=False),warp_marker=dict(anchor32=[16,26],anchor16=[8,13],static=True),quest_object_generic=dict(anchor32=[16,30],anchor16=[8,15]),reuse='Follow role-mapping background and layout metadata. Region-specific doors and floor-specific 2x2 stairs stay in their source collections.',gameplay_applied=False)
 for p,im in images.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);im.save(q)
 for p,d in data.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);q.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
 return list(images)+list(data)
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path);args=ap.parse_args()
 if args.output:
  out=args.output.resolve();assert not out.exists() and B not in out.parents;out.mkdir(parents=True);files=build(out)
 else:
  with tempfile.TemporaryDirectory(prefix='objects-replay-') as temp:
   out=Path(temp);files=build(out)
   for name in files:
    p,q=out/name,B/name;assert q.exists(),name
    if p.suffix=='.png':assert Image.open(p).mode==Image.open(q).mode and Image.open(p).tobytes()==Image.open(q).tobytes(),name
    else:assert read(p)==read(q),name
 print(json.dumps(dict(passed=True,files=len(files),new_tiles_per_size=4,roles_per_size=12,reused_roles=8,animations=0,contexts=5)))
