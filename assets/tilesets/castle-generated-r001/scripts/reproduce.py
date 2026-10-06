"""Rebuild/verify castle candidate from archived sources. No imagegen/network calls."""
from pathlib import Path
import argparse, hashlib, json, math, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

B=Path(__file__).resolve().parents[1]
R=B.parents[2]
C=json.loads((B/'source/conversion.json').read_text())
PAL=np.array([list(bytes.fromhex(s[1:])) for s in json.loads((B/'palette.json').read_text())['colors']],dtype=np.int32)
BITS=[1,2,4,8]
DELTA=[(0,-1),(1,0),(0,1),(-1,0)]
def write(p,d):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def save(im,p):
 p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rgba(a):return Image.fromarray(np.asarray(a,dtype=np.uint8)).convert('RGBA')
def quant(im,size):
 a=np.array(im.convert('RGB').resize(size,Image.Resampling.BOX),np.int32)
 return rgba(PAL[((a[:,:,None,:]-PAL)**2).sum(-1).argmin(-1)])
def tone(im,size,choices=None,center=None):
 a=np.array(im.convert('RGB').resize(size,Image.Resampling.BOX),np.float64)
 if choices is not None:
  a=np.repeat(np.clip((a.mean(-1)-128)*C['tone_contrast']+center,0,255)[:,:,None],3,axis=2)
 else:
  a=np.clip((a-128)*C['object_contrast']+C['object_center'],0,255);choices=list(range(16))
 p=PAL[choices];return rgba(p[((a[:,:,None,:]-p)**2).sum(-1).argmin(-1)])
def changes(a,b):
 a=np.array(a.convert('RGBA'));b=np.array(b.convert('RGBA'))
 return [{'x':int(x),'y':int(y),'before':a[y,x].tolist(),'after':b[y,x].tolist()}for y,x in np.argwhere(np.any(a!=b,axis=2))]
def edge(a,s):return [a[0],a[:,-1],a[-1],a[:,0]][s]
def borders(a,color):
 a=a.copy();a[:2]=a[-2:]=color;a[:,:2]=a[:,-2:]=color;return a
def produce(out):
 raw={};tiles={};meta={};adjustments=[];assemblies={};objects={}
 for name,s in C['sources'].items():
  assert sha(B/s['path'])==s['sha256'],name;raw[name]=Image.open(B/s['path']).convert('RGBA')
 def add(id,name,note,group,im,src,recipe,ref=None):
  assert id not in tiles;tiles[id]=im;meta[id]={'name':name,'note':note,'group':group,'original':src,'recipe':recipe}
  if ref is not None:adjustments.append({'id':id,'recipe':recipe,'pixels':changes(ref,im)})
 floorcolor=PAL[C['floor_seam_palette_index']];wallcolor=PAL[C['wall_port_palette_index']]
 for f in [0,1]:
  prep=raw['stone-floor'].crop(C['floor_crops'][f]).resize((256,256),Image.Resampling.BOX).filter(ImageFilter.MinFilter(3))
  before=tone(prep,(32,32),[0,10,11,12,13],C['floor_centers'][f]);im=rgba(borders(np.array(before.convert('RGB')),floorcolor))
  save(before,out/f'evidence/floor-{f}-before-seams.png')
  add(f,['stone_floor','stone_floor_variant'][f],['石床','石床・明るい差分'][f],'floor',im,'stone-floor',f'crop {C["floor_crops"][f]}; grayscale center {C["floor_centers"][f]}; canonical 2px floor seams',before)
 prep=raw['wall'].crop(C['wall_crop']).resize((256,256),Image.Resampling.BOX).filter(ImageFilter.MinFilter(3))
 wall=tone(prep,(32,32),[10,11,12,13,14,15],C['wall_center']);wa=np.array(wall.convert('RGB'))
 # Thick masonry core with a 2px floor gutter. Each connected edge has an
 # identical profile, independent of the other three neighbours. These are
 # actual centre-cell bitmask-4 pieces, not room-perimeter orientation codes.
 for mask in range(16):
  a=np.array(tiles[0].convert('RGB'));a[2:30,2:30]=wa[2:30,2:30]
  for s,bit in enumerate(BITS):
   if mask&bit:
    if s==0:a[:4,2:30]=wallcolor
    if s==1:a[2:30,-4:]=wallcolor
    if s==2:a[-4:,2:30]=wallcolor
    if s==3:a[2:30,:4]=wallcolor
   else:
    if s==0:a[2:4,4:28]=PAL[15]
    if s==1:a[4:28,28:30]=PAL[10]
    if s==2:a[24:28,4:28]=PAL[11];a[28:30,4:28]=PAL[0]
    if s==3:a[4:28,2:4]=PAL[13]
  # Preserve the canonical profile even where perpendicular bevels meet.
  a[:2]=a[-2:]=floorcolor;a[:,:2]=a[:,-2:]=floorcolor
  if mask&1:a[:2,2:30]=wallcolor
  if mask&2:a[2:30,-2:]=wallcolor
  if mask&4:a[-2:,2:30]=wallcolor
  if mask&8:a[2:30,:2]=wallcolor
  add(10+mask,f'wall_mask_{mask:02}',f'城壁 {mask:02} / N1 E2 S4 W8','wall',rgba(a),'wall',f'bitmask-4 {mask}; masonry core and exposed bevels; 2px shared ports',wall)
 template=np.array(tiles[20].convert('RGB'));closed=np.array(tone(raw['door-closed'],(32,32)).convert('RGB'))
 closed[:2]=template[:2];closed[-2:]=template[-2:];closed[:,:2]=template[:,:2];closed[:,-2:]=template[:,-2:]
 opened=closed.copy();x0,y0,x1,y1=C['door_aperture_32'];opened[y0:y1,x0:x1]=np.array(tone(raw['door-open'],(32,32)).convert('RGB'))[y0:y1,x0:x1]
 for k,(state,a)in enumerate([('closed',closed),('open',opened)]):
  add(50+k,'door_'+state,'東西壁の扉・'+['閉','開'][k],'door',rgba(a),'door-'+state,'EW wall fixed frame; aperture '+str(C['door_aperture_32']),tone(raw['door-'+state],(32,32)))
 next_id=100
 for name,(cw,ch)in C['object_cells'].items():
  im=raw[name].crop(C['sources'][name]['crop']);ar=np.array(im);ar[:,:,3]=np.where(ar[:,:,3]>=C['alpha_threshold'],255,0);im=Image.fromarray(ar)
  if name=='rug':size=(cw*32-8,ch*32-8) # Recorded rectangular stretch makes a nine-slice carpet.
  else:
   scale=min((cw*32-8)/im.width,(ch*32-8)/im.height);size=(max(1,round(im.width*scale)),max(1,round(im.height*scale)))
  small=im.resize(size,Image.Resampling.BOX);sprite=tone(small,size,[0,10,11,12,13,14,15],C['stairs_down_center']) if name=='stairs-down' else tone(small,size);sprite.putalpha(Image.fromarray(np.where(np.array(small.getchannel('A'))>=128,255,0).astype(np.uint8)))
  obj=Image.new('RGBA',(cw*32,ch*32));obj.alpha_composite(sprite,((cw*32-size[0])//2,(ch*32-size[1])//2));objects[name]=obj
  save(obj,out/f'source/processed/{name}-32.png');save(obj.getchannel('A'),out/f'source/masks/{name}-32.png')
  for f in [0,1]:
   canvas=Image.new('RGBA',obj.size)
   for y in range(ch):
    for x in range(cw):canvas.paste(tiles[f],(x*32,y*32))
   canvas.alpha_composite(obj);canvas=quant(canvas,canvas.size)
   if name in ['railing','rug']:
    ar=np.array(canvas);before=canvas.copy()
    if name=='railing':
     profile=ar[:,48].copy()
     for x in [30,31,32,33,62,63,64,65]:ar[4:-4,x]=profile[4:-4]
    else:
     # A single shared 2px stripe at both tile boundaries makes each middle
     # row/column repeatable. The crossing has one explicitly shared colour.
     strip=ar[:,48].copy()
     for x in [30,31,32,33,62,63,64,65]:ar[:,x]=strip
     strip=ar[48].copy()
     for y in [30,31,32,33,62,63,64,65]:ar[y]=strip
    canvas=Image.fromarray(ar);adjustments.append({'assembly':name+str(f),'recipe':'repeatable middle ports from centre source profile','pixels':changes(before,canvas)})
   grid=[];role={'rug':'carpet','stairs-up':'stairs_up','stairs-down':'stairs_down'}.get(name,name)
   jp={'pillar':'柱','throne':'玉座','stairs-up':'上り階段','stairs-down':'下り階段','railing':'手すり','rug':'絨毯'}[name]
   for y in range(ch):
    row=[]
    for x in range(cw):
     id=next_id;next_id+=1;row.append(id)
     add(id,f'{role}_floor{f}_{x}_{y}',f'{jp}・床{f} / {x+1}列{y+1}段','object',canvas.crop((x*32,y*32,(x+1)*32,(y+1)*32)),name,f'alpha200/128; fit {cw}x{ch}; floor{f}; part {x},{y}; '+('stretch nine-slice'if name=='rug'else'preserve aspect'))
    grid.append(row)
   assemblies[f'{role}_floor{f}']={'role':role,'floor':f,'width':cw,'height':ch,'grid':grid,'repeat_x':name in ['railing','rug'],'repeat_y':name=='rug'}
   save(canvas,out/f'evidence/assembled-{role}-floor{f}-32.png')
 return tiles,meta,adjustments,assemblies

def sample(assemblies):
 width,height=38,28;g=np.zeros((height,width),int);walls=set();rooms=[];objects=[];doors=[]
 for name,f,x,y,w,h in [('great_hall',0,1,1,22,25),('stairs_room',1,25,1,12,14),('gallery',1,25,17,12,10)]:
  g[y:y+h,x:x+w]=f
  for xx in range(x,x+w):walls.update([(xx,y),(xx,y+h-1)])
  for yy in range(y,y+h):walls.update([(x,yy),(x+w-1,yy)])
  d=(x+w//2,y+h-1);doors.append(d);rooms.append({'name':name,'floor':f,'origin':[x,y],'width':w,'height':h,'door':list(d)})
 # A T-shaped internal partition and isolated block exercise structural pieces.
 walls.update((x,14)for x in range(2,9));walls.update((8,y)for y in range(11,18));walls.add((20,22))
 for x,y in walls:
  mask=sum(bit for bit,(dx,dy)in zip(BITS,DELTA)if(x+dx,y+dy)in walls);g[y,x]=10+mask
 for x,y in doors:assert g[y,x]==20;g[y,x]=50
 def put(role,f,x,y,w=None,h=None):
  a=assemblies[f'{role}_floor{f}'];w=w or a['width'];h=h or a['height']
  assert w==a['width']or(a['repeat_x']and w>=3);assert h==a['height']or(a['repeat_y']and h>=3)
  xs=[0]+[1]*(w-2)+[2]if a['repeat_x']else list(range(w));ys=[0]+[1]*(h-2)+[2]if a['repeat_y']else list(range(h))
  grid=[[a['grid'][j][i]for i in xs]for j in ys]
  for j,row in enumerate(grid):
   for i,id in enumerate(row):assert g[y+j,x+i]==f,(role,x+i,y+j,g[y+j,x+i]);g[y+j,x+i]=id
  objects.append({'role':role,'floor':f,'origin':[x,y],'grid':grid})
 put('throne',0,11,3);put('carpet',0,10,5,w=4,h=16)
 for x,y in [(5,5),(18,5),(5,9),(18,9),(18,15),(5,20)]:put('pillar',0,x,y)
 put('railing',0,9,22,w=7)
 put('stairs_up',1,27,4);put('stairs_down',1,32,4);put('railing',1,27,9,w=7)
 put('throne',1,30,19);put('carpet',1,29,21,w=4,h=4);put('pillar',1,27,20);put('pillar',1,34,20)
 sm={'format':'dq1editor-tileset-preview','version':1,'name':'城内・広間と上下階段室','width':width,'height':height,'cells':[{'x':x,'y':y,'tile_id':int(g[y,x])}for y in range(height)for x in range(width)]}
 return sm,{'rooms':rooms,'walls':[list(p)for p in sorted(walls)],'objects':objects,'doors':[list(p)for p in doors]}

def verify(tiles,n,assemblies,sm,layout,out):
 stats={};internal=set();arrays={id:np.array(im)for id,im in tiles.items()}
 def eq(i,s,j,scope):
  assert np.array_equal(edge(arrays[i],s),edge(arrays[j],(s+2)%4)),(n,i,s,j,scope)
  stats[scope]=stats.get(scope,0)+n
 for i in [0,1]:
  for j in [0,1]:
   for s in range(4):eq(i,s,j,'two_floor_all_sides')
 for m in range(16):
  for s,b in enumerate(BITS):
   if m&b:
    for k in range(16):
     if k&BITS[(s+2)%4]:eq(10+m,s,10+k,'wall_compatible_neighbours')
   else:
    for f in [0,1]:eq(10+m,s,f,'exposed_wall_to_floor')
 for id in [50,51]:
  for s in [0,2]:
   for f in [0,1]:eq(id,s,f,'door_to_floor')
  for s in [1,3]:
   for m in range(16):
    if m&BITS[(s+2)%4]:eq(id,s,10+m,'door_to_wall')
 a=arrays[50];b=arrays[51];ap=np.zeros((n,n),bool);x0,y0,x1,y1=[v*n//32 for v in C['door_aperture_32']];ap[y0:y1,x0:x1]=True
 assert np.array_equal(a[~ap],b[~ap]);assert not np.array_equal(a[ap],b[ap])
 for name,asm in assemblies.items():
  cw,ch=asm['width'],asm['height'];canvas=Image.new('RGBA',(cw*n,ch*n))
  for y,row in enumerate(asm['grid']):
   for x,id in enumerate(row):
    canvas.paste(tiles[id],(x*n,y*n))
    for s,yes in [(0,y==0),(1,x==cw-1),(2,y==ch-1),(3,x==0)]:
     if yes:eq(id,s,asm['floor'],'object_outer_to_floor')
  expected=Image.open(out/f'evidence/assembled-{asm["role"]}-floor{asm["floor"]}-32.png').convert('RGBA')
  if n==16:expected=quant(expected,canvas.size)
  assert canvas.tobytes()==expected.tobytes(),name
  if asm['repeat_x']:
   for row in asm['grid']:
    l,c,r=row
    for i,j in [(l,c),(c,c),(c,r)]:eq(i,1,j,'horizontal_extensions')
  if asm['repeat_y']:
   for x in range(cw):
    t,c,b=[row[x]for row in asm['grid']]
    for i,j in [(t,c),(c,c),(c,b)]:eq(i,2,j,'vertical_extensions')
 for obj in layout['objects']:
  ox,oy=obj['origin'];g=obj['grid']
  for y,row in enumerate(g):
   for x,id in enumerate(row):
    if x+1<len(row):internal.add((ox+x,oy+y,1))
    if y+1<len(g):internal.add((ox+x,oy+y,2))
 grid=np.array([c['tile_id']for c in sm['cells']]).reshape(sm['height'],sm['width'])
 for state in [50,51]:
  g=grid.copy();g[g==50]=state
  for y in range(g.shape[0]):
   for x in range(g.shape[1]):
    for s,xx,yy in [(1,x+1,y),(2,x,y+1)]:
     if xx<g.shape[1]and yy<g.shape[0]and(x,y,s)not in internal:eq(int(g[y,x]),s,int(g[yy,xx]),'sample_both_door_states')
 assert not np.array_equal(arrays[0],arrays[1])
 up=assemblies['stairs_up_floor0']['grid'];down=assemblies['stairs_down_floor0']['grid']
 assert any(not np.array_equal(arrays[u],arrays[d])for ur,dr in zip(up,down)for u,d in zip(ur,dr))
 return {'size':n,'passed':True,'pixel_comparisons':sum(stats.values()),'by_scope':stats,'assemblies_reconstructed':len(assemblies),'internal_picture_edges_verified_by_reconstruction':len(internal),'wall_masks':16,'door_frame_unchanged':True}

def build(out):
 t32,meta,adjustments,assemblies=produce(out);sm,layout=sample(assemblies);ids=sorted(t32);mapping=[]
 roles={'stone_floor':[0],'stone_floor_variant':[1],'wall':[25],'wall_edge':list(range(10,25)),'door_closed':[50],'door_open':[51]}
 for role in ['pillar','stairs_up','stairs_down','throne','carpet','railing']:roles[role]=[id for a in assemblies.values()if a['role']==role for row in a['grid']for id in row]
 write(out/'usage-map.json',{'status':'candidate','user_approved':False,'roles':[{'key':k,'tile_ids':v}for k,v in roles.items()],'support_ids':[]})
 write(out/'room-layout-rules.json',{'version':1,'placement':'bitmask-4 wall network; manually assembled floor-specific objects','floors':[0,1],'walls':{'mask_bits':{'N':1,'E':2,'S':4,'W':8},'tile_ids':{str(m):10+m for m in range(16)},'gutter_32px':2,'mode':'cutaway masonry with exposed southern face'},'doors':{'closed':50,'open':51,'replaces_wall_mask':10,'virtual_wall_member_for_neighbours':True,'direction':'east-west wall only; front faces south','paint_after_autotiling':True},'assemblies':assemblies,'gameplay':'not configured','limitations':['Wall corners retain a 2px stone-floor joint, also in filled blocks.','Door is a manual state and not an autotile member; repaint neighbouring wall cells with the door counted as wall.','Railing extends east-west only.','Carpet requires at least 3x3 cells.','Multi-cell objects are opaque floor-specific assemblies.']})
 write(out/'source/sample-layout.json',layout)
 report={'passed':True,'generation_calls':5,'reused_sources':5,'tiles_per_size':len(ids),'adjustments':adjustments,'checks':[]}
 for n in [32,16]:
  tiles=t32 if n==32 else{id:quant(im,(16,16))for id,im in t32.items()};folder=out/f'generated-{n}';rows=math.ceil(len(ids)/12);atlas=Image.new('RGBA',(12*n,rows*n));entries=[]
  for pos,id in enumerate(ids):
   info=meta[id];im=tiles[id];ar=np.array(im);assert np.all(ar[:,:,3]==255);assert set(map(tuple,ar[:,:,:3].reshape(-1,3)))<=set(map(tuple,PAL));dst=folder/f'source/{info["name"]}.png';save(im,dst)
   x,y=(pos%12)*n,(pos//12)*n;atlas.paste(im,(x,y));src=C['sources'][info['original']]
   source={'kind':'generated','path':f'source/{info["name"]}.png','derived':n==16,'original_repository_path':str((B/src['path']).resolve().relative_to(R)),'conversion_repository_path':str(B.relative_to(R)/'source/conversion.json'),'prompts_repository_path':str(B.relative_to(R)/'source/prompts.md'),'recipe':info['recipe'],'reused_original':src['reused']}
   if n==16:source['derived_from']={'tileset_id':B.name+'-32','tile_id':id,'size':{'width':32,'height':32}}
   entries.append({'id':id,'name':info['name'],'note':info['note'],'group':info['group'],'tags':['castle','candidate','generated'],'source':source,'rect':{'x':x,'y':y,'w':n,'h':n}})
   mapping.append({'size':n,'id':id,'name':info['name'],'source':source['original_repository_path'],'recipe':info['recipe'],'sha256':sha(dst)})
  manifest={'format':'dq1editor-tileset','version':1,'tileset_id':B.name+f'-{n}','name':f'城内の最低部材 / 生成 / {n}px / candidate','tile_size':{'width':n,'height':n},'atlas':{'image':'atlas.png','width':atlas.width,'height':atlas.height,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[],'autotiles':[{'id':'castle-wall','mode':'bitmask-4','members':{str(m):10+m for m in range(16)}}],'groups':[]}
  write(folder/'manifest.json',manifest);save(atlas,folder/'atlas.png');write(folder/'sample-map.json',sm)
  write(folder/'production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':B.name+f'-{n}','status':'candidate','user_approved':False,'tile_size':n,'derived':n==16,'tiles':len(ids),'minimum_role_keys':12,'generation_calls':5,'reused_sources':5,'method':C['method'],'animations':0,'autotiles':1,'manual_aipaint_used':False,'limitations':['東西方向の壁用扉。開閉は手動状態。','床2種ごとの複数マス組み立て。手すりは横延長、絨毯は縦横延長。','壁16形状の角には床色の細い目地。','通行・接触・遷移は未設定。']})
  report['checks'].append(verify(tiles,n,assemblies,sm,layout,out))
  for state in ['closed','open']:
   canvas=Image.new('RGBA',(sm['width']*n,sm['height']*n))
   for c in sm['cells']:
    id=51 if c['tile_id']==50 and state=='open'else c['tile_id'];canvas.paste(tiles[id],(c['x']*n,c['y']*n))
   save(canvas,out/f'evidence/sample-{n}-{state}.png')
   if n==16:save(canvas.resize((canvas.width*2,canvas.height*2),Image.Resampling.NEAREST),out/f'evidence/sample-16-{state}-preview.png')
  contact=Image.new('RGB',(12*104,rows*104+24),'#eeeadd');draw=ImageDraw.Draw(contact);draw.text((8,5),f'Castle {n}px / {len(ids)} tiles / candidate',fill='#202d36')
  for pos,id in enumerate(ids):
   x,y=(pos%12)*104,(pos//12)*104+24;contact.paste(tiles[id].resize((80,80),Image.Resampling.NEAREST),(x+8,y));draw.text((x+4,y+81),f'{id} {meta[id]["name"][:13]}',fill='#202d36')
  save(contact,out/f'evidence/tiles-{n}.png')
 write(out/'id-mapping.json',{'tiles':mapping});write(out/'evidence/pixel-validation.json',report);return report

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
 print(json.dumps({'passed':True,'tiles_per_size':report['tiles_per_size'],'roles':12,'new_sources':5,'reused_sources':5,'pixel_comparisons':sum(x['pixel_comparisons']for x in report['checks'])}))
if __name__=='__main__':main()
