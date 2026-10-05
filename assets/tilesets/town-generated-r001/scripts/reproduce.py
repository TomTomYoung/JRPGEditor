"""Replay town candidate pixels from archived sources. Default is read-only verification."""
from pathlib import Path
import argparse,hashlib,json,math,shutil,tempfile
import numpy as np
from PIL import Image,ImageDraw
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=json.loads((B/'source/conversion.json').read_text());U=R/C['upstream_batch']
PAL=np.array([list(bytes.fromhex(c[1:]))for c in json.loads((B/'palette.json').read_text())['colors']],np.int32)
GRASS=PAL[3].astype(np.uint8)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rgba(a):return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def quant(im,n):
 a=np.array(im.convert('RGB').resize((n,n),Image.Resampling.BOX),np.int32)
 return rgba(PAL[((a[...,None,:]-PAL)**2).sum(-1).argmin(-1)])
def write(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def save(im,p):p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
def edge(a,s):return[a[0],a[:,-1],a[-1],a[:,0]][s]
def changes(before,after):
 a=np.array(before.convert('RGBA'));b=np.array(after.convert('RGBA'))
 return[{'x':int(x),'y':int(y),'before':a[y,x].tolist(),'after':b[y,x].tolist()}for y,x in np.argwhere(np.any(a!=b,axis=2))]
def produce():
 for d in C['dependencies']:assert sha(R/d['path'])==d['sha256'],d['path']
 raw={name:quant(Image.open(B/s['path']),32)for name,s in C['sources'].items()};tiles={};meta={};reused={};adjustments=[];upstream={}
 for n in[32,16]:upstream[n]=json.loads((U/f'generated-{n}/manifest.json').read_text())
 for id in C['reused_ids']:
  old=next(t for t in upstream[32]['tiles']if t['id']==id);p=U/'generated-32'/old['source']['path'];tiles[id]=Image.open(p).convert('RGBA');meta[id]={'name':old['name'],'group':old['group'],'note':old['note'],'reused':True,'upstream_id':id}
  for n in[32,16]:
   t=next(t for t in upstream[n]['tiles']if t['id']==id);reused[id,n]=(U/f'generated-{n}'/t['source']['path'],t)
 def add(id,name,group,a,source,base=None,recipe=None):
  assert id not in tiles;im=rgba(a);tiles[id]=im;meta[id]={'name':name,'group':group,'note':name,'reused':False,'original':source,'recipe':recipe or name}
  if base is not None:adjustments.append({'id':id,'source':source,'recipe':recipe or name,'changed_pixels_from_quantized_reference':len(changes(base,im)),'pixels':changes(base,im)})
 # Generated paving texture is cut with the archived road material regions.
 stone=np.array(raw['stone-paving'].convert('RGB'));stone_profile=np.tile(GRASS,(32,1));stone_profile[11:21]=PAL[12];stone_profile[[10,21]]=PAL[10]
 dirt_profile=np.array(tiles[25].convert('RGB'))[0]
 road_masks={}
 for m in range(16):
  src=tiles[20+m];a=np.array(src.convert('RGB'));mask=np.any(np.all(a[...,None,:]==PAL[C['road_material_palette_indices']],axis=-1),axis=-1);road_masks[m]=mask.copy();a[mask]=stone[mask]
  for s in range(4):
   q=np.rot90(a,s).copy();q[:2]=stone_profile if m&(1<<s)else GRASS;a=np.rot90(q,-s).copy()
  add(200+m,f'stone_road_{m:02d}','stone-road',a,'stone-paving',src,'generated paving within archived dirt-road mask; 2px canonical stone ports')
 a=np.array(tiles[25].convert('RGB'));a[16:]=np.array(tiles[205].convert('RGB'))[16:]
 for turn in range(4):add(216+turn,['dirt_n_stone_s','dirt_e_stone_w','dirt_s_stone_n','dirt_w_stone_e'][turn],'road-transition',np.rot90(a,-turn),'stone-paving',tiles[25],'half dirt/half stone straight path; clockwise rotation '+str(90*turn))
 # Nine-slice facades: side posts, upper eave and lower foundation are explicit.
 wall=np.array(raw['house-wall'].convert('RGB'));h=np.tile(PAL[9],(32,1));h[13:19]=PAL[7];h[:2]=h[-2:]=PAL[9]
 v=np.tile(PAL[9],(32,1));v[5:9]=PAL[7];v[22:26]=PAL[7]
 wall[:2]=wall[-2:]=h;wall[:,:2]=v[:,None,:];wall[:,-2:]=v[:,None,:]
 wall[:2,:2]=wall[:2,-2:]=wall[-2:,:2]=wall[-2:,-2:]=PAL[9]
 roof=np.array(raw['house-roof'].convert('RGB'));roof[:2]=roof[-2:]=PAL[7];roof[:,:2]=roof[:,-2:]=PAL[7]
 nine=['nw','n','ne','w','center','e','sw','s','se']
 for row in range(3):
  for col in range(3):
   k=3*row+col;a=wall.copy()
   if row==0:a[:2]=PAL[6]
   if row==2:a[28:30]=PAL[10];a[-2:]=GRASS
   if col==0:a[:,2:5]=PAL[7];a[:,:2]=GRASS
   if col==2:a[:,-5:-2]=PAL[7];a[:,-2:]=GRASS
   if row==0:a[:2]=PAL[6]
   if row==2:a[28:30]=PAL[10];a[-2:]=GRASS
   if col==0:a[:,:2]=GRASS
   if col==2:a[:,-2:]=GRASS
   # Side profiles must agree with neighboring center tiles in the same row.
   add(300+k,'house_wall_'+nine[k],'house-wall',a,'house-wall',raw['house-wall'],'nine-slice facade '+nine[k]+'; canonical 2px seams, side posts, eave and foundation')
   a=roof.copy()
   if row==0:a[2:4]=PAL[6];a[:2]=GRASS
   if row==2:a[28:]=PAL[6]
   if col==0:a[:,2:4]=PAL[6];a[:,:2]=GRASS
   if col==2:a[:,-4:-2]=PAL[6];a[:,-2:]=GRASS
   if row==0:a[:2]=GRASS
   if row==2:a[28:]=PAL[6]
   if col==0:a[:,:2]=GRASS
   if col==2:a[:,-2:]=GRASS
   add(320+k,'house_roof_'+nine[k],'house-roof',a,'house-roof',raw['house-roof'],'nine-slice roof '+nine[k]+'; grass outside upper/sides, lower eave joins facade')
 for k,template_id in enumerate([301,304,307]):
  a=np.array(tiles[template_id].convert('RGB'));x0,y0,x1,y1=C['window_edit_box_32'];a[y0:y1,x0:x1]=np.array(raw['house-window'].convert('RGB'))[y0:y1,x0:x1]
  add(309+k,['house_window_top','house_window_middle','house_window_bottom'][k],'house-wall',a,'house-window',tiles[template_id],'window inside facade; original seam profile fixed')
 # The door frame and the pixels outside the recorded aperture remain fixed.
 closed=np.array(raw['door-closed'].convert('RGB'));template=np.array(tiles[307].convert('RGB'));closed[:2]=template[:2];closed[-2:]=template[-2:];closed[:,:2]=template[:,:2];closed[:,-2:]=template[:,-2:]
 add(340,'house_door_closed','door',closed,'door-closed',raw['door-closed'],'wall-bottom center seam profile; closed state')
 opened=closed.copy();x0,y0,x1,y1=C['door_edit_box_32'];opened[y0:y1,x0:x1]=np.array(raw['door-open'].convert('RGB'))[y0:y1,x0:x1]
 add(341,'house_door_open','door',opened,'door-open',tiles[340],'generated open aperture only; all other closed-state pixels fixed')
 # Extract the two rails and central post; rotate only rail arms, keep post upright.
 f=np.array(raw['fence-horizontal'].convert('RGB'));wood=np.any(np.all(f[...,None,:]==PAL[[0,6,7,8,9,15]],axis=-1),axis=-1)
 post=np.zeros((32,32),bool);post[5:27,13:19]=wood[5:27,13:19]
 east=np.zeros((32,32),bool);east[8:25,16:]=wood[8:25,16:]
 # Fill the two rail cores through source gaps so every port meets the post.
 rail=np.zeros((32,32),bool);rail[10:14,16:]=True;rail[18:22,16:]=True
 rail_data=f.copy();rail_data[rail&~wood]=PAL[7];east|=rail
 prof=np.tile(GRASS,(32,1));prof[10:14]=PAL[7];prof[18:22]=PAL[7]
 for m in range(16):
  a=np.tile(GRASS,(32,32,1))
  for s in range(4):
   if m&(1<<s):
    turn=s-1;mask=np.rot90(east,-turn);data=np.rot90(rail_data,-turn);a[mask]=data[mask]
  a[post]=f[post]
  for s in range(4):
   q=np.rot90(a,s).copy();q[:2]=prof if m&(1<<s)else GRASS;a=np.rot90(q,-s).copy()
  add(360+m,f'fence_{m:02d}','fence',a,'fence-horizontal',raw['fence-horizontal'],'central upright post plus rotated generated rail arms; continuous rail cores and canonical 2px ports')
 sign=None;symbol_masks={}
 for id,name in[(380,'flower'),(381,'well'),(382,'sign'),(383,'shop-sign'),(384,'inn-sign'),(385,'healer-sign')]:
  if id<383:a=np.array(raw[name].convert('RGB'));a[:2]=a[-2:]=GRASS;a[:,:2]=a[:,-2:]=GRASS
  else:a=sign.copy()
  if id==382:sign=a.copy()
  if id>=382:
   original=Image.open(B/C['sources'][name]['path']).convert('RGB');w,h=original.size;crop=original.crop(tuple(round(v*(w if i%2==0 else h))for i,v in enumerate(C['symbol_processing']['raw_board_box_fraction'])))
   mask=np.all(np.array(crop)>np.array(C['symbol_processing']['bright_rgb_min_exclusive']),axis=-1);mask_im=Image.fromarray((mask*255).astype(np.uint8));box=mask_im.getbbox();assert box
   glyph=mask_im.crop(box);scale=min(8/glyph.width,5/glyph.height);gw=max(1,round(glyph.width*scale));gh=max(1,round(glyph.height*scale));small=np.array(glyph.resize((gw,gh),Image.Resampling.BOX))>=255*.45
   grid=np.zeros((5,8),bool);yy=(5-gh)//2;xx=(8-gw)//2;grid[yy:yy+gh,xx:xx+gw]=small;symbol_masks[name]={'source_crop_pixels':list(box),'source_board_size':list(crop.size),'grid':grid.astype(int).tolist()}
   big=np.repeat(np.repeat(grid,2,axis=0),2,axis=1);a[8:18,8:24]=PAL[6];a[8:18,8:24][big]=PAL[15]
  add(id,name.replace('-','_'),'town-object',a,name,raw[name]if id<383 else tiles[382],'outer2 grass'if id<382 else'generated symbol mask separately sampled at 8x5 maximum and expanded2 into32px master; board frame/post fixed')
 tree_before=quant(Image.open(B/C['tree_source']['path']).crop(C['tree_source']['crop_xyxy']),64);tree=np.array(tree_before.convert('RGB'));tree[:2]=tree[-2:]=GRASS;tree[:,:2]=tree[:,-2:]=GRASS
 tree[:,30:34]=tree[:,31:32];tree[30:34]=tree[31:32];tree_after=rgba(tree)
 for k in range(4):
  x=(k%2)*32;y=(k//2)*32
  add(390+k,'town_tree_'+['nw','ne','sw','se'][k],'tree',tree[y:y+32,x:x+32],'reference-tree',tree_before.crop((x,y,x+32,y+32)),'comparison raw tree crop -> BOX64/palette -> outer and internal2px seams -> four32px cells')
 assert len(tiles)==158
 return tiles,meta,reused,raw,adjustments,road_masks,{'symbol_masks':symbol_masks,'tree_before':tree_before,'tree_after':tree_after}

def building(grid,x,y,w,rh,wh,opened=False):
 assert w>=3 and rh>=2 and wh>=2
 for row in range(rh+wh):
  roof=row<rh;local=row if roof else row-rh;h=rh if roof else wh;sy=0 if local==0 else 2 if local==h-1 else 1
  for col in range(w):
   sx=0 if col==0 else 2 if col==w-1 else 1;id=(320 if roof else 300)+3*sy+sx
   if not roof and sx==1 and col%2==1:id=309+sy
   grid[y+row,x+col]=id
 grid[y+rh+wh-1,x+w//2]=341 if opened else 340
 return {'origin':[x,y],'width':w,'roof_rows':rh,'wall_rows':wh,'door':[x+w//2,y+rh+wh-1],'door_open':opened}
def layout():
 w,h=48,40;g=np.array([[1 if(x+y*3)%11==0 else 0 for x in range(w)]for y in range(h)],int)
 houses=[building(g,*args)for args in[(4,3,4,2,2,False),(15,3,6,3,2,True),(30,3,5,3,2,False),(4,16,5,3,3,True),(18,16,7,2,2,False)]]
 pond=(31,26,44,34);x0,y0,x1,y1=pond
 for y in range(y0,y1+1):
  for x in range(x0,x1+1):g[y,x]=100+sum(bit for dx,dy,bit in[(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)]if x0<=x+dx<=x1 and y0<=y+dy<=y1)
 for x in range(x0,x1+1):g[30,x]=43 if x==x0 else 41 if x==x1 else 13
 dirt=set();stone=set()
 def line(target,x1,y1,x2,y2):assert x1==x2 or y1==y2;target.update((x,y)for y in range(min(y1,y2),max(y1,y2)+1)for x in range(min(x1,x2),max(x1,x2)+1))
 for a in[(2,11,44,11),(6,7,6,11),(18,8,18,11),(32,8,32,11),(11,11,11,24),(6,22,6,24),(6,24,16,24),(28,24,30,24),(30,24,30,30),(45,30,46,30)]:line(dirt,*a)
 for a in[(18,24,26,24),(21,20,21,24),(21,24,21,34),(16,34,27,34),(16,30,16,34)]:line(stone,*a)
 connectors={(17,24):219,(27,24):217};ports={(31,30),(44,30)}|set(connectors)
 for cells,start in[(dirt,20),(stone,200)]:
  for x,y in cells:
   assert g[y,x]in[0,1],('road overlaps fixture',x,y,g[y,x]);m=sum(bit for dx,dy,bit in[(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)]if(x+dx,y+dy)in cells|ports);g[y,x]=start+m
 for (x,y),id in connectors.items():g[y,x]=id
 fences={(x,y)for x in range(35,45)for y in[15,22]}|{(x,y)for x in[35,44]for y in range(15,23)};fences.remove((40,22))
 for x,y in fences:g[y,x]=360+sum(bit for dx,dy,bit in[(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)]if(x+dx,y+dy)in fences)
 objects=[(8,8,383),(20,9,384),(34,9,385),(12,28,381),(13,29,382),(12,16,4),(27,17,4),(2,3,4),(42,4,4),(40,8,4),(3,29,4),(6,33,4),(8,29,380),(10,32,380),(2,19,380),(10,19,380),(26,19,380),*( (x,y,380)for x in[37,39,41,42]for y in[17,19,20])]
 for x,y,id in objects:
  assert g[y,x]in[0,1],('object overlap',x,y)
  if id==4:
   for k in range(4):xx=x+k%2;yy=y+k//2;assert g[yy,xx]in[0,1];g[yy,xx]=390+k
  else:g[y,x]=id
 sample={'format':'dq1editor-tileset-preview','version':1,'width':w,'height':h,'cells':[{'x':x,'y':y,'tile_id':int(g[y,x])}for y in range(h)for x in range(w)],'note':'Town visual candidate. Five modular buildings, both door states, four service/guide signs, well, garden fence, dirt/stone paths and straight-bank bridge. No gameplay fields or service/entrance behavior.'}
 rules={'buildings':houses,'pond_rectangle':list(pond),'bridge_row':30,'road_transitions':[{'position':list(p),'tile_id':id}for p,id in connectors.items()],'fence_cells':[list(x)for x in sorted(fences)],'door_frontage':'Path ends approach through grass; door-state images do not set walkability.'}
 return sample,rules

def render(tiles,sample,water=0,door=None):
 n=next(iter(tiles.values())).width;im=Image.new('RGBA',(sample['width']*n,sample['height']*n))
 for c in sample['cells']:
  id=c['tile_id'];id=id+water*16 if 100<=id<=115 else (340+int(door))if id in[340,341]and door is not None else id;im.paste(tiles[id],(c['x']*n,c['y']*n))
 return im

def validate(tiles,n,sample):
 arr={id:np.array(im)for id,im in tiles.items()};stats={};topology=[]
 def eq(a,s,b,scope):assert np.array_equal(edge(arr[a],s),edge(arr[b],(s+2)%4)),(n,scope,a,s,b);stats[scope]=stats.get(scope,0)+n
 for id in[0,1,4,380,381,382,383,384,385]:
  for s in range(4):eq(id,s,0,'ground_objects_to_grass')
 for start in[20,200,360]:
  for m in range(16):
   a=arr[start+m];foreground=np.any(a[:,:,:3]!=GRASS,axis=-1)
   # Actual edge exits and a central connected component for road/fence material.
   expected=sum(bit for s,bit in enumerate([1,2,4,8])if np.any(edge(foreground,s)));assert expected==m,(n,'exit mask',start,m,expected)
   seed=(n//2,n//2);assert foreground[seed];seen={seed};queue=[seed]
   while queue:
    y,x=queue.pop()
    for dy,dx in[(-1,0),(0,1),(1,0),(0,-1)]:
     p=(y+dy,x+dx)
     if 0<=p[0]<n and 0<=p[1]<n and foreground[p]and p not in seen:seen.add(p);queue.append(p)
   connected=np.zeros((n,n),bool)
   for p in seen:connected[p]=True
   exits=sum(bit for s,bit in enumerate([1,2,4,8])if np.any(edge(connected,s)));assert exits==m,(n,'disconnected exit',start,m,exits)
   topology.append({'size':n,'tile_id':start+m,'expected':m,'actual':expected,'center_connected_exits':exits})
   for s in range(4):
    if not m&(1<<s):eq(start+m,s,0,'closed_network_edges_to_grass')
   for k in range(16):
    for s in[1,2]:
     if bool(m&(1<<s))==bool(k&(1<<((s+2)%4))):eq(start+m,s,start+k,'compatible_network_edges')
 for turn in range(4):
  id=216+turn;dirt_side=turn;stone_side=(turn+2)%4
  for s in range(4):
   if s not in[dirt_side,stone_side]:eq(id,s,0,'road_transition_closed')
  for m in range(16):
   if m&(1<<((dirt_side+2)%4)):eq(id,dirt_side,20+m,'transition_to_dirt')
   if m&(1<<((stone_side+2)%4)):eq(id,stone_side,200+m,'transition_to_stone')
 for start in[300,320]:
  for row in range(3):
   for a in[0,1]:
    for b in[1,2]:eq(start+row*3+a,1,start+row*3+b,'building_horizontal')
  for col in range(3):
   for a in[0,1]:
    for b in[1,2]:eq(start+a*3+col,2,start+b*3+col,'building_vertical')
  for row in range(3):eq(start+row*3,3,0,'building_outer_grass');eq(start+row*3+2,1,0,'building_outer_grass')
 for col in range(3):eq(320+col,0,0,'roof_upper_grass');eq(326+col,2,300+col,'roof_eave_to_wall');eq(306+col,2,0,'foundation_to_grass')
 for id,base in[(309,301),(310,304),(311,307)]:
  for s in range(4):assert np.array_equal(edge(arr[id],s),edge(arr[base],s));stats['window_fixed_seams']=stats.get('window_fixed_seams',0)+n
 for a,s,b in[(390,1,391),(392,1,393),(390,2,392),(391,2,393)]:eq(a,s,b,'tree_internal_seams')
 for id,sides in[(390,[0,3]),(391,[0,1]),(392,[2,3]),(393,[1,2])]:
  for s in sides:eq(id,s,0,'tree_outer_grass')
 for door in[340,341]:
  for wall in[306,307]:eq(wall,1,door,'door_wall_sides')
  for wall in[307,308]:eq(door,1,wall,'door_wall_sides')
  for above in[301,304]:eq(above,2,door,'door_wall_above')
  eq(door,2,0,'door_front_grass')
 x0,y0,x1,y1=C['door_edit_box_32'];mask=np.zeros((n,n),bool);mask[y0*n//32:math.ceil(y1*n/32),x0*n//32:math.ceil(x1*n/32)]=True
 assert np.array_equal(arr[340][~mask],arr[341][~mask]);assert np.count_nonzero(np.any(arr[340]!=arr[341],axis=-1))>=12
 for id in[383,384,385]:
  x0,y0,x1,y1=C['sign_edit_box_32'];mask=np.zeros((n,n),bool);mask[y0*n//32:math.ceil(y1*n/32),x0*n//32:math.ceil(x1*n/32)]=True;assert np.array_equal(arr[382][~mask],arr[id][~mask]),(n,'sign fixed',id)
 assert len({digest(tiles[id])for id in[382,383,384,385]})==4
 # The entire layout has no excluded adjacencies, for every water phase and both global door states.
 g=np.array([c['tile_id']for c in sample['cells']]).reshape(sample['height'],sample['width'])
 for wf in range(4):
  for door in[0,1]:
   def at(y,x):
    id=int(g[y,x]);return id+16*wf if 100<=id<=115 else 340+door if id in[340,341]else id
   for y in range(g.shape[0]):
    for x in range(g.shape[1]):
     if x+1<g.shape[1]:eq(at(y,x),1,at(y,x+1),'sample_all_water_and_door_states')
     if y+1<g.shape[0]:eq(at(y,x),2,at(y+1,x),'sample_all_water_and_door_states')
 return{'size':n,'pixel_comparisons_by_scope':stats,'total_pixel_comparisons':sum(stats.values()),'guaranteed_scope_mismatches':0,'sample_excluded_adjacencies':0,'topology':topology,'doors_differ_inside_aperture_only':True,'four_signs_distinct':True,'sign_frame_and_post_fixed':True}

def usage():
 roles=[('grass',[0,1]),('dirt_road',list(range(20,36))),('stone_road',list(range(200,216))),('water',list(range(100,164))),('bridge',[13,14,*range(40,44)]),('house_wall',list(range(300,312))),('house_roof',[324]),('house_roof_edge',[320,321,322,323,325,326,327,328]),('house_door_closed',[340]),('house_door_open',[341]),('fence',list(range(360,376))),('tree',[390,391,392,393]),('flower',[380]),('well',[381]),('sign',[382]),('shop_sign',[383]),('inn_sign',[384]),('healer_sign',[385])]
 return{'version':1,'status':'candidate','user_approved':False,'roles':[{'key':k,'tile_ids':ids}for k,ids in roles],'supplemental':{'dirt_stone_transitions':[216,217,218,219],'small_tree_comparison':[4]},'gameplay':'not configured; no automatic collision, service or map transition','scale':'One door = one tile; primary tree = 2x2 tiles. Buildings use modular roof and facade rows. Prior one-cell town/house entrance icons are not construction parts.'}
def building_rules():
 return{'version':1,'placement':'manual nine-slice and 2x2 assemblies; not editor bitmask-4','minimum':{'width':3,'roof_rows':2,'wall_rows':2},'roof_grid':[[320,321,322],[323,324,325],[326,327,328]],'wall_grid':[[300,301,302],[303,304,305],[306,307,308]],'window_replacements':{'301':309,'304':310,'307':311},'door_states':{'closed':340,'open':341,'replaces':307},'tree_grid':[[390,391],[392,393]],'extension':'Use first/last columns and rows at boundaries; repeat center columns/rows to grow width and depth. Roof bottom joins facade top. Door occupies interior column of bottom facade row.','limitations':['Rectangular buildings with a south-facing facade only.','No corner, diagonal or interior wall brush; no entrance event.','Closed/open are explicit visual states, not a looping animation.']}
def paletted(im):
 a=np.array(im.convert('RGB'),np.int32);keys=(PAL[:,0]<<16)+(PAL[:,1]<<8)+PAL[:,2];order=np.argsort(keys);values=(a[:,:,0]<<16)+(a[:,:,1]<<8)+a[:,:,2];index=order[np.searchsorted(keys[order],values)].astype(np.uint8);p=Image.fromarray(index);p.putpalette(PAL.astype(np.uint8).flatten().tolist()+[0]*(768-PAL.size));return p

def build(out):
 tiles32,meta,reused,raw,adjustments,road_masks,extras=produce();tiles={32:tiles32,16:{id:quant(im,16)for id,im in tiles32.items()}};sample,layout_rules=layout();ids=sorted(tiles32)
 up32=json.loads((U/'generated-32/manifest.json').read_text());animations=[a for a in up32['animations']if all(100<=id<=163 for id in a['frames'])];assert len(animations)==16
 autotiles=[{'id':'town-'+name,'mode':'bitmask-4','members':{str(m):start+m for m in range(16)}}for name,start in[('water',100),('dirt-road',20),('stone-road',200),('fence',360)]]
 write(out/'usage-map.json',usage());write(out/'building-layout-rules.json',building_rules());write(out/'source/sample-layout.json',layout_rules);write(out/'source/symbol-masks.json',extras['symbol_masks'])
 for name,data in extras['symbol_masks'].items():save(Image.fromarray((np.array(data['grid'])*255).astype(np.uint8)),out/f'source/masks/{name}-symbol-grid.png')
 for m,mask in road_masks.items():save(Image.fromarray((mask*255).astype(np.uint8)),out/f'source/masks/road-{m:02d}.png')
 save(extras['tree_before'],out/'evidence/tree-master-before-64.png');save(extras['tree_after'],out/'evidence/tree-master-64.png')
 for name,im in raw.items():save(im,out/f'evidence/raw-quantized-{name}-32.png')
 report={'passed':True,'tiles_per_size':158,'representatives_per_size':110,'new_generated_calls':14,'selected_new_originals':13,'retained_initials':1,'new_or_reprocessed_slots_per_size':69,'byte_reused_pngs':178,'connections':[],'images':[],'adjustments':adjustments,'animations':[]};mapping=[]
 for n in[32,16]:
  c=B.name+f'-{n}';folder=out/f'generated-{n}';atlas=Image.new('RGBA',(16*n,10*n));entries=[]
  for pos,id in enumerate(ids):
   info=meta[id];im=tiles[n][id];a=np.array(im);assert im.size==(n,n)and np.all(a[:,:,3]==255);assert set(map(tuple,a[:,:,:3].reshape(-1,3)))<=set(map(tuple,PAL))
   name='tree_small_reference'if id==4 else info['name'];dst=folder/f'source/{name}.png';dst.parent.mkdir(parents=True,exist_ok=True)
   src={'kind':'generated','path':f'source/{name}.png','derived':n==16,'conversion_repository_path':str((B/'source/conversion.json').relative_to(R)),'mapping_repository_path':str((B/'id-mapping.json').relative_to(R)),'usage_repository_path':str((B/'usage-map.json').relative_to(R))}
   record={'size':n,'target_collection':c,'target_id':id,'name':name,'byte_reused':info['reused']}
   if info['reused']:
    original,t=reused[id,n];assert Image.open(original).convert('RGBA').tobytes()==im.tobytes();shutil.copy2(original,dst)
    src.update({'upstream_manifest_repository_path':str((U/f'generated-{n}/manifest.json').relative_to(R)),'upstream_png_repository_path':str(original.relative_to(R)),'upstream_collection':U.name+f'-{n}','upstream_id':id,'new_image_generation':False})
    record.update({'upstream_collection':U.name+f'-{n}','upstream_id':id,'upstream_png_repository_path':str(original.relative_to(R)),'upstream_source_metadata':t['source']})
   else:
    save(im,dst);original=B/(C['tree_source']['path']if info['original']=='reference-tree'else C['sources'][info['original']]['path']);src.update({'original_repository_path':str(original.relative_to(R)),'prompts_repository_path':str((B/'source/prompts.md').relative_to(R)),'recipe':info['recipe'],'new_image_generation':info['original']!='reference-tree'})
    if info['original']=='reference-tree':src.update({'upstream_original_repository_path':C['tree_source']['upstream_repository_path'],'extraction_repository_path':str((B/'source/reference/comparison-extraction.json').relative_to(R))})
    record.update({'original_repository_path':str(original.relative_to(R)),'recipe':info['recipe']})
   if n==16:src['derived_from']={'tileset_id':B.name+'-32','tile_id':id,'size':{'width':32,'height':32}}
   record.update({'sha256':sha(dst),'rgba_sha256':digest(im)});mapping.append(record);report['images'].append({'size':n,'id':id,'sha256':sha(dst),'rgba_sha256':digest(im)})
   atlas.paste(im,((pos%16)*n,(pos//16)*n));entries.append({'id':id,'name':name,'note':'比較保持の1マス木。町の主木はID390〜393。'if id==4 else info['note'],'group':'comparison'if id==4 else info['group'],'tags':['candidate','town','generated'],'source':src,'rect':{'x':(pos%16)*n,'y':(pos//16)*n,'w':n,'h':n}})
  manifest={'format':'dq1editor-tileset','version':1,'tileset_id':c,'name':f'町の最低部材 / 生成 / {n}px / candidate','tile_size':{'width':n,'height':n},'atlas':{'image':'atlas.png','width':16*n,'height':10*n,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':animations,'autotiles':autotiles,'groups':[]};write(folder/'manifest.json',manifest);save(atlas,folder/'atlas.png')
  write(folder/'production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':c,'status':'candidate','user_approved':False,'tile_size':n,'derived':n==16,'tiles':158,'representatives':110,'animations':16,'autotiles':4,'minimum_role_keys':18,'new_or_reprocessed_slots':69,'reused_slots':89,'generation_calls':14,'selected_new_originals':13,'retained_initials':1,'method':C['method'],'master_collection_id':B.name+'-32','manual_aipaint_used':False,'dither':False,'limitations':['矩形建物の南向き正面を手動で組みます。壁・屋根の自動ブラシは含みません。','開閉扉は画像の2状態です。通行・イベント・入場・店・宿・治療の処理は設定していません。','水際は既存4近傍方式。異なる角文脈の全辺接続は保証しません。','橋は静止画像。直線岸の隣接水4位相と接続します。角の岸・1マス両岸橋・橋下水アニメーションは別工程です。','部材と配置の確認用candidate。町の完成マップ・城内・室内tileset・正式採用は別工程です。']})
  write(folder/'sample-map.json',sample);save(render(tiles[n],sample),folder/'sample-map.png');report['connections'].append(validate(tiles[n],n,sample))
  for a in animations:
   ims=[tiles[n][id]for id in a['frames']];assert len({digest(im)for im in ims})==4
   for im in ims[1:]:
    for s in range(4):assert np.array_equal(edge(np.array(ims[0]),s),edge(np.array(im),s))
   report['animations'].append({'size':n,'id':a['id'],'frames':4,'duration_ms':sum(a['durations_ms']),'fixed_edges':True})
  frames=[]
  for f in range(4):im=render(tiles[n],sample,f);save(im,out/f'evidence/sample-{n}-f{f}.png');frames.append(paletted(im))
  save(render(tiles[n],sample,door=False),out/f'evidence/sample-{n}-doors-closed.png');save(render(tiles[n],sample,door=True),out/f'evidence/sample-{n}-doors-open.png')
  gif=out/f'evidence/sample-map-{n}-loop.gif';frames[0].save(gif,save_all=True,append_images=frames[1:],duration=180,loop=0,optimize=False,disposal=1)
  with Image.open(gif)as check:
   assert check.n_frames==4 and check.info['loop']==0
   for f,expected in enumerate(frames):check.seek(f);assert check.info['duration']==180 and np.array_equal(check.convert('RGB'),expected.convert('RGB'))
  extra={id for a in animations for id in a['frames'][1:]};reps=[id for id in ids if id not in extra];assert len(reps)==110
  board=Image.new('RGB',(1280,math.ceil(len(reps)/10)*124+32),'#EEEADD');d=ImageDraw.Draw(board);d.text((10,8),f'Town {n}px / 110 representatives / candidate',fill='black')
  for k,id in enumerate(reps):x=k%10*128+8;y=k//10*124+32;board.paste(tiles[n][id].resize((96,96),Image.Resampling.NEAREST).convert('RGB'),(x,y));d.text((x,y+98),f'{id} {meta[id]["name"][:16]}',fill='black')
  save(board,out/f'evidence/representatives-{n}.png')
 write(out/'id-mapping.json',{'version':1,'scope':'new collections only; no existing map or stable ID changed','tiles':mapping});write(out/'evidence/pixel-validation.json',report)
 # Equal display sizes for32px and16px let reviewers see lost details directly.
 objects=[340,341,380,381,382,383,384,385];board=Image.new('RGB',(1120,324),'#EEEADD');d=ImageDraw.Draw(board)
 for row,n in enumerate([32,16]):
  for k,id in enumerate(objects):x=k*140+10;y=row*160+10;board.paste(tiles[n][id].resize((128,128),Image.Resampling.NEAREST).convert('RGB'),(x,y));d.text((x,y+130),f'{n}px ID{id}',fill='black')
 save(board,out/'evidence/doors-and-services.png')
 board=Image.new('RGB',(640,480),'#EEEADD');d=ImageDraw.Draw(board)
 for row,n in enumerate([32,16]):
  g=np.zeros((6,19),int);x=1
  for w,rh,wh,opened in[(3,2,2,False),(5,3,2,True),(7,2,3,False)]:building(g,x,0,w,rh,wh,opened);x+=w+1
  s={'width':19,'height':6,'cells':[{'x':x,'y':y,'tile_id':int(g[y,x])}for y in range(6)for x in range(19)]};im=render(tiles[n],s).resize((608,192),Image.Resampling.NEAREST);d.text((12,row*240+8),f'{n}px / widths3,5,7 / roof and wall rows2 or3 / door states',fill='black');board.paste(im.convert('RGB'),(12,row*240+28))
 save(board,out/'evidence/building-assembly.png')
 return report

def main():
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path);args=p.parse_args()
 if args.output:
  out=args.output.resolve();assert not out.exists()and out!=B and B not in out.parents,'Output must be new and outside batch';out.mkdir(parents=True);r=build(out)
 else:
  with tempfile.TemporaryDirectory()as temp:
   out=Path(temp);r=build(out)
   for p in out.rglob('*'):
    if not p.is_file():continue
    target=B/p.relative_to(out);assert target.exists(),target
    if p.suffix=='.png':assert np.array_equal(Image.open(p).convert('RGBA'),Image.open(target).convert('RGBA')),target
    elif p.suffix=='.gif':assert p.read_bytes()==target.read_bytes(),target
    else:assert json.loads(p.read_text())==json.loads(target.read_text()),target
 print(json.dumps({'passed':True,'tiles_per_size':158,'representatives':110,'animations':16,'autotiles':4,'reused_pngs':178,'pixel_connections':sum(c['total_pixel_comparisons']for c in r['connections'])}))
if __name__=='__main__':main()
