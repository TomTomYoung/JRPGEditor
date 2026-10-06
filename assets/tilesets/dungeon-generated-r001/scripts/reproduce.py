"""Rebuild/verify dungeon candidate from archived sources. No imagegen/network calls."""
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
  prep=raw['dungeon-floor'].crop(C['floor_crops'][f]).resize((256,256),Image.Resampling.BOX).filter(ImageFilter.MinFilter(3))
  before=tone(prep,(32,32),[0,1,2,3,4,5],C['floor_centers'][f]);im=rgba(borders(np.array(before.convert('RGB')),floorcolor))
  save(before,out/f'evidence/floor-{f}-before-seams.png')
  add(f,['dungeon_floor','dungeon_floor_variant'][f],['ダンジョン床','ダンジョン床・亀裂差分'][f],'floor',im,'dungeon-floor',f'crop {C["floor_crops"][f]}; grayscale center {C["floor_centers"][f]}; canonical 2px floor seams',before)
 prep=raw['dungeon-wall'].crop(C['wall_crop']).resize((256,256),Image.Resampling.BOX).filter(ImageFilter.MinFilter(3))
 wall=tone(prep,(32,32),[1,2,3,4,5,12],C['wall_center']);wa=np.array(wall.convert('RGB'))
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
    if s==0:a[2:4,4:28]=PAL[5]
    if s==1:a[4:28,28:30]=PAL[2]
    if s==2:a[24:28,4:28]=PAL[3];a[28:30,4:28]=PAL[0]
    if s==3:a[4:28,2:4]=PAL[4]
  # Preserve the canonical profile even where perpendicular bevels meet.
  a[:2]=a[-2:]=floorcolor;a[:,:2]=a[:,-2:]=floorcolor
  if mask&1:a[:2,2:30]=wallcolor
  if mask&2:a[2:30,-2:]=wallcolor
  if mask&4:a[-2:,2:30]=wallcolor
  if mask&8:a[2:30,:2]=wallcolor
  add(10+mask,f'wall_mask_{mask:02}',f'地下壁 {mask:02} / N1 E2 S4 W8','wall',rgba(a),'dungeon-wall',f'bitmask-4 {mask}; masonry core and exposed bevels; 2px shared ports',wall)
 template=np.array(tiles[20].convert('RGB'));closed=np.array(tone(raw['door-closed'],(32,32)).convert('RGB'))
 closed[:2]=template[:2];closed[-2:]=template[-2:];closed[:,:2]=template[:,:2];closed[:,-2:]=template[:,-2:]
 opened=closed.copy();x0,y0,x1,y1=C['door_aperture_32'];opened[y0:y1,x0:x1]=np.array(tone(raw['door-open'],(32,32)).convert('RGB'))[y0:y1,x0:x1]
 for k,(state,a)in enumerate([('closed',closed),('open',opened)]):
  add(50+k,'door_'+state,'東西壁の扉・'+['閉','開'][k],'door',rgba(a),'door-'+state,'EW wall fixed frame; aperture '+str(C['door_aperture_32']),tone(raw['door-'+state],(32,32)))
 # Reuse the generated energy diamond; close or open its four connections.
 # Endpoint bands are copied from an explicitly defined cyan/cream profile.
 barrier=quant(raw['barrier'].crop(C['sources']['barrier']['crop']),(32,32))
 for mask in range(16):
  a=np.array(barrier.convert('RGB'));a=borders(a,floorcolor)
  profile=np.tile(floorcolor,(32,1));profile[12:20]=PAL[14];profile[14:18]=PAL[15]
  for side,bit in enumerate(BITS):
   if mask&bit:
    if side==0:a[:2]=profile
    if side==1:a[:,-2:]=profile[:,None,:]
    if side==2:a[-2:]=profile
    if side==3:a[:,:2]=profile[:,None,:]
  add(60+mask,f'barrier_mask_{mask:02}',f'結界 {mask:02} / N1 E2 S4 W8','barrier',rgba(a),'barrier',f'bitmask-4 {mask}; cyan/cream energy ports; closed sides share floor seams',barrier)
 next_id=100
 for name,(cw,ch)in C['object_cells'].items():
  im=raw[name].crop(C['sources'][name]['crop']);ar=np.array(im);ar[:,:,3]=np.where(ar[:,:,3]>=C['alpha_threshold'],255,0);im=Image.fromarray(ar)
  scale=min((cw*32-8)/im.width,(ch*32-8)/im.height);size=(max(1,round(im.width*scale)),max(1,round(im.height*scale)))
  small=im.resize(size,Image.Resampling.BOX);sprite=tone(small,size,[0,1,2,3,4,5,12,15],C['stairs_down_center']) if name=='stairs-down' else tone(small,size);sprite.putalpha(Image.fromarray(np.where(np.array(small.getchannel('A'))>=128,255,0).astype(np.uint8)))
  obj=Image.new('RGBA',(cw*32,ch*32));obj.alpha_composite(sprite,((cw*32-size[0])//2,(ch*32-size[1])//2));objects[name]=obj
  save(obj,out/f'source/processed/{name}-32.png');save(obj.getchannel('A'),out/f'source/masks/{name}-32.png')
  for f in [0,1]:
   canvas=Image.new('RGBA',obj.size)
   for y in range(ch):
    for x in range(cw):canvas.paste(tiles[f],(x*32,y*32))
   canvas.alpha_composite(obj);canvas=quant(canvas,canvas.size)
   grid=[];role={'stairs-up':'stairs_up','stairs-down':'stairs_down'}.get(name,name)
   jp={'stairs-up':'上り階段','stairs-down':'下り階段'}[name]
   for y in range(ch):
    row=[]
    for x in range(cw):
     id=next_id;next_id+=1;row.append(id)
     add(id,f'{role}_floor{f}_{x}_{y}',f'{jp}・床{f} / {x+1}列{y+1}段','object',canvas.crop((x*32,y*32,(x+1)*32,(y+1)*32)),name,f'alpha200/128; fit {cw}x{ch}; floor{f}; part {x},{y}; preserve aspect')
    grid.append(row)
   assemblies[f'{role}_floor{f}']={'role':role,'floor':f,'width':cw,'height':ch,'grid':grid,'repeat_x':False,'repeat_y':False}
   save(canvas,out/f'evidence/assembled-{role}-floor{f}-32.png')
 return tiles,meta,adjustments,assemblies

def sample(assemblies):
 width,height=38,30;g=np.zeros((height,width),int);walls=set();objects=[];doors=[(20,14),(7,28)]
 rooms=[{'name':'upper_left_stairs','floor':1,'origin':[2,2],'width':10,'height':12},
        {'name':'lower_right_stairs','floor':1,'origin':[26,15],'width':10,'height':13}]
 for r in rooms:
  x,y=r['origin'];g[y:y+r['height'],x:x+r['width']]=r['floor']
 for x in range(1,37):walls.update([(x,1),(x,28)])
 for y in range(1,29):walls.update([(1,y),(36,y)])
 walls.update((12,y)for y in range(2,28)if y not in [8,9,21,22])
 walls.update((25,y)for y in range(2,28)if y not in [6,7,22,23])
 walls.update((x,14)for x in range(2,36)if x not in [7,8,30,31])
 walls.update((x,21)for x in range(13,23));walls.update((18,y)for y in range(16,21))
 walls.update((4,y)for y in range(18,26));walls.update((x,25)for x in range(5,10))
 for x,y in walls:
  mask=sum(bit for bit,(dx,dy)in zip(BITS,DELTA)if(x+dx,y+dy)in walls);g[y,x]=10+mask
 for x,y in doors:assert g[y,x]==20;g[y,x]=50
 def put(role,f,x,y):
  a=assemblies[f'{role}_floor{f}'];grid=a['grid']
  for j,row in enumerate(grid):
   for i,id in enumerate(row):assert g[y+j,x+i]==f,(role,x+i,y+j,g[y+j,x+i]);g[y+j,x+i]=id
  objects.append({'role':role,'floor':f,'origin':[x,y],'grid':grid})
 put('stairs_up',1,4,4);put('stairs_down',0,29,4)
 put('stairs_up',0,16,24);put('stairs_down',1,29,24)
 barriers={(x,9)for x in range(16,23)}|{(7,y)for y in range(18,24)}|{(x,y)for x in range(29,34)for y in range(18,21)}|{(21,18)}
 for x,y in barriers:
  assert g[y,x]in [0,1],(x,y,g[y,x]);mask=sum(bit for bit,(dx,dy)in zip(BITS,DELTA)if(x+dx,y+dy)in barriers);g[y,x]=60+mask
 sm={'format':'dq1editor-tileset-preview','version':1,'name':'ダンジョン・通路と部屋と結界','width':width,'height':height,'cells':[{'x':x,'y':y,'tile_id':int(g[y,x])}for y in range(height)for x in range(width)]}
 return sm,{'rooms':rooms,'walls':[list(p)for p in sorted(walls)],'barriers':[list(p)for p in sorted(barriers)],'objects':objects,'doors':[list(p)for p in doors],'features':['straight corridors','turns','T junction','dead ends','room openings','two floors','up/down stairs','energy strip/column/field/isolated']}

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
 for m in range(16):
  for side,bit in enumerate(BITS):
   if m&bit:
    for k in range(16):
     if k&BITS[(side+2)%4]:eq(60+m,side,60+k,'barrier_compatible_neighbours')
   else:
    for f in [0,1]:eq(60+m,side,f,'barrier_to_floor')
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
 return {'size':n,'passed':True,'pixel_comparisons':sum(stats.values()),'by_scope':stats,'assemblies_reconstructed':len(assemblies),'internal_picture_edges_verified_by_reconstruction':len(internal),'wall_masks':16,'barrier_masks':16,'door_frame_unchanged':True}

def build(out):
 t32,meta,adjustments,assemblies=produce(out);sm,layout=sample(assemblies);ids=sorted(t32);mapping=[]
 roles={'dungeon_floor':[0],'dungeon_floor_variant':[1],'wall':[25],'wall_edge':list(range(10,25)),'door_closed':[50],'door_open':[51]}
 for role in ['stairs_up','stairs_down']:roles[role]=[id for a in assemblies.values()if a['role']==role for row in a['grid']for id in row]
 roles['barrier']=list(range(60,76))
 write(out/'usage-map.json',{'status':'candidate','user_approved':False,'roles':[{'key':k,'tile_ids':v}for k,v in roles.items()],'support_ids':[]})
 write(out/'room-layout-rules.json',{'version':1,'placement':'independent wall/barrier bitmask-4 networks and manual floor-specific stairs','floors':[0,1],'walls':{'mask_bits':{'N':1,'E':2,'S':4,'W':8},'tile_ids':{str(m):10+m for m in range(16)},'gutter_32px':2,'mode':'cutaway masonry with exposed southern face'},'barriers':{'mask_bits':{'N':1,'E':2,'S':4,'W':8},'tile_ids':{str(m):60+m for m in range(16)},'static':True,'independent_from_walls':True},'doors':{'closed':50,'open':51,'replaces_wall_mask':10,'virtual_wall_member_for_neighbours':True,'direction':'east-west wall only; front faces south','paint_after_autotiling':True},'assemblies':assemblies,'gameplay':'not configured','limitations':['Wall corners retain a 2px floor joint, including fully connected blocks.','Door is a manual state outside the wall autotile group; temporarily restore tile20 before repainting adjacent walls.','Stairs are 2x2 opaque floor-specific assemblies.','Barrier is a static energy-floor field; passability, damage, switching and animation are not configured.']})
 write(out/'source/sample-layout.json',layout)
 report={'passed':True,'generation_calls_completed':2,'reused_sources':5,'tiles_per_size':len(ids),'adjustments':adjustments,'checks':[]}
 for n in [32,16]:
  tiles=t32 if n==32 else{id:quant(im,(16,16))for id,im in t32.items()};folder=out/f'generated-{n}';rows=math.ceil(len(ids)/12);atlas=Image.new('RGBA',(12*n,rows*n));entries=[]
  for pos,id in enumerate(ids):
   info=meta[id];im=tiles[id];ar=np.array(im);assert np.all(ar[:,:,3]==255);assert set(map(tuple,ar[:,:,:3].reshape(-1,3)))<=set(map(tuple,PAL));dst=folder/f'source/{info["name"]}.png';save(im,dst)
   x,y=(pos%12)*n,(pos//12)*n;atlas.paste(im,(x,y));src=C['sources'][info['original']]
   source={'kind':'generated','path':f'source/{info["name"]}.png','derived':n==16,'original_repository_path':str((B/src['path']).resolve().relative_to(R)),'conversion_repository_path':str(B.relative_to(R)/'source/conversion.json'),'prompts_repository_path':str(B.relative_to(R)/'source/prompts.md'),'recipe':info['recipe'],'reused_original':src['reused']}
   if n==16:source['derived_from']={'tileset_id':B.name+'-32','tile_id':id,'size':{'width':32,'height':32}}
   entries.append({'id':id,'name':info['name'],'note':info['note'],'group':info['group'],'tags':['dungeon','candidate','generated'],'source':source,'rect':{'x':x,'y':y,'w':n,'h':n}})
   mapping.append({'size':n,'id':id,'name':info['name'],'source':source['original_repository_path'],'recipe':info['recipe'],'sha256':sha(dst)})
  manifest={'format':'dq1editor-tileset','version':1,'tileset_id':B.name+f'-{n}','name':f'ダンジョンの最低部材 / 生成 / {n}px / candidate','tile_size':{'width':n,'height':n},'atlas':{'image':'atlas.png','width':atlas.width,'height':atlas.height,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[],'autotiles':[{'id':'dungeon-wall','mode':'bitmask-4','members':{str(m):10+m for m in range(16)}},{'id':'dungeon-barrier','mode':'bitmask-4','members':{str(m):60+m for m in range(16)}}],'groups':[]}
  write(folder/'manifest.json',manifest);save(atlas,folder/'atlas.png');write(folder/'sample-map.json',sm)
  write(folder/'production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':B.name+f'-{n}','status':'candidate','user_approved':False,'tile_size':n,'derived':n==16,'tiles':len(ids),'minimum_role_keys':9,'generation_calls_completed':2,'reused_sources':5,'method':C['method'],'animations':0,'autotiles':2,'manual_aipaint_used':False,'limitations':['東西方向の壁用扉。開閉は手動状態。','上下階段は2×2マス、床2種ごとに組み立て。結界は静止画像。','壁16形状の角には床色の細い目地。','通行・接触・遷移は未設定。']})
  report['checks'].append(verify(tiles,n,assemblies,sm,layout,out))
  for state in ['closed','open']:
   canvas=Image.new('RGBA',(sm['width']*n,sm['height']*n))
   for c in sm['cells']:
    id=51 if c['tile_id']==50 and state=='open'else c['tile_id'];canvas.paste(tiles[id],(c['x']*n,c['y']*n))
   save(canvas,out/f'evidence/sample-{n}-{state}.png')
   if n==16:save(canvas.resize((canvas.width*2,canvas.height*2),Image.Resampling.NEAREST),out/f'evidence/sample-16-{state}-preview.png')
  contact=Image.new('RGB',(12*104,rows*104+24),'#eeeadd');draw=ImageDraw.Draw(contact);draw.text((8,5),f'Dungeon {n}px / {len(ids)} tiles / candidate',fill='#202d36')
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
 print(json.dumps({'passed':True,'tiles_per_size':report['tiles_per_size'],'roles':9,'new_sources':2,'reused_sources':5,'pixel_comparisons':sum(x['pixel_comparisons']for x in report['checks'])}))
if __name__=='__main__':main()
