"""Build/verify the interior candidate from archived generated sources; no network."""
from pathlib import Path
import argparse, hashlib, json, math, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

B=Path(__file__).resolve().parents[1]
R=B.parents[2]
C=json.loads((B/'source/conversion.json').read_text())
PAL=np.array([list(bytes.fromhex(s[1:])) for s in json.loads((B/'palette.json').read_text())['colors']],dtype=np.int32)
def write(p,d):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def save(im,p):
 p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rgba(a):return Image.fromarray(np.asarray(a,dtype=np.uint8)).convert('RGBA')
def quant(im,size):
 a=np.array(im.convert('RGB').resize(size,Image.Resampling.BOX),np.int32)
 return rgba(PAL[((a[:,:,None,:]-PAL)**2).sum(-1).argmin(-1)])
def source_quant(im,size,name):
 prep=im.convert('RGB')
 if name in C.get('material_crops',{}):prep=prep.crop(C['material_crops'][name])
 if name in ['wood-floor','stone-floor','wall']:
  prep=prep.resize((256,256),Image.Resampling.BOX).filter(ImageFilter.MinFilter(3))
 a=np.array(prep.resize(size,Image.Resampling.BOX),np.float64)
 if name=='wood-floor':
  # A darker floor separates movable wood furniture from the background.
  a=np.clip((a-128)*1.55+105,0,255)
  choices=[0,6,7,8]
 elif name in ['stone-floor','wall']:
  lum=a.mean(-1);a=np.repeat(np.clip((lum-128)*1.5+125,0,255)[:,:,None],3,axis=2)
  choices=[0,10,11,12,15]
 else:
  a=np.clip((a-128)*1.7+138,0,255);choices=list(range(16))
 pal=PAL[choices];return rgba(pal[((a[:,:,None,:]-pal)**2).sum(-1).argmin(-1)])
def changes(a,b):
 a=np.array(a.convert('RGBA'));b=np.array(b.convert('RGBA'))
 return [{'x':int(x),'y':int(y),'before':a[y,x].tolist(),'after':b[y,x].tolist()} for y,x in np.argwhere(np.any(a!=b,axis=2))]
def edge(a,s):return [a[0],a[:,-1],a[-1],a[:,0]][s]
def label(info):
 name=info['name'];labels={'wood_floor':'木床','stone_floor':'石床','outside_void':'部屋の外側','wall_fill':'石壁の面'}
 if name in labels:return labels[name]
 parts=name.split('_');grounds={'wood':'木床用','stone':'石床用'}
 if parts[0]=='wall':return grounds[parts[1]]+'の壁・'+{'nw':'北西角','n':'北辺','ne':'北東角','w':'西辺','e':'東辺','sw':'南西角','s':'南辺','se':'南東角'}[parts[2]]
 if parts[0]=='door':return grounds[parts[1]]+'の北壁扉（'+('開' if parts[2]=='open' else '閉')+'）'
 roles={'counter':'カウンター','shelf':'本棚','table':'テーブル','chair':'椅子','bed':'ベッド','fireplace':'暖炉','rug':'敷物'}
 return f'{roles[parts[0]]}・{grounds[parts[1]]}（{int(parts[2])+1}列{int(parts[3])+1}段）'
def paired_seams(im):
 a=np.array(im.convert('RGB'));a[-2:]=a[:2];a[:,-2:]=a[:,:2]
 # Each edge has two equal pixels, making its 16px BOX derivative exact as well.
 a[:2]=a[-2:]=a[0];a[:,:2]=a[:,-2:]=a[:,0,None]
 a[:2,:2]=a[:2,-2:]=a[-2:,:2]=a[-2:,-2:]=a[0,0]
 return rgba(a)

def produce(out):
 raw={};tiles={};meta={};adjustments=[];objects={};assemblies={};maps={}
 for name,s in C['sources'].items():
  assert sha(B/s['path'])==s['sha256'],name
  raw[name]=Image.open(B/s['path']).convert('RGBA')
 def add(id,name,group,im,source,recipe,reference=None):
  assert id not in tiles;tiles[id]=im;meta[id]={'name':name,'group':group,'original':source,'recipe':recipe}
  if reference is not None:adjustments.append({'id':id,'reference':source,'recipe':recipe,'pixels':changes(reference,im)})
 for id,name in enumerate(['wood','stone']):
  before=source_quant(raw[name+'-floor'],(32,32),name+'-floor');im=paired_seams(before)
  save(before,out/f'evidence/material-{name}-before-seams-32.png')
  add(id,name+'_floor','floor',im,name+'-floor','BOX32 / shared palette / paired 2px opposite edges',before)
 add(2,'outside_void','support',rgba(np.tile(PAL[0],(32,32,1))),'wall','flat palette background for room exterior')
 wall0=source_quant(raw['wall'],(32,32),'wall');wall=paired_seams(wall0);add(3,'wall_fill','wall',wall,'wall','wall texture with paired opposite edges',wall0)
 # Eight manual perimeter pieces for each floor. North is a full-height face;
 # other walls are cutaway rims. Edge profiles derive from their adjacent parts.
 names=['nw','n','ne','w','e','sw','s','se']
 for f,ground in enumerate(['wood','stone']):
  floor=np.array(tiles[f].convert('RGB'));w=np.array(wall.convert('RGB'));v=PAL[0];parts={}
  a=w.copy();a[:2]=v;a[-4:]=floor[-4:];a[-2:]=floor[0];a[:,:2]=a[:,-2:]=a[:,0,None];parts['n']=a
  a=floor.copy();a[-8:]=w[-8:];a[-10:-8]=PAL[10];a[-2:]=v;a[:,:2]=a[:,-2:]=a[:,0,None];parts['s']=a
  for side in ['w','e']:
   a=floor.copy()
   if side=='w':a[:,:8]=w[:,:8];a[:,8:10]=PAL[10];a[:,:2]=v
   else:a[:,-8:]=w[:,-8:];a[:,-10:-8]=PAL[10];a[:,-2:]=v
   a[:2]=a[-2:]=a[0];parts[side]=a
  for name in ['nw','ne','sw','se']:
   a=parts['n' if name[0]=='n' else 's'].copy();s=parts[name[1]]
   if name[1]=='w':a[:,:10]=s[:,:10]
   else:a[:,-10:]=s[:,-10:]
   if name[0]=='n':a[-2:]=s[0];a[:2]=v
   else:a[:2]=s[-1];a[-2:]=v
   if name[1]=='w':a[:,:2]=v
   else:a[:,-2:]=v
   parts[name]=a
  ids={}
  for k,name in enumerate(names):
   id=10+f*20+k;ids[name]=id
   add(id,'wall_'+ground+'_'+name,'wall',rgba(parts[name]),'wall','manual room perimeter '+name+' over '+ground,wall0)
  maps[ground]={'floor':f,'outside':2,'wall_fill':3,'perimeter':ids}
  closed=np.array(source_quant(raw['door-closed'],(32,32),'door-closed').convert('RGB'));template=parts['n']
  closed[:2]=template[:2];closed[-4:]=template[-4:];closed[:,:2]=template[:,:2];closed[:,-2:]=template[:,-2:]
  opened=closed.copy();x0,y0,x1,y1=C['door_aperture_32'];opened[y0:y1,x0:x1]=np.array(source_quant(raw['door-open'],(32,32),'door-open').convert('RGB'))[y0:y1,x0:x1]
  for state,a in [('closed',closed),('open',opened)]:
   id=50+f*2+(state=='open');maps[ground]['door_'+state]=id
   ref=source_quant(raw['door-closed'],(32,32),'door-closed') if state=='closed' else rgba(closed)
   add(id,'door_'+ground+'_'+state,'door',rgba(a),'door-'+state,'north wall state; fixed frame / floor seams; aperture '+str(C['door_aperture_32']),ref)
 # Object silhouettes are archived separately, then baked on each floor for
 # the current single-tile sample/atlas consumer. 16px derives from finished 32px.
 next_id=100
 for name,(cw,ch) in C['furniture_cells'].items():
  s=C['sources'][name];im=raw[name].crop(s['crop']);a=np.array(im);a[:,:,3]=np.where(a[:,:,3]>=C['alpha_threshold'],255,0);im=Image.fromarray(a)
  target=(cw*32-8,ch*32-8);scale=min(target[0]/im.width,target[1]/im.height)
  size=(max(1,round(im.width*scale)),max(1,round(im.height*scale)));small=im.resize(size,Image.Resampling.BOX);rgb=source_quant(small,size,name);al=np.array(small.getchannel('A'));rgb.putalpha(Image.fromarray(np.where(al>=128,255,0).astype(np.uint8)))
  sprite=Image.new('RGBA',(cw*32,ch*32));sprite.alpha_composite(rgb,((cw*32-size[0])//2,(ch*32-size[1])//2))
  objects[name]=sprite;save(sprite,out/f'source/processed/{name}-32.png')
  save(sprite.getchannel('A'),out/f'source/masks/{name}-32.png')
  for f,ground in enumerate(['wood','stone']):
   canvas=Image.new('RGBA',sprite.size)
   for y in range(ch):
    for x in range(cw):canvas.paste(tiles[f],(x*32,y*32))
   canvas.alpha_composite(sprite);canvas=quant(canvas,canvas.size)
   if name=='counter':
    # A three-part counter can repeat its centre tile. Copy the two boundary
    # column pairs from the original object, keeping floor outside the silhouette.
    ar=np.array(canvas);profile=ar[:,48].copy()
    for x in [30,31,32,33,62,63,64,65]:ar[4:-4,x]=profile[4:-4]
    corrected=Image.fromarray(ar);adjustments.append({'assembly':name+'_'+ground,'recipe':'canonical 2px centre ports for extensible counter','pixels':changes(canvas,corrected)});canvas=corrected
   grid=[]
   for y in range(ch):
    row=[]
    for x in range(cw):
     id=next_id;next_id+=1;row.append(id)
     add(id,f'{name}_{ground}_{x}_{y}','furniture',canvas.crop((x*32,y*32,(x+1)*32,(y+1)*32)),name,f'alpha>=200 crop; fit {cw}x{ch} cells; palette16; over {ground}; part {x},{y}')
    grid.append(row)
   assemblies[name+'_'+ground]={'role':name,'floor':ground,'width':cw,'height':ch,'grid':grid,'repeat_center':name=='counter'}
   save(canvas,out/f'evidence/assembled-{name}-{ground}-32.png')
 return tiles,meta,adjustments,assemblies,maps,objects

def sample(maps,assemblies):
 width,height=42,28;g=np.full((height,width),2,int);rooms=[];placements=[]
 specs=[('bedroom','wood',1,1,12,12),('shop','wood',15,1,12,12),('hall','stone',29,1,12,15),('small','stone',1,16,9,10),('large','wood',12,16,16,10)]
 for name,ground,x,y,w,h in specs:
  r=maps[ground];p=r['perimeter'];g[y:y+h,x:x+w]=r['floor']
  g[y,x+1:x+w-1]=p['n'];g[y+h-1,x+1:x+w-1]=p['s'];g[y+1:y+h-1,x]=p['w'];g[y+1:y+h-1,x+w-1]=p['e']
  for xx,yy,k in [(x,y,'nw'),(x+w-1,y,'ne'),(x,y+h-1,'sw'),(x+w-1,y+h-1,'se')]:g[yy,xx]=p[k]
  dx=x+w//2;g[y,dx]=r['door_closed'];rooms.append({'name':name,'floor':ground,'origin':[x,y],'width':w,'height':h,'door':[dx,y]})
 def put(role,ground,x,y,repeat=0):
  a=assemblies[role+'_'+ground];grid=a['grid']
  if repeat:grid=[[grid[0][0]]+[grid[0][1]]*(repeat+1)+[grid[0][2]]]
  for j,row in enumerate(grid):
   for i,id in enumerate(row):
    assert g[y+j,x+i]==maps[ground]['floor'],(role,x+i,y+j);g[y+j,x+i]=id
  placements.append({'role':role,'floor':ground,'origin':[x,y],'grid':grid})
 for x,y in [(3,3),(6,3)]:put('bed','wood',x,y)
 put('shelf','wood',9,3);put('rug','wood',4,7);put('chair','wood',9,8)
 put('counter','wood',18,7,repeat=2);put('shelf','wood',17,3);put('shelf','wood',23,3);put('chair','wood',20,5)
 put('fireplace','stone',34,3);put('rug','stone',33,7);put('table','stone',34,10);put('chair','stone',33,10);put('chair','stone',37,10)
 put('bed','stone',3,18);put('shelf','stone',6,18);put('chair','stone',6,22);put('counter','stone',3,22)
 put('fireplace','wood',23,18);put('rug','wood',14,19);put('table','wood',18,20);put('chair','wood',17,20)
 return {'format':'dq1editor-tileset-preview','version':1,'name':'室内5室・寝室と店と石床広間','width':width,'height':height,'cells':[{'x':x,'y':y,'tile_id':int(g[y,x])}for y in range(height)for x in range(width)]},{'rooms':rooms,'objects':placements}

def verify(tiles,n,maps,assemblies,sm,layout,objects,out):
 a={id:np.array(im.convert('RGBA')) for id,im in tiles.items()};stats={};internal=set()
 def eq(id,s,j,label):
  assert np.array_equal(edge(a[id],s),edge(a[j],(s+2)%4)),(n,label,id,s,j)
  stats[label]=stats.get(label,0)+n
 for f in [0,1,2,3]:
  eq(f,0,f,'material_repeat');eq(f,1,f,'material_repeat')
 for r in maps.values():
  p=r['perimeter'];f=r['floor']
  for l,c,rr in [('nw','n','ne'),('sw','s','se')]:
   for x,y in [(l,c),(c,c),(c,rr)]:eq(p[x],1,p[y],'wall_horizontal')
  for t,c,b in [('nw','w','sw'),('ne','e','se')]:
   for x,y in [(t,c),(c,c),(c,b)]:eq(p[x],2,p[y],'wall_vertical')
  for k,s in [('n',2),('s',0),('w',1),('e',3)]:eq(p[k],s,f,'wall_to_floor')
  for k,s in [('nw',0),('n',0),('ne',0),('sw',2),('s',2),('se',2),('nw',3),('w',3),('sw',3),('ne',1),('e',1),('se',1)]:eq(p[k],s,2,'wall_to_exterior')
  for state in ['closed','open']:
   d=r['door_'+state]
   for l in ['nw','n']:eq(p[l],1,d,'door_wall')
   for rr in ['n','ne']:eq(d,1,p[rr],'door_wall')
   eq(d,0,2,'door_exterior');eq(d,2,f,'door_floor')
  mask=np.zeros((n,n),bool);x0,y0,x1,y1=C['door_aperture_32'];mask[y0*n//32:y1*n//32,x0*n//32:x1*n//32]=True
  assert np.array_equal(a[r['door_closed']][~mask],a[r['door_open']][~mask]);assert np.sum(np.any(a[r['door_closed']]!=a[r['door_open']],axis=-1))>n
 for name,asm in assemblies.items():
  cw,ch=asm['width'],asm['height'];rebuild=Image.new('RGBA',(cw*n,ch*n))
  for y,row in enumerate(asm['grid']):
   for x,id in enumerate(row):rebuild.paste(tiles[id],(x*n,y*n))
  original=Image.open(out/f'evidence/assembled-{name.replace("_","-")}-32.png');expected=original if n==32 else quant(original,(cw*n,ch*n));assert rebuild.tobytes()==expected.tobytes(),name
  for y,row in enumerate(asm['grid']):
   for x,id in enumerate(row):
    f=maps[asm['floor']]['floor']
    for s,yes in [(0,y==0),(1,x==cw-1),(2,y==ch-1),(3,x==0)]:
     if yes:eq(id,s,f,'furniture_to_floor')
  if asm['repeat_center']:
   l,c,r=asm['grid'][0]
   for x,y in [(l,c),(c,c),(c,r)]:eq(x,1,y,'counter_extension')
 # Natural adjacent pixels inside a multi-cell picture are verified by exact
 # reconstruction, not by forcing two neighbouring columns to the same colour.
 for obj in layout['objects']:
  ox,oy=obj['origin'];g=obj['grid']
  for y,row in enumerate(g):
   for x,id in enumerate(row):
    if x+1<len(row):internal.add((ox+x,oy+y,1))
    if y+1<len(g):internal.add((ox+x,oy+y,2))
 g=np.array([c['tile_id']for c in sm['cells']]).reshape(sm['height'],sm['width'])
 for state in ['closed','open']:
  gg=g.copy()
  for r in maps.values():gg[gg==r['door_closed']]=r['door_'+state]
  for y in range(gg.shape[0]):
   for x in range(gg.shape[1]):
    for s,xx,yy in [(1,x+1,y),(2,x,y+1)]:
     if xx<gg.shape[1]and yy<gg.shape[0]and(x,y,s)not in internal:eq(int(gg[y,x]),s,int(gg[yy,xx]),'sample_both_door_states')
 return {'size':n,'passed':True,'pixel_comparisons':sum(stats.values()),'by_scope':stats,'assemblies_reconstructed':len(assemblies),'internal_picture_edges_verified_by_reconstruction':len(internal),'door_frames_unchanged':True}

def build(out):
 t32,meta,adjustments,assemblies,maps,objects=produce(out);sm,layout=sample(maps,assemblies);ids=sorted(t32);mapping=[];report={'passed':True,'generation_calls':12,'adjustments':adjustments,'checks':[],'tiles_per_size':len(ids)}
 roles={'wood_floor':[0],'stone_floor':[1],'wall':[3],'wall_edge':[i for i in ids if 10<=i<50],'door_closed':[50,52],'door_open':[51,53]}
 for role in C['furniture_cells']:roles[role]=[id for asm in assemblies.values()if asm['role']==role for row in asm['grid']for id in row]
 write(out/'usage-map.json',{'status':'candidate','user_approved':False,'roles':[{'key':k,'tile_ids':v}for k,v in roles.items()],'support_ids':[2]})
 write(out/'room-layout-rules.json',{'version':1,'placement':'manual rectangular perimeter; north-wall doors; floor-specific furniture assemblies','minimum_room_cells':[3,3],'floors':maps,'assemblies':assemblies,'autotile_reason':'Eight asymmetric perimeter shapes and multi-cell objects cannot be represented by the current centre-cell bitmask-4 rule. Manual rules are explicit.','gameplay':'not configured'})
 write(out/'source/sample-layout.json',layout)
 for n in [32,16]:
  tiles=t32 if n==32 else {id:quant(im,(16,16))for id,im in t32.items()};folder=out/f'generated-{n}';rows=math.ceil(len(ids)/12);atlas=Image.new('RGBA',(12*n,rows*n));entries=[]
  for pos,id in enumerate(ids):
   info=meta[id];im=tiles[id];a=np.array(im);assert np.all(a[:,:,3]==255);assert set(map(tuple,a[:,:,:3].reshape(-1,3)))<=set(map(tuple,PAL));dst=folder/f'source/{info["name"]}.png';save(im,dst)
   x,y=(pos%12)*n,(pos//12)*n;atlas.paste(im,(x,y));source={'kind':'generated','path':f'source/{info["name"]}.png','derived':n==16,'original_repository_path':str(B.relative_to(R)/C['sources'][info['original']]['path']),'conversion_repository_path':str(B.relative_to(R)/'source/conversion.json'),'prompts_repository_path':str(B.relative_to(R)/'source/prompts.md'),'recipe':info['recipe']}
   if n==16:source['derived_from']={'tileset_id':B.name+'-32','tile_id':id,'size':{'width':32,'height':32}}
   entries.append({'id':id,'name':info['name'],'note':label(info),'group':info['group'],'tags':['interior','candidate','generated'],'source':source,'rect':{'x':x,'y':y,'w':n,'h':n}})
   mapping.append({'size':n,'id':id,'name':info['name'],'source':source['original_repository_path'],'recipe':info['recipe'],'sha256':sha(dst)})
  manifest={'format':'dq1editor-tileset','version':1,'tileset_id':B.name+f'-{n}','name':f'室内の最低部材 / 生成 / {n}px / candidate','tile_size':{'width':n,'height':n},'atlas':{'image':'atlas.png','width':atlas.width,'height':atlas.height,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[],'autotiles':[],'groups':[]}
  write(folder/'manifest.json',manifest);save(atlas,folder/'atlas.png');write(folder/'sample-map.json',sm)
  write(folder/'production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':B.name+f'-{n}','status':'candidate','user_approved':False,'tile_size':n,'derived':n==16,'tiles':len(ids),'minimum_role_keys':13,'generation_calls':12,'method':C['method'],'animations':0,'autotiles':0,'manual_aipaint_used':False,'limitations':['矩形室内の手動配置。扉は北壁用。','家具は木床・石床ごとの複数マス組み立て。','暖炉は静止画。扉は開閉画像で、通行・接触・遷移は未設定。']})
  check=verify(tiles,n,maps,assemblies,sm,layout,objects,out);report['checks'].append(check)
  for state in ['closed','open']:
   canvas=Image.new('RGBA',(sm['width']*n,sm['height']*n))
   for c in sm['cells']:
    id=c['tile_id']
    for r in maps.values():
     if id==r['door_closed']:id=r['door_'+state];break
    canvas.paste(tiles[id],(c['x']*n,c['y']*n))
   save(canvas,out/f'evidence/sample-{n}-{state}.png')
   if n==16:save(canvas.resize((canvas.width*2,canvas.height*2),Image.Resampling.NEAREST),out/f'evidence/sample-16-{state}-preview.png')
  contact=Image.new('RGB',(12*104,rows*104+24),'#eeeadd');draw=ImageDraw.Draw(contact);draw.text((8,5),f'Interior {n}px / {len(ids)} tiles / candidate',fill='#202d36')
  for pos,id in enumerate(ids):
   x,y=(pos%12)*104,(pos//12)*104+24;contact.paste(tiles[id].resize((80,80),Image.Resampling.NEAREST),(x+8,y));draw.text((x+4,y+81),f'{id} {meta[id]["name"][:13]}',fill='#202d36')
  save(contact,out/f'evidence/tiles-{n}.png')
 write(out/'id-mapping.json',{'tiles':mapping});write(out/'evidence/pixel-validation.json',report)
 return report

def main():
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path);a=p.parse_args()
 if a.output:
  out=a.output.resolve();assert not out.exists()and out!=B and B not in out.parents;out.mkdir(parents=True);report=build(out)
 else:
  with tempfile.TemporaryDirectory()as temp:
   out=Path(temp);report=build(out)
   for p in out.rglob('*'):
    if p.is_file():
     target=B/p.relative_to(out);assert target.exists(),target
     if p.suffix=='.png':assert Image.open(p).convert('RGBA').tobytes()==Image.open(target).convert('RGBA').tobytes(),target
     else:assert json.loads(p.read_text())==json.loads(target.read_text()),target
 print(json.dumps({'passed':True,'tiles_per_size':report['tiles_per_size'],'roles':13,'sources':12,'pixel_comparisons':sum(x['pixel_comparisons']for x in report['checks'])}))
if __name__=='__main__':main()
