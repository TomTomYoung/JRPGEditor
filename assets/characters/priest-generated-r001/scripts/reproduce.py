#!/usr/bin/env python3
"""Reproduce archived priest sprites without generation/network. Default is read-only verification.
--output requires a NEW directory outside this batch. Requires Pillow and NumPy.
"""
from pathlib import Path
import json,hashlib,argparse,tempfile
import numpy as np
from PIL import Image,ImageDraw
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=json.loads((B/'source/conversion.json').read_text());PAL=np.array([tuple(bytes.fromhex(x[1:])) for x in C['palette']],dtype=np.int32)
def read(p):return json.loads(p.read_text())
def quant(im,size=None):
 if size:im=im.resize(size,Image.Resampling.BOX)
 a=np.array(im.convert('RGBA'));rgb=a[:,:,:3].astype(np.int32);idx=((rgb[:,:,None,:]-PAL[None,None,:,:])**2).sum(3).argmin(2);o=np.zeros(a.shape,dtype=np.uint8);o[:,:,:3]=PAL[idx];o[:,:,3]=np.where(a[:,:,3]>=C['alpha_resized_threshold'],255,0);o[o[:,:,3]==0]=0;return Image.fromarray(o)
def build(out):
 images={};data={};gifs={};stats={'passed':True,'frames_per_size':8,'directions':4,'animations':4,'duration_ms':180,'cycle_ms':360,'sources':2,'contexts':5,'frames':[],'temporal':[],'head_corrections':[]}
 for v in C['sources'].values():assert hashlib.sha256((B/v['path']).read_bytes()).hexdigest()==v['sha256']
 for p,sha in C['dependencies'].items():assert hashlib.sha256((R/p).read_bytes()).hexdigest()==sha,p
 sheet=Image.open(B/'source/generated/priest-sheet.png').convert('RGBA');masters=[]
 for f in C['frames']:
  im=sheet.crop(f['crop']);a=np.array(im);a[:,:,3]=np.where(a[:,:,3]>=C['alpha_source_threshold'],255,0);a[a[:,:,3]==0]=0;im=Image.fromarray(a)
  images[f"source/masks/{f['name']}.png"]=im.getchannel('A')
  h=C['height32'];w=round(im.width*h/im.height);small=quant(im,(w,h));canvas=Image.new('RGBA',(32,32));canvas.paste(small,((32-w)//2,C['baseline32']-h));masters.append(canvas)
 for i in range(0,8,2):
  a=np.array(masters[i+1]);before=a.copy();a[:C['head_lock_rows32']]=np.array(masters[i])[:C['head_lock_rows32']];masters[i+1]=Image.fromarray(a)
  yy,xx=np.where(np.any(a!=before,axis=2));stats['head_corrections'].append({'id':i+1,'rows':[0,C['head_lock_rows32']],'pixels':[{'xy':[int(x),int(y)],'before':before[y,x].tolist(),'after':a[y,x].tolist()} for y,x in zip(yy,xx)]})
  images[f'evidence/{C["frames"][i+1]["name"]}-before-head-lock.png']=Image.fromarray(before)
 mapping=[]
 for size in [32,16]:
  frames=[im.copy() if size==32 else quant(im,(16,16)) for im in masters];heroes=[Image.open(R/f'assets/characters/hero-generated-r001/generated-{size}/source'/f"{f['name'].replace('priest_','hero_')}.png").convert('RGBA') for f in C['frames']];villagers=[Image.open(R/f'assets/characters/villager-generated-r001/generated-{size}/source'/f"{f['name'].replace('priest_','villager_')}.png").convert('RGBA') for f in C['frames']];soldiers=[Image.open(R/f'assets/characters/soldier-generated-r001/generated-{size}/source'/f"{f['name'].replace('priest_','soldier_')}.png").convert('RGBA') for f in C['frames']];merchants=[Image.open(R/f'assets/characters/merchant-generated-r001/generated-{size}/source'/f"{f['name'].replace('priest_','merchant_')}.png").convert('RGBA') for f in C['frames']];folder=f'generated-{size}';cid=f'priest-generated-r001-{size}';atlas=Image.new('RGBA',(size*4,size*2));tiles=[]
  for f,im in zip(C['frames'],frames):
   ident=f['id'];a=np.array(im);alpha=a[:,:,3];ys,xs=np.where(alpha>0);assert set(np.unique(alpha))=={0,255};assert np.all(a[alpha==0]==0);assert set(map(tuple,a[alpha>0,:3])).issubset(set(map(tuple,PAL)));assert ys.max()==(29 if size==32 else 14);assert xs.min()>0 and xs.max()<size-1 and ys.min()>0
   images[f"{folder}/source/{f['name']}.png"]=im;atlas.paste(im,(ident//2*size,ident%2*size));stats['frames'].append(dict(id=ident,size=size,bbox=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1],opaque_pixels=int((alpha>0).sum()),transparent_pixels=int((alpha==0).sum()),baseline=size-2 if size==32 else size-1))
   source=dict(kind='generated',path=f"source/{f['name']}.png",derived=size==16,frame=f['phase'],original_repository_path='assets/characters/priest-generated-r001/source/generated/priest-sheet.png',conversion_repository_path='assets/characters/priest-generated-r001/source/conversion.json',prompts_repository_path='assets/characters/priest-generated-r001/source/prompts.md')
   tiles.append(dict(id=ident,name=f['name'],note=f"僧侶・治療役 / {f['direction']} / f{f['phase']} / candidate",tags=['candidate','generated','priest','walk',f['direction']],group=f['direction'],source=source,rect=dict(x=ident//2*size,y=ident%2*size,w=size,h=size)))
   mapping.append(dict(id=ident,size=size,name=f['name'],source_crop=f['crop'],direction=f['direction'],phase=f['phase'],sha256=hashlib.sha256(im.tobytes()).hexdigest()))
  for i in range(0,8,2):
   a,z=np.array(frames[i]),np.array(frames[i+1]);delta=np.any(a!=z,axis=2);legs=delta[int(size*.6):];assert delta.sum()>size and legs.sum()>2,(size,i,delta.sum(),legs.sum());stats['temporal'].append(dict(size=size,direction=C['frames'][i]['direction'],changed_pixels=int(delta.sum()),lower_body_changed_pixels=int(legs.sum())))
   assert np.array_equal(a[:(10 if size==32 else 5)],z[:(10 if size==32 else 5)])
  images[f'{folder}/atlas.png']=atlas;images[f'evidence/atlas-{size}-preview.png']=atlas.resize((768,384),Image.Resampling.NEAREST)
  anim=[dict(id='priest-'+d,frames=[i*2,i*2+1],durations_ms=[180,180],loop=True) for i,d in enumerate(['down','left','right','up'])]
  data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'僧侶・治療役4方向歩行 / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*4,height=size*2,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=anim,autotiles=[],groups=[dict(id=d,name=d) for d in ['down','left','right','up']],provenance=dict(method='generated-sheet-to-pixels',status='candidate',user_approved=False))
  data[f'{folder}/production.json']=dict(role='priest_healer',archetype='priest_healer',format='dq1editor-content-batch',version=1,batch='priest-generated-r001',collection_id=cid,status='candidate',user_approved=False,tile_size=size,derived=size==16,tiles=8,representatives=4,generation_calls_completed=2,animations=4,autotiles=0,limitations=['表示用歩行候補。操作・移動速度・衝突・地形重ね順は未設定。','上下左右各2コマ、180ms固定。僧侶・治療役の会話・移動AI・他NPCは後続。'])
  data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=4,height=2,cells=[dict(x=x,y=y,tile_id=x*2+y) for y in range(2) for x in range(4)])
  for f in range(2):
   sm=Image.new('RGBA',(size*4,size*2))
   for y in range(2):
    for x in range(4):sm.paste(frames[x*2+(f if y==0 else 1)],(x*size,y*size))
   images[f'evidence/sample-map-{size}-f{f}.png']=sm
  walk=[];context_panels=[[],[]]
  for f in range(2):
   strip=Image.new('RGB',(size*4,size),(210,210,210))
   for x in range(4):strip.paste(frames[x*2+f],(x*size,0),frames[x*2+f])
   walk.append(strip.resize((size*4*6,size*6),Image.Resampling.NEAREST))
  gifs[f'evidence/walk-{size}.gif']=walk
  roster=[]
  for f in range(2):
   sheetcompare=Image.new('RGB',(size*4,size*5),(205,205,205))
   for x in range(4):
    assert frames[x*2+f].tobytes()!=heroes[x*2+f].tobytes() and frames[x*2+f].tobytes()!=villagers[x*2+f].tobytes() and frames[x*2+f].tobytes()!=soldiers[x*2+f].tobytes() and frames[x*2+f].tobytes()!=merchants[x*2+f].tobytes()
    sheetcompare.paste(heroes[x*2+f],(x*size,0),heroes[x*2+f]);sheetcompare.paste(villagers[x*2+f],(x*size,size),villagers[x*2+f]);sheetcompare.paste(soldiers[x*2+f],(x*size,size*2),soldiers[x*2+f]);sheetcompare.paste(merchants[x*2+f],(x*size,size*3),merchants[x*2+f]);sheetcompare.paste(frames[x*2+f],(x*size,size*4),frames[x*2+f])
   enlarged=sheetcompare.resize((768,960),Image.Resampling.NEAREST);images[f'evidence/roster-{size}-f{f}.png']=enlarged;roster.append(enlarged)
  gifs[f'evidence/roster-{size}.gif']=roster
  for context in C['contexts']:
   folderpath=R/f"assets/tilesets/{context['batch']}/generated-{size}";m=read(folderpath/'manifest.json');tile={t['id']:Image.open(folderpath/t['source']['path']).convert('RGBA') for t in m['tiles'] if t['id'] in [context['floor'],context.get('wall'),context.get('door')]+context.get('stairs',[])}
   bg=Image.new('RGBA',(size*22,size*6))
   for y in range(6):
    for x in range(22):bg.paste(tile[context['floor']],(x*size,y*size))
   if 'wall' in context:
    for x in range(22):bg.paste(tile[context['wall']],(x*size,size))
    bg.paste(tile[context['door']],(4*size,size))
   if 'stairs' in context:
    for j,t in enumerate(context['stairs']):bg.paste(tile[t],((17+j%2)*size,(3+j//2)*size))
   images[f"evidence/context-{context['key']}-{size}-background.png"]=bg
   for f in range(2):
    sc=bg.copy()
    for x,i in zip([1,6,11,16],[0,2,4,6]):
     sc.alpha_composite(frames[i+f],(x*size,4*size));sc.alpha_composite(heroes[i+f],((x+1)*size,4*size));sc.alpha_composite(villagers[i+f],((x+2)*size,4*size));sc.alpha_composite(soldiers[i+f],((x+3)*size,4*size));sc.alpha_composite(merchants[i+f],((x+4)*size,4*size))
    if 'door' in context:sc.alpha_composite(frames[6+f],(4*size,2*size))
    images[f"evidence/context-{context['key']}-{size}-f{f}.png"]=sc;context_panels[f].append(sc)
  montage=[]
  for f in range(2):
   panel=Image.new('RGB',(size*22,size*6*5+36*5),(24,29,37));draw=ImageDraw.Draw(panel)
   for j,(c,im) in enumerate(zip(C['contexts'],context_panels[f])):
    y=j*(size*6+36);draw.text((4,y+4),c['key']+f' / {size}px / phase {f}\npriest + hero + villager + soldier + merchant',fill='white');panel.paste(im,(0,y+36))
   scale=2 if size==32 else 4;montage.append(panel.resize((panel.width*scale,panel.height*scale),Image.Resampling.NEAREST));images[f'evidence/context-comparison-{size}-f{f}.png']=montage[-1]
  gifs[f'evidence/context-comparison-{size}.gif']=montage
 data['id-mapping.json']=dict(version=1,frames=mapping);data['palette.json']=dict(opaque_colors=C['palette'],transparency='binary alpha; transparent RGB zero')
 data['evidence/pixel-validation.json']=stats
 data['placement-rules.json']=dict(version=1,anchor32=[16,30],anchor16=[8,15],cell32=[32,32],cell16=[16,16],head_lock_rows32=[0,11],directions=['down','left','right','up'],duration_ms=180,cycle_ms=360,overlay='RGBA alpha compositing, sprite in one cell, terrain kept separately',gameplay_applied=False,contexts=C['contexts'])
 for p,im in images.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);im.save(q)
 for p,ims in gifs.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);ims[0].save(q,save_all=True,append_images=ims[1:],duration=180,loop=0,disposal=2)
 for p,d in data.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);q.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
 return list(images)+list(gifs)+list(data),stats
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path);args=ap.parse_args()
 if args.output:
  out=args.output.resolve();assert not out.exists() and B not in out.parents;out.mkdir(parents=True);files,stats=build(out)
 else:
  with tempfile.TemporaryDirectory(prefix='priest-replay-') as temp:
   out=Path(temp);files,stats=build(out)
   for name in files:
    p,q=out/name,B/name;assert q.exists(),name
    if p.suffix=='.png':assert Image.open(p).mode==Image.open(q).mode and Image.open(p).tobytes()==Image.open(q).tobytes(),name
    elif p.suffix=='.json':assert read(p)==read(q),name
    else:
     a,z=Image.open(p),Image.open(q);assert a.n_frames==z.n_frames and a.info['duration']==z.info['duration']==180,name
     for i in range(a.n_frames):a.seek(i);z.seek(i);assert a.convert('RGBA').tobytes()==z.convert('RGBA').tobytes(),name
 print(json.dumps(dict(passed=True,files=len(files),frames_per_size=8,animations_per_size=4,contexts=5,temporal=stats['temporal'])))
