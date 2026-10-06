#!/usr/bin/env python3
"""Supplement display scenes from existing candidate PNGs. No source-art modifications."""
from pathlib import Path
from PIL import Image
import json,hashlib,base64,io,argparse,tempfile
B=Path(__file__).resolve().parents[1];R=B.parents[2]
COL={c['id']:c for c in json.loads((R/'assets/catalog.json').read_text())['collections']};deps={};manifests={};images={}
def read(p):return json.loads(p.read_text())
def dependency(p):deps[str(p.relative_to(R))]=hashlib.sha256(p.read_bytes()).hexdigest()
def source(cid):
 if cid not in manifests:
  p=R/COL[cid]['manifest'];dependency(p);manifests[cid]=read(p);a=p.parent/manifests[cid]['atlas']['image'];dependency(a);assert Image.open(a).size==(manifests[cid]['atlas']['width'],manifests[cid]['atlas']['height'])
 return manifests[cid]
def png(cid,ident):
 if (cid,ident) not in images:
  t=next(t for t in source(cid)['tiles'] if t['id']==ident);p=(R/COL[cid]['manifest']).parent/t['source']['path'];dependency(p);images[cid,ident]=Image.open(p).convert('RGBA')
 return images[cid,ident]
def mask(points,x,y):return sum(b for dx,dy,b in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)] if (x+dx,y+dy) in points)
def scene(region,size):
 cid=f'{"overworld-integrated" if region=="field" else region}-generated-r001-{size}';w,h=24,22 if region=='field' else 20 if region=='town' else 18
 grid=[[2 if region=='interior' else 0 for x in range(w)]for y in range(h)];assemblies=[];groups=[];corners=[];doors=[];floors=[];rules=[]
 def put(x,y,ids,width,name,floor=None):
  height=len(ids)//width;assert len(ids)==width*height
  if floor is not None:
   for j in range(height):
    for i in range(width):assert grid[y+j][x+i]==floor,(name,x+i,y+j)
  for i,id in enumerate(ids):grid[y+i//width][x+i%width]=id
  assemblies.append(dict(name=name,x=x,y=y,width=width,height=height,ids=ids,collection=cid,floor_tile_id=floor,background='opaque_region_floor'))
 def auto(points,base,name,connections=None):
  connected=points if connections is None else connections
  for x,y in points:grid[y][x]=base+mask(connected,x,y)
  groups.append(dict(name=name,base_id=base,cells=[list(p) for p in sorted(points)],connections=[list(p)for p in sorted(connected)]))
 def door(x,y,closed,opened):grid[y][x]=closed;doors.append(dict(x=x,y=y,closed=closed,open=opened))
 if region=='field':
  for box in [(2,2,8,8),(14,2,20,8)]:
   x0,y0,x1,y1=box;water={(x,y)for y in range(y0,y1+1)for x in range(x0,x1+1)}
   # Bridge cells count as water neighbours before manual replacement.
   bridge={(5,y)for y in range(2,9)} if x0==2 else {(x,5)for x in range(14,21)}
   auto(water-bridge,100,'water',water)
  for y in range(2,9):grid[y][5]=40 if y==2 else 42 if y==8 else 14
  for x in range(14,21):grid[5][x]=43 if x==14 else 41 if x==20 else 13
  roads={(5,y)for y in [0,1,9,10,11]}|{(x,5)for x in [12,13,21,22,23]};ports={(5,2),(5,8),(14,5),(20,5)};auto(roads,20,'road',roads|ports)
  for ox,material,base,full in [(1,'desert',220,7),(13,'swamp',299,314)]:
   oy,cw,ch=14,10,7;vertices=[[int(2<=x<=8 and 2<=y<=5)for x in range(cw+1)]for y in range(ch+1)]
   for y in range(ch):
    for x in range(cw):
     m=vertices[y][x]+2*vertices[y][x+1]+4*vertices[y+1][x+1]+8*vertices[y+1][x];grid[oy+y][ox+x]=0 if m==0 else full if m==15 else base+m
   corners.append(dict(material=material,x=ox,y=oy,width=cw,height=ch,vertices=vertices,mask_to_tile_id={str(m):0 if m==0 else full if m==15 else base+m for m in range(16)}))
  for x,y,id in [(1,11,2),(2,12,2),(8,11,3),(9,12,3),(11,11,8),(14,11,9),(21,11,10)]:grid[y][x]=id
  rules=['assets/tilesets/overworld-integrated-generated-r001/corner-layout-rules.json']
 elif region=='town':
  for x in [2,10,18]:
   put(x,2,list(range(320,329))+[300,301,302,306,340,308],3,'building');door(x+1,6,340,341)
  for x,i in [(5,383),(13,384),(21,385)]:grid[7][x]=i
  roads={(x,9)for x in range(1,23)}|{(x,y)for x in [3,11,19]for y in range(7,10)};auto(roads,200,'stone-road')
  auto({(x,y)for y in range(12,18)for x in range(2,9)},100,'water')
  fence={(x,y)for y in range(12,18)for x in range(12,23)if x in [12,22]or y in [12,17]}-{(17,17)};auto(fence,360,'fence')
  grid[14][15]=380;grid[14][19]=381;grid[10][1]=382
  rules=['assets/tilesets/town-generated-r001/building-layout-rules.json']
 else:
  rulepath=f'assets/tilesets/{region}-generated-r001/room-layout-rules.json';rules=[rulepath];r=read(R/rulepath)
  for index,ox in enumerate([1,13]):
   fid=index;ground=['wood','stone'][index] if region=='interior' else f'floor{index}';floors.append(dict(x=ox+1,y=2,width=8,height=13,tile_id=fid,name=ground))
   for y in range(1,16):
    for x in range(ox,ox+10):grid[y][x]=fid
   walls={(x,y)for y in range(1,16)for x in range(ox,ox+10)if x in [ox,ox+9]or y in [1,15]}
   if region=='interior':
    per=r['floors'][ground]['perimeter']
    for x,y in walls:grid[y][x]=per['nw'if(x,y)==(ox,1)else'ne'if(x,y)==(ox+9,1)else'sw'if(x,y)==(ox,15)else'se'if(x,y)==(ox+9,15)else'n'if y==1 else's'if y==15 else'w'if x==ox else'e']
    door(ox+4,1,r['floors'][ground]['door_closed'],r['floors'][ground]['door_open'])
    specs=[('bed',2,2),('shelf',6,2),('table',5,5),('counter',2,8),('fireplace',6,10)]
   else:
    dp=(ox+4,15);auto(walls-{dp},10,'walls',walls);door(*dp,50,51)
    specs=[('stairs_up',2,2),('stairs_down',6,7)]
    if region=='castle':specs += [('throne',6,2),('pillar',2,6),('carpet',2,9)]
    else:auto({(ox+x,6)for x in [2,3,4]},60,'barrier')
   for role,dx,dy in specs:
    a=r['assemblies'][f'{role}_{ground}'];put(ox+dx,1+dy,[id for row in a['grid']for id in row],a['width'],f'{role}_{ground}',fid)
 for p in rules:dependency(R/p)
 if region=='field':positions=[(3,10),(7,10),(10,13),(14,13),(21,13),(2,10),(3,11),(18,10),(19,10)]
 elif region=='town':positions=[(7,10),(9,10),(11,10),(15,10),(19,10),(2,10),(3,10),(15,18),(19,18)]
 else:positions=[(3,14),(5,14),(7,14),(15,14),(19,14),(3,13),(4,13),(15,13),(19,13)]
 placements=[]
 for i,(x,y) in enumerate(positions):
  key=['hero','villager','soldier','merchant','priest'][i] if i<5 else 'objects';id=(i%4)*2 if i<5 else i-5
  assert grid[y][x]in[0,1],(region,x,y,grid[y][x]);placements.append(dict(x=x,y=y,collection=f'{key}-generated-r001-{size}',tile_id=id,name=key if i<5 else ['chest-closed','chest-open','warp','quest'][i-5],animated=i<5,blend='source-over',order=i))
 refs={cid}|{p['collection']for p in placements}
 for c in refs:source(c)
 return dict(format='dq1editor-display-scene',version=1,status='candidate',gameplay_applied=False,region=region,tile_size=size,width=w,height=h,collections={c:dict(manifest=COL[c]['manifest'],tile_size=size)for c in sorted(refs)},base_collection=cid,base_cells=[dict(x=x,y=y,tile_id=grid[y][x])for y in range(h)for x in range(w)],placements=placements,assemblies=assemblies,connection_groups=groups,corner_groups=corners,floor_regions=floors,source_rules=rules,state_variants={state:[dict(x=d['x'],y=d['y'],tile_id=d[state])for d in doors]for state in ['closed','open']} if doors else {},layer_order=['base','explicit door state','placements in listed order'],notes=['Display only; no passability, collision, damage, events or teleport semantics.','Door states are explicit static choices, not animation. Source references remain in this scene JSON.'])
def resolve(cid,id,time,animated=True):
 a=next((a for a in source(cid)['animations']if a['frames'][0]==id),None)
 if not a or not animated:return id
 t=time%sum(a['durations_ms'])
 for id,d in zip(a['frames'],a['durations_ms']):
  if t<d:return id
  t-=d
 raise AssertionError()
def grid_at(s,state,time):
 g=[[0]*s['width']for _ in range(s['height'])]
 for c in s['base_cells']:g[c['y']][c['x']]=resolve(s['base_collection'],c['tile_id'],time)
 for c in s['state_variants'].get(state,[]):g[c['y']][c['x']]=c['tile_id']
 return g
def render(s,state,time):
 n=s['tile_size'];im=Image.new('RGBA',(s['width']*n,s['height']*n));g=grid_at(s,state,time)
 for y,row in enumerate(g):
  for x,id in enumerate(row):im.alpha_composite(png(s['base_collection'],id),(x*n,y*n))
 for p in s['placements']:im.alpha_composite(png(p['collection'],resolve(p['collection'],p['tile_id'],time,p['animated'])),(p['x']*n,p['y']*n))
 assert im.getextrema()[3]==(255,255);return im

def edge(im,d):
 n=im.width;return im.crop([(0,0,n,1),(n-1,0,n,n),(0,n-1,n,n),(0,0,1,n)][d]).tobytes()
def check_edges(s,state,time):
 g=grid_at(s,state,time);cid=s['base_collection'];internal=set()
 for a in s['assemblies']:
  for y in range(a['y'],a['y']+a['height']):
   for x in range(a['x'],a['x']+a['width']):
    if x<a['x']+a['width']-1:internal.add((x,y,1))
    if y<a['y']+a['height']-1:internal.add((x,y,2))
 checked=skipped=0
 for y,row in enumerate(g):
  for x,id in enumerate(row):
   for dx,dy,d in [(1,0,1),(0,1,2)]:
    if x+dx>=s['width']or y+dy>=s['height']:continue
    if (x,y,d)in internal:skipped+=1;continue
    assert edge(png(cid,id),d)==edge(png(cid,g[y+dy][x+dx]),(d+2)%4),(s['region'],s['tile_size'],state,time,x,y,d,id,g[y+dy][x+dx])
    checked+=1
 return dict(checked_edges=checked,picture_internal_edges=skipped,pixel_comparisons=checked*s['tile_size'])
def phase_times():
 seen={}
 for t in sorted(set(range(0,3600,180))|set(range(0,3600,300))):seen.setdefault((t//180%4,t//300%3),t)
 assert len(seen)==12;return sorted(seen.values())
def dataurl(im):
 b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def build(out):
 files=[];index=[];reports=[];terrain=[]
 def save(p,v):
  q=out/p;q.parent.mkdir(parents=True,exist_ok=True)
  if isinstance(v,Image.Image):v.save(q)
  else:q.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
  files.append(p)
 mapping={'field':{'grass':[0],'forest':[2],'desert':[7],'mountain':[3],'water':list(range(100,116)),'swamp':[314],'bridge':[13,14,40,41,42,43],'town':[8],'castle':[9],'cave':[10]},'interior':{'floor':[0,1],'wall':[10,11,12,13,14,15,16,17,30,31,32,33,34,35,36,37]},'dungeon':{'barrier':list(range(60,76)),'stairs':list(range(100,116))}}
 for region in ['field','town','interior','castle','dungeon']:
  for n in [32,16]:
   s=scene(region,n);key=f'{region}-{n}';save(f'scenes/{key}.json',s);times=phase_times()if region=='field'else[0,180,360,540]if region=='town'else[0,180];states=list(s['state_variants'])or['default'];refs=[];exports={}
   for state in states:
    for t in times:
     im=render(s,state,t);p=f'evidence/{key}-{state}-t{t}.png';save(p,im);refs.append(dict(state=state,time=t,path=p));e=check_edges(s,state,t);reports.append(dict(scene=key,state=state,time=t,**e))
    im=render(s,state,0);p=f'exports/{key}-{state}.visual-v1.json';save(p,dict(version=1,n=n,cols=s['width'],rows=s['height'],backgroundColor='#ffffff',showGrid=False,showCellGrid=False,cells=[dataurl(im.crop((x*n,y*n,(x+1)*n,(y+1)*n)))for y in range(s['height'])for x in range(s['width'])]));exports[state]=p
   for term,ids in mapping.get(region,{}).items():
    cells=[c for c in s['base_cells']if c['tile_id']in ids];assert cells;terrain.append(dict(terrain=term,scene=key,collection=s['base_collection'],manifest=COL[s['base_collection']]['manifest'],tile_ids=sorted({c['tile_id']for c in cells}),positions=[[c['x'],c['y']]for c in cells],meaning='visual correspondence only; gameplay is not applied'))
   index.append(dict(id=key,region=region,size=n,scene=f'scenes/{key}.json',native_export=exports[states[0]],native_exports=exports,reference=refs[0]['path'],references=refs,times_ms=times,states=states,loop_ms=3600 if region=='field'else 720))
 save('index.json',dict(format='dq1editor-display-scenes',version=1,scenes=index));save('terrain-coverage.json',dict(status='candidate-display-coverage',gameplay_applied=False,terrains=sorted({e['terrain']for e in terrain}),entries=terrain))
 save('evidence/build-validation.json',dict(passed=True,scenes=10,phase_pairs=12,results=reports,total_pixel_comparisons=sum(r['pixel_comparisons']for r in reports),internal_edge_policy='Only edges within explicitly listed multi-cell artwork are excluded; source IDs and assembly order are preserved.'))
 save('source-dependencies.json',dict(base_commit='77970603b6f344acc82c0f6fbd4a2e61ba770279',sha256=deps));return files
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args()
 if a.check:
  with tempfile.TemporaryDirectory()as t:
   out=Path(t);files=build(out)
   for f in files:
    if f.endswith('.png'):assert Image.open(out/f).tobytes()==Image.open(B/f).tobytes(),f
    else:assert read(out/f)==read(B/f),f
 else:files=build(B)
 print(json.dumps(dict(passed=True,generated_files=len(files),sources=len(deps))))
