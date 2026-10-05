"""Integrate archived candidate PNGs. Default read-only; --output writes new external directory."""
from pathlib import Path
import argparse,hashlib,json,math,shutil,tempfile
import numpy as np
from PIL import Image,ImageDraw,ImageFont
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=json.loads((B/'source/integration.json').read_text());SPECS=C['tiles'];COL=C['collections']
P=json.loads((B/'palette.json').read_text());PAL=np.array([list(bytes.fromhex(c[1:]))for c in P['colors']],np.int32)
GRASS=np.array([*PAL[3],255],np.uint8)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rgba_sha(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def write(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def save(im,p):p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
def quant(im,n):
 a=np.array(im.convert('RGB').resize((n,n),Image.Resampling.BOX),np.int32);return Image.fromarray(PAL[((a[...,None,:]-PAL)**2).sum(-1).argmin(-1)].astype(np.uint8)).convert('RGBA')
def edge(a,s):return [a[0],a[:,-1],a[-1],a[:,0]][s]
def changes(a,b):
 a=np.array(a.convert('RGBA'));b=np.array(b.convert('RGBA'));return [{'x':int(x),'y':int(y),'before':a[y,x].tolist(),'after':b[y,x].tolist()}for y,x in np.argwhere(np.any(a!=b,axis=2))]
def upstream(key,n):
 folder=R/'assets/tilesets'/COL[key]/f'generated-{n}';p=folder/'manifest.json';m=json.loads(p.read_text());return folder,p,m
def water(m,f=0):return 100+f*16+m
def swamp(m,f=0):return 0 if m==0 else 300+f*15+m-1
def animations():
 return [{'id':f'water-{m:02d}','frames':[water(m,f)for f in range(4)],'durations_ms':[180]*4,'loop':True}for m in range(16)]+[{'id':f'grass-swamp-{m:02d}','frames':[swamp(m,f)for f in range(3)],'durations_ms':[300]*3,'loop':True}for m in range(1,16)]
def corner_rules():
 return {'format':'dq1editor-integrated-corner-rules','version':1,'corner_bits':{'northwest':1,'northeast':2,'southeast':4,'southwest':8},'editor_autotile_supported':False,'placement':'manual; not N/E/S/W bitmask-4','families':[{'material_1':k,'material_0':'grass','mask_to_tile_id':{str(m):(0 if m==0 else full if m==15 else start+m)for m in range(16)},'grass_alternate_tile_id':1,'diagonal_policy':'separate material1 lobes, connected central grass'}for k,start,full in [('dirt',200,6),('desert',220,7)]]+[{'material_1':'swamp','material_0':'grass','mask_to_tile_id':{str(m):swamp(m)for m in range(16)},'grass_alternate_tile_id':1,'phase_ids':{str(m):[swamp(m,f)for f in range(3)]for m in range(1,16)},'diagonal_policy':'separate swamp lobes, connected central grass'}]}
def layout():
 w,h=48,36;grid=np.array([[1 if(x+2*y)%7==0 else 0 for x in range(w)]for y in range(h)],int)
 ponds=[(3,3,16,13),(26,3,44,13)]
 for x0,y0,x1,y1 in ponds:
  for y in range(y0,y1+1):
   for x in range(x0,x1+1):grid[y,x]=water(sum(bit for dx,dy,bit in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)]if x0<=x+dx<=x1 and y0<=y+dy<=y1))
 # Two independent straight-bank bridges, minimum nine middle tiles here.
 for y in range(3,14):grid[y,9]=40 if y==3 else 42 if y==13 else 14
 for x in range(26,45):grid[8,x]=43 if x==26 else 41 if x==44 else 13
 roads={(9,y)for y in [1,2,*range(14,19)]}|{(x,18)for x in range(9,21)}|{(20,y)for y in range(8,20)}|{(x,8)for x in range(20,26)}|{(45,8),(46,8)}
 ports={(9,3),(9,13),(26,8),(44,8)}
 for x,y in roads:grid[y,x]=20+sum(bit for dx,dy,bit in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)]if(x+dx,y+dy)in roads|ports)
 fixtures=[]
 for ox,key,start,full in [(2,'dirt',200,6),(18,'desert',220,7),(34,'swamp',299,314)]:
  oy=24;cw,ch=12,10;v=np.zeros((ch+1,cw+1),int)
  for y in range(2,ch-1):
   for x in range(2,cw-1):
    if ((x-6)/4.2)**2+((y-5)/3.2)**2<1:v[y,x]=1
  v[2,2]=1;v[3,3]=1;v[4,7]=0
  ids={str(m):(0 if m==0 else full if m==15 else start+m)for m in range(16)}
  for y in range(ch):
   for x in range(cw):
    m=int(v[y,x]+2*v[y,x+1]+4*v[y+1,x+1]+8*v[y+1,x]);grid[oy+y,ox+x]=ids[str(m)] if m else (1 if(x+y)%3==0 else 0)
  fixtures.append({'material':key,'origin':[ox,oy],'size':[cw,ch],'vertices':v.tolist(),'mask_to_tile_id':ids})
 for x,y,id in [(20,21,8),(8,21,9),(42,21,10),(12,21,12),(2,18,2),(3,19,2),(4,18,2),(5,20,4),(1,21,4),(37,17,3),(38,18,3),(39,19,3),(40,20,3),(44,18,5),(34,19,5),(31,17,4),(29,21,2)]:assert grid[y,x]in[0,1];grid[y,x]=id
 return {'format':'dq1editor-tileset-preview','version':1,'width':w,'height':h,'cells':[{'x':x,'y':y,'tile_id':int(grid[y,x])}for y in range(h)for x in range(w)],'note':'Visual preview only. Two rectangular lakes, both straight bridges, roads, entrances and separate grass/dirt/desert/swamp areas. Barrier is inspected as a separate full tile; no barrier/grass transition is included.'},fixtures
def render(tiles,sample,wf=0,sf=0):
 n=next(iter(tiles.values())).width;im=Image.new('RGBA',(sample['width']*n,sample['height']*n))
 for c in sample['cells']:
  id=c['tile_id'];id=id+16*wf if 100<=id<=115 else id+15*sf if 300<=id<=314 else id;im.paste(tiles[id],(c['x']*n,c['y']*n))
 return im
def validate_edges(tiles,n,sample):
 a={id:np.array(im)for id,im in tiles.items()};stats={};known_water_corners=0
 def equal(id,s,j,label):
  assert np.array_equal(edge(a[id],s),edge(a[j],(s+2)%4)),(n,label,id,s,j)
  stats[label]=stats.get(label,0)+n
 for id in [0,1,2,3,4,5,8,9,10,12]:
  for s in range(4):equal(id,s,0,'landscape_to_grass')
 for m in range(16):
  for k in range(16):
   for s in [1,2]:
    if bool(m&(1<<s))==bool(k&(1<<((s+2)%4))):equal(20+m,s,20+k,'road_compatible')
 for id in [11,13,14]:
  for s in range(4):equal(id,s,id,'full_tile_repeat')
 for f in range(4):
  for m in range(16):
   for s in range(4):
    if not m&(1<<s):equal(water(m,f),s,0,'water_closed_land')
   for g in range(4):
    for k in range(16):
     for s,bits in [(1,5),(2,10)]:
      if m&(1<<s) and k&(1<<((s+2)%4)):
       x,y=edge(a[water(m,f)],s),edge(a[water(k,g)],(s+2)%4);assert np.array_equal(x[n//4:n*3//4],y[n//4:n*3//4]);stats['water_central_lane']=stats.get('water_central_lane',0)+n//2
       if m&bits==k&bits:equal(water(m,f),s,water(k,g),'water_same_corner')
       elif not np.array_equal(x,y):known_water_corners+=1
 for key,start,full,phases in [('dirt',200,6,1),('desert',220,7,1),('swamp',299,314,3)]:
  def tid(m,f):return 0 if m==0 else swamp(m,f)if key=='swamp'else full if m==15 else start+m
  for m in range(16):
   for f in range(phases):
    for k in range(16):
     for g in range(phases):
      for s,ok in [(1,(bool(m&2),bool(m&4))==(bool(k&1),bool(k&8))),(2,(bool(m&8),bool(m&4))==(bool(k&1),bool(k&2)))]:
       if ok:equal(tid(m,f),s,tid(k,g),key+'_corner_compatible')
    for s,bits in enumerate([3,6,12,9]):
     if not m&bits:equal(tid(m,f),s,1,key+'_grass_b')
 for end,land,mask,mid in [(40,0,14,14),(41,1,13,13),(42,2,11,14),(43,3,7,13)]:
  for m in range(16):
   if m&(1<<((land+2)%4)):equal(end,land,20+m,'bridge_to_road')
  equal(end,(land+2)%4,mid,'bridge_to_middle')
  for f in range(4):
   for s in range(4):
    if s not in[land,(land+2)%4]:equal(end,s,water(mask,f),'bridge_to_all_water_phases')
 for mid,sides in [(14,[1,3]),(13,[0,2])]:
  for f in range(4):
   for s in sides:equal(mid,s,water(15,f),'bridge_middle_to_all_water_phases')
 grid=np.array([c['tile_id']for c in sample['cells']]).reshape(sample['height'],sample['width'])
 for wf in range(4):
  for sf in range(3):
   def at(y,x):
    id=int(grid[y,x]);return id+16*wf if 100<=id<=115 else id+15*sf if 300<=id<=314 else id
   for y in range(grid.shape[0]):
    for x in range(grid.shape[1]):
     if x+1<grid.shape[1]:equal(at(y,x),1,at(y,x+1),'overview_all12_phase_pairs')
     if y+1<grid.shape[0]:equal(at(y,x),2,at(y+1,x),'overview_all12_phase_pairs')
 return {'size':n,'pixel_comparisons_by_scope':stats,'total_pixel_comparisons':sum(stats.values()),'mismatches_in_guaranteed_scopes':0,'known_water_different_corner_mismatch_pairs':known_water_corners,'overview_excluded_adjacencies':0,'bridge_water_phases_checked':4,'bridge_under_water_animation':False}
def build(out):
 for dep in C['dependencies']:assert sha(R/dep['path'])==dep['sha256'],dep['path']
 upstreams={(key,n):upstream(key,n)for key in COL for n in [32,16]};originals={};tiles={32:{},16:{}};reused=[];adjustments=[];mapping=[]
 for spec in SPECS:
  id=spec['id'];key=spec['collection_key'];oldid=spec['upstream_id'];name=spec['name']
  for n in [32,16]:
   folder,mp,m=upstreams[key,n];t=next(x for x in m['tiles']if x['id']==oldid);p=folder/t['source']['path'];im=Image.open(p).convert('RGBA');originals[id,n]=(p,mp,m,t,im)
  base=originals[id,32][4].copy()
  if spec['outer2_to_grass']:
   a=np.array(base);a[:2]=a[-2:]=GRASS;a[:,:2]=a[:,-2:]=GRASS;base=Image.fromarray(a)
  tiles[32][id]=base;tiles[16][id]=quant(base,16)
  for n in [32,16]:
   p,mp,m,t,im=originals[id,n];diff=changes(im,tiles[n][id]);assert not diff or spec['outer2_to_grass'],(name,n)
   if spec['outer2_to_grass']:adjustments.append({'id':id,'name':name,'size':n,'changed_pixels':len(diff),'pixels':diff})
   dst=out/f'generated-{n}/source/{name}.png';dst.parent.mkdir(parents=True,exist_ok=True)
   if not diff:shutil.copy2(p,dst);reused.append({'id':id,'size':n,'sha256':sha(p)})
   else:save(tiles[n][id],dst)
   mapping.append({'size':n,'target_collection':B.name+f'-{n}','target_id':id,'target_name':name,'upstream_collection':m['tileset_id'],'upstream_id':oldid,'upstream_name':t['name'],'upstream_manifest_repository_path':str(mp.relative_to(R)),'upstream_png_repository_path':str(p.relative_to(R)),'upstream_sha256':sha(p),'output_sha256':sha(dst),'rgba_sha256':rgba_sha(tiles[n][id]),'byte_identical':not diff,'changed_pixels':len(diff),'upstream_source_metadata':t['source']})
 assert [x['changed_pixels']for x in adjustments]==[31,4,1,0]
 # An alias is accepted only if both resolutions are pixel-identical to a selected target.
 paired={id:(rgba_sha(tiles[32][id]),rgba_sha(tiles[16][id]))for id in tiles[32]};aliases=[];retained=[]
 selected={(s['collection_key'],s['upstream_id']):s['id']for s in SPECS}
 for key in COL:
  f32,_,m32=upstreams[key,32];f16,_,m16=upstreams[key,16]
  for t in m32['tiles']:
   if(key,t['id'])in selected:continue
   u=next(u for u in m16['tiles']if u['id']==t['id']);pair=(rgba_sha(Image.open(f32/t['source']['path'])),rgba_sha(Image.open(f16/u['source']['path'])));candidates=[id for id,h in paired.items()if h==pair]
   rec={'upstream_batch':COL[key],'upstream_id':t['id'],'upstream_name':t['name']}
   if candidates:
    target=1 if 'grass_b'in t['name'] and 1 in candidates else min(candidates);aliases.append({**rec,'target_id':target,'both_sizes_rgba_identical':True,'reason':'same candidate pixels and corresponding role; no extra atlas slot'})
   else:retained.append({**rec,'reason':'prior variant retained in its original batch; not automatically treated as identical to selected connected/animated candidate'})
 write(out/'id-mapping.json',{'version':1,'id_scope':'new collections only; existing maps and IDs unchanged','selected':mapping,'aliases':aliases,'retained_in_original_collections':retained,'one_resolution_matches_not_enough':True})
 rules=corner_rules();write(out/'corner-layout-rules.json',rules);sample,fixtures=layout();write(out/'source/sample-layout.json',{'width':48,'height':36,'corner_areas':fixtures,'bridge_orientations':['vertical','horizontal'],'barrier_in_overview':False})
 anim=animations();autotiles=[{'id':'integrated-water-edge','mode':'bitmask-4','members':{str(m):water(m)for m in range(16)}},{'id':'integrated-road','mode':'bitmask-4','members':{str(m):20+m for m in range(16)}}]
 report={'passed':True,'tiles_per_size':172,'animation_definitions_per_size':31,'autotile_definitions_per_size':2,'representatives_per_size':94,'reused_pngs':reused,'adjustments':adjustments,'aliases':len(aliases),'retained_old_variants':len(retained),'images':[],'connections':[],'animation_states':[]}
 for n in [32,16]:
  cid=B.name+f'-{n}';folder=out/f'generated-{n}';atlas=Image.new('RGBA',(16*n,11*n));entries=[]
  for pos,spec in enumerate(SPECS):
   id=spec['id'];p,mp,m,t,original=originals[id,n];im=tiles[n][id];a=np.array(im);assert im.size==(n,n)and np.all(a[:,:,3]==255);assert {tuple(x)for x in a[:,:,:3].reshape(-1,3)}<=set(map(tuple,PAL))
   atlas.paste(im,((pos%16)*n,(pos//16)*n));source={'kind':'generated','path':f'source/{spec["name"]}.png','upstream_manifest_repository_path':str(mp.relative_to(R)),'upstream_png_repository_path':str(p.relative_to(R)),'mapping_repository_path':str((B/'id-mapping.json').relative_to(R)),'conversion_repository_path':str((B/'source/integration.json').relative_to(R)),'upstream_collection':m['tileset_id'],'upstream_tile_id':t['id'],'derived':n==16,'edge_adjustment':'outer2px32 to grass; BOX16'if spec['outer2_to_grass']else'none','new_image_generation':False}
   if n==16:source['derived_from']={'tileset_id':B.name+'-32','tile_id':id,'size':{'width':32,'height':32}}
   note=t.get('note',t['name']);entries.append({'id':id,'name':spec['name'],'note':note,'group':spec['group'],'tags':['candidate','integrated','generated',t['name']],'source':source,'rect':{'x':(pos%16)*n,'y':(pos//16)*n,'w':n,'h':n}});report['images'].append({'size':n,'id':id,'rgba_sha256':rgba_sha(im),'sha256':sha(folder/source['path'])})
  write(folder/'manifest.json',{'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'生成フィールド統合 / {n}px / candidate','tile_size':{'width':n,'height':n},'atlas':{'image':'atlas.png','width':16*n,'height':11*n,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':anim,'autotiles':autotiles,'groups':[]})
  write(folder/'production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':cid,'status':'candidate','user_approved':False,'tiles':172,'representatives':94,'animations':31,'autotiles':2,'tile_size':n,'derived':n==16,'master_collection_id':B.name+'-32','method':'integration of archived image-generation-to-pixels candidates','new_generation_calls':0,'byte_reused_tiles':sum(x['size']==n for x in reused),'changed_pixel_tiles':sum(x['size']==n and x['changed_pixels']>0 for x in adjustments),'manual_aipaint_used':False,'dither':False,'limitations':['candidate。既存マップと既定tilesetは変更していません。','水際と道路は4近傍、草／土・砂漠・沼は四隅指定の手動配置です。','水際の異なる角文脈では全辺接続を保証しません。','橋本体は静止。直線岸の隣接水4位相との辺接続を確認します。橋下の水アニメーションと角の岸は別工程です。','結界は単体・同種反復。草地との遷移部材は含みません。','町・城・洞窟の内部部材と入場遷移は別工程です。']})
  save(atlas,folder/'atlas.png');write(folder/'sample-map.json',sample);save(render(tiles[n],sample),folder/'sample-map.png');report['connections'].append(validate_edges(tiles[n],n,sample))
  for an in anim:
   ims=[tiles[n][i]for i in an['frames']];assert len({rgba_sha(im)for im in ims})==len(ims);arr=[np.array(im)for im in ims]
   for a in arr[1:]:
    for s in range(4):assert np.array_equal(edge(a,s),edge(arr[0],s))
   report['animation_states'].append({'size':n,'id':an['id'],'frames':len(ims),'unique_frames':len(ims),'fixed_edges':True,'duration_ms':sum(an['durations_ms'])})
  for wf in range(4):
   for sf in range(3):save(render(tiles[n],sample,wf,sf),out/f'evidence/sample-{n}-water{wf}-swamp{sf}.png')
  times=sorted(set(range(0,3600,180))|set(range(0,3600,300))|{3600});frames=[];durations=[]
  for left,right in zip(times,times[1:]):
   im=render(tiles[n],sample,(left//180)%4,(left//300)%3).convert('RGB');a=np.array(im);ix=((a[...,None,:].astype(np.int32)-PAL)**2).sum(-1).argmin(-1).astype(np.uint8);g=Image.fromarray(ix);g.putpalette(PAL.astype(np.uint8).flatten().tolist()+[0]*(768-PAL.size));frames.append(g);durations.append(right-left)
  gif=out/f'evidence/sample-map-{n}-loop.gif';frames[0].save(gif,save_all=True,append_images=frames[1:],duration=durations,loop=0,optimize=False,disposal=1)
  with Image.open(gif)as check:
   assert check.n_frames==len(frames) and check.info['loop']==0
   for f,frame in enumerate(frames):check.seek(f);assert check.info['duration']==durations[f]and np.array_equal(check.convert('RGB'),frame.convert('RGB'))
  report.setdefault('gif',[]).append({'size':n,'frames':len(frames),'duration_ms':sum(durations),'all_pixels_match':True})
  # All representatives, with stable IDs and names, at integer zoom.
  extra={i for an in anim for i in an['frames'][1:]};reps=[s for s in SPECS if s['id']not in extra];assert len(reps)==94
  board=Image.new('RGB',(960,math.ceil(len(reps)/10)*116+30),'#F2EEE5');d=ImageDraw.Draw(board);d.text((10,8),f'Integrated overworld {n}px / 94 representatives / candidate',fill='black')
  for k,s in enumerate(reps):x=(k%10)*96+8;y=(k//10)*116+30;board.paste(tiles[n][s['id']].resize((80,80),Image.Resampling.NEAREST).convert('RGB'),(x,y));d.text((x,y+82),f'{s["id"]} {s["name"][:12]}',fill='black')
  save(board,out/f'evidence/representatives-{n}.png')
 write(out/'evidence/pixel-validation.json',report)
 return report
def main():
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path);args=p.parse_args()
 if args.output:
  out=args.output.resolve();assert out!=B and B not in out.parents and not out.exists(),'Output must be new and outside batch';out.mkdir(parents=True);r=build(out)
 else:
  with tempfile.TemporaryDirectory()as temp:
   out=Path(temp);r=build(out)
   for p in out.rglob('*'):
    if not p.is_file():continue
    q=B/p.relative_to(out);assert q.exists(),q
    if p.suffix=='.png':assert np.array_equal(Image.open(p).convert('RGBA'),Image.open(q).convert('RGBA')),q
    elif p.suffix=='.gif':assert p.read_bytes()==q.read_bytes(),q
    else:assert json.loads(p.read_text())==json.loads(q.read_text()),q
 print(json.dumps({'passed':True,'tiles_per_size':172,'byte_reused_pngs':len(r['reused_pngs']),'animations':31,'autotiles':2,'aliases':r['aliases'],'retained':r['retained_old_variants'],'edge_pixels':sum(x['total_pixel_comparisons']for x in r['connections'])}))
if __name__=='__main__':main()
