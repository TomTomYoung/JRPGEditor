#!/usr/bin/env python3
"""Build display-only layered maps from repository assets; --check verifies all saved outputs."""
from pathlib import Path
from PIL import Image
import json,hashlib,base64,io,argparse,tempfile
B=Path(__file__).resolve().parents[1];R=B.parents[2];W,H=18,14
CAT=json.loads((R/'assets/catalog.json').read_text());COL={x['id']:x for x in CAT['collections']};deps={};manifests={}
def read(p):return json.loads(p.read_text())
def source(cid):
 if cid not in manifests:
  p=R/COL[cid]['manifest'];manifests[cid]=read(p);deps[str(p.relative_to(R))]=hashlib.sha256(p.read_bytes()).hexdigest()
 return manifests[cid]
def png(cid,ident):
 m=source(cid);t=next(x for x in m['tiles'] if x['id']==ident);p=(R/COL[cid]['manifest']).parent/t['source']['path'];deps[str(p.relative_to(R))]=hashlib.sha256(p.read_bytes()).hexdigest();return Image.open(p).convert('RGBA')
def dataurl(im):
 b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def mask(points,x,y):return sum(bit for dx,dy,bit in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)] if (x+dx,y+dy) in points)
def scene(region,size):
 batch='overworld-integrated' if region=='field' else region;cid=f'{batch}-generated-r001-{size}';m=source(cid);grid=[[0 for x in range(W)] for y in range(H)];groups=[];placements=[];assemblies=[]
 def put(x,y,ids,w,name):
  for i,ident in enumerate(ids):grid[y+i//w][x+i%w]=ident
  assemblies.append(dict(name=name,x=x,y=y,width=w,height=len(ids)//w,ids=ids,collection=cid,background='opaque_region_floor'))
 def auto(points,base,name,connect=None):
  connected=points if connect is None else connect
  for x,y in points:grid[y][x]=base+mask(connected,x,y)
  groups.append(dict(name=name,base_id=base,cells=[list(p) for p in sorted(points)],connections=[list(p) for p in sorted(connected)]))
 def overlay(x,y,key,ident,name,animated=False):placements.append(dict(x=x,y=y,collection=key,tile_id=ident,name=name,animated=animated,blend='source-over',order=len(placements)))
 if region=='field':
  water={(x,y) for y in range(2,7) for x in range(1,6)};auto(water,100,'water')
  road={(x,9) for x in range(2,16)}|{(12,y) for y in range(3,10)};auto(road,20,'road')
  for x,y,i in [(11,2,8),(14,2,9),(15,6,10),(7,3,2),(8,3,2),(8,4,3),(7,5,3),(2,11,4),(4,11,5)]:grid[y][x]=i
 elif region=='town':
  road={(x,9) for x in range(1,17)}|{(x,y) for x in [3,8,13] for y in range(7,10)};auto(road,200,'stone-road')
  for k,x in enumerate([2,7,12]):
   put(x,2,[320,321,322,323,324,325,326,327,328],3,f'roof-{k}');put(x,5,[300,301,302,306,340 if k==0 else 341,308],3,f'front-{k}');grid[7][x+2]=383+k
  grid[10][2]=382;grid[11][15]=381;put(1,11,[390,391,392,393],2,'tree')
 else:
  walls={(x,y) for y in range(1,13) for x in range(1,17) if x in [1,16] or y in [1,12]};doors={(8,12)}
  if region=='interior':
   for x,y in walls:grid[y][x]=10 if (x,y)==(1,1) else 12 if (x,y)==(16,1) else 15 if (x,y)==(1,12) else 17 if (x,y)==(16,12) else 11 if y==1 else 16 if y==12 else 13 if x==1 else 14
   # Interior doors are north-wall replacements.
   grid[1][8]=51;grid[12][8]=16;put(3,3,[106,107,108,109],2,'shelf');put(12,3,[124,125],1,'bed');put(7,6,[114,115,116,117],2,'table');grid[8][7]=122;put(3,9,[100,101,102],3,'counter');put(13,8,[128,129,130,131],2,'fireplace')
  else:
   walls|={(x,6) for x in range(1,17)};doors|={(8,6)};auto(walls-doors,10,'walls',walls)
   for x,y in doors:grid[y][x]=51
   put(3,3,list(range(112 if region=='castle' else 100,116 if region=='castle' else 104)),2,'stairs-up');put(12,9,list(range(120 if region=='castle' else 108,124 if region=='castle' else 112)),2,'stairs-down')
   if region=='castle':put(8,3,list(range(104,108)),2,'throne');put(3,8,[100,101],1,'pillar');put(6,8,list(range(134,143)),3,'carpet')
   else:auto({(12,3),(13,3),(14,3)},60,'barrier')
  # Fill outside the room using the same region floor; no invented void tile.
 actors=[('hero',8,10),('villager',10,10),('soldier',6,10),('merchant',4,8),('priest',14,7)]
 if region=='interior':actors=[('hero',9,10),('villager',10,4),('soldier',6,4),('merchant',4,10),('priest',14,6)]
 for i,(key,x,y) in enumerate(actors):overlay(x,y,f'{key}-generated-r001-{size}',(i%4)*2,key,True)
 objects=f'objects-generated-r001-{size}'
 for x,y,i in [(3,7,0),(4,7,1),(10,11,2),(14,10,3)]:
  if region in ['castle','dungeon'] and (x,y)==(14,10):x,y=14,8
  overlay(x,y,objects,i,['chest-closed','chest-open','warp','quest'][i])
 refs={cid}|{p['collection'] for p in placements};collections={key:dict(manifest=COL[key]['manifest'],tile_size=size) for key in sorted(refs)}
 for key in refs:source(key)
 return dict(format='dq1editor-display-scene',version=1,status='candidate',gameplay_applied=False,region=region,tile_size=size,width=W,height=H,collections=collections,base_collection=cid,base_cells=[dict(x=x,y=y,tile_id=grid[y][x]) for y in range(H) for x in range(W)],placements=placements,assemblies=assemblies,connection_groups=groups,layer_order=['base','placements in listed order'],notes=['Display only. No passability, collision, event or teleport semantics.','Native visual-v1 export is baked; this scene JSON preserves collection references and layer order.'])
def resolve(cid,ident,time,animated=True):
 a=next((a for a in source(cid)['animations'] if a['frames'][0]==ident),None)
 if not animated or not a:return ident
 t=time%sum(a['durations_ms'])
 for ident,duration in zip(a['frames'],a['durations_ms']):
  if t<duration:return ident
  t-=duration
 raise AssertionError('frame')
def render(s,time):
 size=s['tile_size'];im=Image.new('RGBA',(W*size,H*size));cells=[]
 for c in s['base_cells']:im.alpha_composite(png(s['base_collection'],resolve(s['base_collection'],c['tile_id'],time)),(c['x']*size,c['y']*size))
 for p in s['placements']:im.alpha_composite(png(p['collection'],resolve(p['collection'],p['tile_id'],time,p['animated'])),(p['x']*size,p['y']*size))
 return im

def build(out):
 files=[];index=[];reports=[]
 def save(p,value):
  q=out/p;q.parent.mkdir(parents=True,exist_ok=True)
  if isinstance(value,Image.Image):value.save(q)
  else:q.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
  files.append(p)
 for region in ['field','town','interior','castle','dungeon']:
  for size in [32,16]:
   s=scene(region,size);key=f'{region}-{size}';save(f'scenes/{key}.json',s);frames=[]
   for time in [0,180,360,540]:
    im=render(s,time);frames.append(im);assert im.getextrema()[3]==(255,255);save(f'evidence/{key}-t{time}.png',im)
   im=frames[0];native=dict(version=1,n=size,cols=W,rows=H,backgroundColor='#ffffff',showGrid=False,showCellGrid=False,cells=[dataurl(im.crop((x*size,y*size,(x+1)*size,(y+1)*size))) for y in range(H) for x in range(W)])
   save(f'exports/{key}.visual-v1.json',native)
   overlays=0
   for p in s['placements']:
    tile=png(p['collection'],p['tile_id']);assert tile.size==(size,size);assert tile.getextrema()[3][0]==0;overlays+=1
   for group in s['connection_groups']:
    connected=set(map(tuple,group['connections']));bypos={(c['x'],c['y']):c['tile_id'] for c in s['base_cells']}
    for x,y in group['cells']:assert bypos[x,y]==group['base_id']+mask(connected,x,y)
   for a in s['assemblies']:
    assert len(a['ids'])==a['width']*a['height']
    for ident in a['ids']:assert png(a['collection'],ident).getextrema()[3]==(255,255)
   reports.append(dict(scene=key,cells=W*H,transparent_overlays=overlays,assemblies=len(s['assemblies']),connection_groups=len(s['connection_groups']),baked_cells=W*H,frames=4,all_pixels_opaque_after_composition=True))
   index.append(dict(id=key,region=region,size=size,scene=f'scenes/{key}.json',native_export=f'exports/{key}.visual-v1.json',reference=f'evidence/{key}-t0.png'))
 save('index.json',dict(format='dq1editor-display-scenes',version=1,scenes=index))
 save('evidence/build-validation.json',dict(passed=True,results=reports))
 save('source-dependencies.json',dict(base_commit='1a428d4fc8791e19e3a7cee861f3f2848bd94731',sha256=deps))
 return files
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args()
 if args.check:
  with tempfile.TemporaryDirectory() as temp:
   out=Path(temp);files=build(out)
   for f in files:
    if f.endswith('.png'):assert Image.open(out/f).tobytes()==Image.open(B/f).tobytes(),f
    else:assert read(out/f)==read(B/f),f
 else:files=build(B)
 print(json.dumps(dict(passed=True,files=len(files),scenes=10,sizes=[32,16],display_only=True,source_files=len(deps))))
