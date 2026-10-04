#!/usr/bin/env python3
"""Replay bridge candidates from archived sources. Default is read-only verification.
--output must be a NEW directory outside the batch. Python 3.10+, Pillow10.1+, NumPy.
"""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
import PIL
from PIL import Image,ImageDraw,ImageFont
BATCH=Path(__file__).resolve().parents[1];ROOT=BATCH.parents[2];PREFIX=BATCH.name
C=json.loads((BATCH/'source/conversion.json').read_text())
PAL=np.array([list(bytes.fromhex(c[1:])) for c in json.loads((BATCH/'palette.json').read_text())['colors']],dtype=np.int32)
NAMES=['bridge_end_n','bridge_end_e','bridge_end_s','bridge_end_w','bridge_vertical','bridge_horizontal_connected','path_vertical','path_horizontal','shore_n','shore_e','shore_s','shore_w','water','grass_context']
REFS={4:'bridge_vertical.png',5:'bridge_horizontal.png',6:'path_vertical.png',7:'path_horizontal.png',8:'shore_n.png',9:'shore_e.png',10:'shore_s.png',11:'shore_w.png',12:'water.png',13:'grass_context.png'}
def sha(b):return hashlib.sha256(b).hexdigest()
def rgba(a):return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def arr(im):return np.array(im.convert('RGB'))
def nearest(a):return PAL[((a.astype(np.int32)[...,None,:]-PAL)**2).sum(-1).argmin(-1)].astype(np.uint8)
def quant(im,size):return rgba(nearest(np.array(im.convert('RGB').resize(size,Image.Resampling.BOX))))
def write_json(p,data):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def source(name):
 x=C['images'][name];p=BATCH/'source'/x['path'];assert sha(p.read_bytes())==x['sha256'],name
 im=Image.open(p).convert('RGBA');assert list(im.size)==x['size']
 if 'reused_from_repository_path' in x:assert p.read_bytes()==(ROOT/x['reused_from_repository_path']).read_bytes()
 return im
def changes(before,after):
 before=arr(before);after=arr(after);coords=np.argwhere(np.any(before!=after,axis=2))
 return {'changed_pixels':len(coords),'pixels':[{'x':int(x),'y':int(y),'before':before[y,x].tolist(),'after':after[y,x].tolist()} for y,x in coords]}
def corridor(raw,name):
 a=arr(raw);out=np.zeros_like(a);mask=np.zeros((32,32),bool);mapping=[]
 for s in C['corridors'][name]:
  vertical='y' in s;lo,hi=s['y' if vertical else 'x'];a0,a1=s['source_x' if vertical else 'source_y'];b0,b1=s['target_x' if vertical else 'target_y']
  idx=np.floor((np.arange(b1-b0)+.5)*(a1-a0)/(b1-b0)).astype(int)+a0
  if vertical:out[lo:hi,b0:b1]=a[lo:hi,idx];mask[lo:hi,b0:b1]=True
  else:out[b0:b1,lo:hi]=a[idx,lo:hi];mask[b0:b1,lo:hi]=True
  mapping.append({**s,'source_indices_for_target':idx.tolist()})
 return out,mask,mapping
def layout():
 cells=[];fixtures=[]
 for row,orientation in enumerate(['vertical','horizontal']):
  for col,width in enumerate(C['sample_river_widths']):
   ox=col*10;oy=row*12;start=2 if row==0 else (9-width)//2;end=start+width-1
   fixtures.append({'orientation':orientation,'river_width_including_bank_tiles':width,'middle_tiles':width-2,'rect':[ox,oy,9,11]})
   for y in range(11):
    for x in range(9):
     z=y if row==0 else x;on_bridge=x==4 if row==0 else y==5
     if z<start or z>end:tile=(6 if row==0 else 7) if on_bridge else 13
     elif z==start:tile=(0 if row==0 else 3) if on_bridge else (8 if row==0 else 11)
     elif z==end:tile=(2 if row==0 else 1) if on_bridge else (10 if row==0 else 9)
     else:tile=(4 if row==0 else 5) if on_bridge else 12
     cells.append({'x':ox+x,'y':oy+y,'tile_id':tile})
 by_position={(c['x'],c['y']):c for c in cells};cells=[by_position.get((x,y),{'x':x,'y':y,'tile_id':13}) for y in range(23) for x in range(29)]
 return {'format':'dq1editor-tileset-preview','version':1,'width':29,'height':23,'cells':cells,'note':'6つの独立した接続試験区画。区画間の草地1行・1列は表示用の区切り。川幅は両岸タイルを含む3/5/7、中央部1/3/5。閲覧専用、gameplayへ適用しません。'},fixtures
def edge(a,side):return [a[0],a[:,-1],a[-1],a[:,0]][side]
def validate(tiles,size,sample):
 arrays={i:np.array(im) for i,im in tiles.items()};checks=[]
 # Land-side road, bridge-side middle, and two lateral bank interfaces, all full edges.
 for end,land,bridge,road,middle,shore in [(0,0,2,6,4,8),(1,1,3,7,5,9),(2,2,0,6,4,10),(3,3,1,7,5,11)]:
  for side,neighbor,label in [(land,road,'road'),(bridge,middle,'middle')]+[(s,shore,'shore') for s in range(4) if s not in [land,bridge]]:
   assert np.array_equal(edge(arrays[end],side),edge(arrays[neighbor],(side+2)%4)),(size,end,side,label)
   checks.append({'tile_id':end,'side':side,'neighbor_id':neighbor,'interface':label,'pixels':size})
 for mid,sides in [(4,[0,1,2,3]),(5,[0,1,2,3])]:
  for s in sides:assert np.array_equal(edge(arrays[mid],s),edge(arrays[mid],(s+2)%4)),('repeat middle',size,mid,s)
 cells={(c['x'],c['y']):c['tile_id'] for c in sample['cells']};adjacent=0
 for (x,y),i in cells.items():
  for dx,dy,s in [(1,0,1),(0,1,2)]:
   j=cells.get((x+dx,y+dy))
   same_fixture=x//10==(x+dx)//10 and y//12==(y+dy)//12 and x%10<9 and (x+dx)%10<9 and y%12<11 and (y+dy)%12<11
   if j is not None and same_fixture:assert np.array_equal(edge(arrays[i],s),edge(arrays[j],(s+2)%4)),('sample edge',size,x,y,i,j,s);adjacent+=1
 topology=[]
 for i in range(6):
  a=arrays[i][:,:,:3];walk=np.any(np.all(a[...,None,:]==PAL[[6,7,8,9,15]],axis=-1),axis=-1);seed=(size//2,size//2);assert walk[seed],(size,i,'center')
  seen={seed};q=[seed]
  while q:
   y,x=q.pop()
   for dy,dx in [(-1,0),(0,1),(1,0),(0,-1)]:
    p=(y+dy,x+dx)
    if 0<=p[0]<size and 0<=p[1]<size and walk[p] and p not in seen:seen.add(p);q.append(p)
  connected=np.zeros((size,size),bool)
  for p in seen:connected[p]=True
  exits=[s for s in range(4) if edge(connected,s).any()];expected=[0,2] if i in [0,2,4] else [1,3];assert set(expected)<=set(exits),(size,i,exits)
  if i>=4:assert exits==expected,(size,i,'middle has lateral soil exit')
  topology.append({'tile_id':i,'connected_wood_and_soil_pixels':len(seen),'exit_sides':exits,'required_axis_sides':expected,'bank_sand_can_join_land_sideways':i<4})
 road_pairs=0
 road_manifest=json.loads((ROOT/f'assets/tilesets/overworld-road-generated-r001/generated-{size}/manifest.json').read_text())
 for endpoint,land in [(0,0),(1,1),(2,2),(3,3)]:
  for tile in road_manifest['tiles'][:16]:
   if tile['id'] & (1<<((land+2)%4)):
    im=Image.open(ROOT/f'assets/tilesets/overworld-road-generated-r001/generated-{size}'/tile['source']['path']).convert('RGBA')
    assert np.array_equal(edge(arrays[endpoint],land),edge(np.array(im),(land+2)%4)),('road family',size,endpoint,tile['id']);road_pairs+=1
 return {'size':size,'all_road_family_port_pairs':road_pairs,'all_road_family_port_pixels':road_pairs*size,'interfaces':checks,'interface_pixels':len(checks)*size,'middle_repeat_edge_pixels':8*size,'fixture_internal_adjacencies':adjacent,'excluded_gutter_adjacencies':214,'fixture_full_edge_pixels':adjacent*size,'topology':topology}
def build():
 for name in C['images']:source(name)
 assert source('comparison-atlas.png').crop(C['horizontal_original_crop']).tobytes()==source('bridge-horizontal-crop-reference.png').tobytes()
 assert quant(source('comparison-atlas.png').crop(C['horizontal_original_crop']),(32,32)).tobytes()==source('bridge_horizontal.png').tobytes()
 tiles32={i:source(name) for i,name in REFS.items()};original_middle=tiles32[5];a=arr(original_middle);profile=nearest(a[:,[0,1,30,31]].astype(np.int32).sum(1)//4);a[:,:2]=profile[:,None,:];a[:,-2:]=profile[:,None,:];tiles32[5]=rgba(a)
 raws={0:quant(source('bridge_end_n.png'),(32,32)),3:quant(source('bridge_end_w.png'),(32,32))};corridors={};mappings={}
 for i in [0,3]:corridors[i]=corridor(raws[i],NAMES[i]);mappings[NAMES[i]]=corridors[i][2]
 corridors[2]=(corridors[0][0][::-1].copy(),corridors[0][1][::-1].copy(),[]);raws[2]=rgba(arr(raws[0])[::-1])
 corridors[1]=(corridors[3][0][:,::-1].copy(),corridors[3][1][:,::-1].copy(),[]);raws[1]=rgba(arr(raws[3])[:,::-1])
 masks={};adjustments={}
 for i,shore,road,middle,land,bridge in [(0,8,6,4,0,2),(1,9,7,5,1,3),(2,10,6,4,2,0),(3,11,7,5,3,1)]:
  pixels,mask,_=corridors[i];a=arr(tiles32[shore]);a[mask]=pixels[mask];masks[i]=mask
  # Rotate the selected edge to north to copy the neighboring edge reversed in depth.
  for side,neighbor in [(land,road),(bridge,middle)]:
   r=np.rot90(a,side).copy();n=np.rot90(arr(tiles32[neighbor]),side);r[:2]=n[-2:][::-1];a=np.rot90(r,-side).copy()
  tiles32[i]=rgba(a);adjustments[NAMES[i]]=changes(raws[i],tiles32[i])
 tiles={32:tiles32,16:{i:quant(im,(16,16)) for i,im in tiles32.items()}}
 for size in (32,16):
  for i,name in REFS.items():
   if i==5:continue
   old=ROOT/C['images'][name]['reused_from_repository_path'].replace('generated-32/','generated-'+str(size)+'/')
   assert Image.open(old).convert('RGBA').tobytes()==tiles[size][i].tobytes(),('context changed',size,name)
 sample,fixtures=layout();outputs={};jsons={};report={'format':'dq1editor-bridge-validation','version':1,'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},'generated_originals':2,'new_endpoints':4,'adjusted_existing_middle':1,'corridor_mappings':mappings,'adjustments':adjustments,'horizontal_middle_adjustment':changes(original_middle,tiles32[5]),'fixtures':fixtures,'checks':[],'images':[]}
 for i in [0,1,2,3]:
  outputs[f'evidence/{NAMES[i]}-raw-32.png']=raws[i];outputs[f'masks/{NAMES[i]}-generated-corridor-32.png']=Image.fromarray((masks[i]*255).astype(np.uint8)).convert('RGBA')
  diff=np.zeros((32,32,4),np.uint8);diff[np.any(arr(raws[i])!=arr(tiles32[i]),axis=2)]=[231,217,172,255];outputs[f'evidence/{NAMES[i]}-changed-pixels-32.png']=Image.fromarray(diff)
 outputs['evidence/bridge_horizontal-before-32.png']=original_middle;outputs['evidence/bridge_horizontal-before-16.png']=Image.open(ROOT/'assets/tilesets/method-comparison-r001/generated-16/source/bridge_horizontal.png').convert('RGBA')
 old16=np.array(outputs['evidence/bridge_horizontal-before-16.png']);report['old_horizontal_16_mismatched_edge_positions']=np.flatnonzero(np.any(old16[:,0]!=old16[:,-1],axis=1)).tolist()
 for size in (32,16):
  folder=f'generated-{size}';atlas=Image.new('RGBA',(4*size,4*size));entries=[]
  for i in range(14):
   im=tiles[size][i];a=np.array(im);colors={tuple(p) for p in a[:,:,:3].reshape(-1,3)};assert colors<={tuple(p) for p in PAL.tolist()} and np.all(a[:,:,3]==255)
   name=NAMES[i];path=f'{folder}/source/{name}.png';outputs[path]=im;atlas.paste(im,((i%4)*size,(i//4)*size))
   meta={'kind':'generated','path':f'source/{name}.png','derived':size==16,'conversion_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json'}
   if i<4:
    original='bridge_end_n.png' if i in [0,2] else 'bridge_end_w.png';meta.update({'original_repository_path':f'assets/tilesets/{PREFIX}/source/generated/{original}','transform':'flip_vertical' if i==2 else 'flip_horizontal' if i==1 else 'identity','shore_context_id':8+i,'prompts_repository_path':f'assets/tilesets/{PREFIX}/source/prompts.md'})
   else:meta.update({'original_repository_path':C['images'][REFS[i]]['reused_from_repository_path'],'reused_support_only':i!=5,'connection_adjusted':i==5})
   if size==16:meta['derived_from']={'tileset_id':PREFIX+'-32','tile_id':i,'size':{'width':32,'height':32}}
   entries.append({'id':i,'name':name,'note':'新規橋端部' if i<4 else '横橋の接続調整版' if i==5 else '既存配置補助','tags':['candidate','generated','bridge-end' if i<4 else 'adjusted-middle' if i==5 else 'reused-context'],'group':'ends' if i<4 else 'middle' if i<6 else 'context','source':meta,'rect':{'x':(i%4)*size,'y':(i//4)*size,'w':size,'h':size}})
   report['images'].append({'path':path,'size':[size,size],'opaque':True,'colors':len(colors),'rgba_sha256':sha(im.tobytes())})
  jsons[f'{folder}/manifest.json']={'format':'dq1editor-tileset','version':1,'tileset_id':f'{PREFIX}-{size}','name':f'橋端部4方向 / {size}px / candidate','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*4,'height':size*4,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[],'autotiles':[],'groups':[{'id':'ends','name':'橋端部4方向'},{'id':'middle','name':'橋の中間部'},{'id':'context','name':'配置用の既存素材'}],'provenance':{'method':'image-generation-to-pixels-recorded-corridor-composition-and-edge-binding','status':'candidate','user_approved':False}}
  jsons[f'{folder}/production.json']={'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':f'{PREFIX}-{size}','status':'candidate','user_approved':False,'tiles':14,'new_endpoints':4,'generated_originals':2,'adjusted_existing_middle':1,'reused_context_tiles':9,'tile_size':size,'derived':size==16,'master_collection_id':PREFIX+'-32','method':'image-generation-to-pixels-recorded-corridor-composition-and-edge-binding','dither':False,'manual_aipaint_used':False,'limitations':['静止f0、直線の岸との接続。橋下の水アニメーションは後続。','川幅は両岸を含む3/5/7マスで検証。1マスで両岸を兼ねる橋、斜め岸・角の岸は後続。','横橋中間部は今回の接続調整版を使用。旧比較版16pxとの任意混在を保証しません。','縦横の橋は異なる既存意匠。端部の反転派生は同じ模様を共有。','candidate。既存マップへ自動採用しません。']}
  jsons[f'{folder}/sample-map.json']=sample;outputs[f'{folder}/atlas.png']=atlas
  im=Image.new('RGBA',(29*size,23*size))
  for c in sample['cells']:im.paste(tiles[size][c['tile_id']],(c['x']*size,c['y']*size))
  outputs[f'{folder}/sample-map.png']=im;zoom=2 if size==32 else 3;outputs[f'evidence/sample-map-{size}-preview.png']=im.resize((im.width*zoom,im.height*zoom),Image.Resampling.NEAREST)
  report['checks'].append(validate(tiles[size],size,sample))
 return outputs,jsons,report,tiles
def boards(out,tiles):
 font=ImageFont.load_default(size=16);board=Image.new('RGB',(1000,610),'#202D36');d=ImageDraw.Draw(board)
 d.text((16,12),'Bridge endpoints / N E S W / static candidate / generated originals 2',font=font,fill='#E7D9AC')
 for row,size in enumerate([32,16]):
  y=60+row*260;d.text((16,y),f'{size}px native + nearest zoom',font=font,fill='#92A0A0')
  for i in range(6):
   x=16+i*164;im=tiles[size][i];board.paste(im.resize((128,128),Image.Resampling.NEAREST),(x,y+30));d.text((x,y+166),['north','east','south','west','middle V','middle H'][i],font=font,fill='#E7D9AC');board.paste(im,(x,y+194))
 board.save(out/'evidence/contact-sheet.png')
def run(out):
 outputs,jsons,report,tiles=build();target=out or BATCH
 for path,im in outputs.items():
  p=target/path
  if out:p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
  else:
   with Image.open(p) as saved:assert saved.size==im.size and saved.convert('RGBA').tobytes()==im.convert('RGBA').tobytes(),path
 for path,data in jsons.items():
  if out:write_json(target/path,data)
  else:assert json.loads((target/path).read_text())==data,path
 if out:boards(out,tiles);write_json(out/'evidence/pixel-validation.json',report)
 else:
  saved=json.loads((BATCH/'evidence/pixel-validation.json').read_text());saved.pop('runtime');r=dict(report);r.pop('runtime');assert r==saved
 return report
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path);args=p.parse_args();out=args.output.resolve() if args.output else None
 if out:
  if out.exists() or out==BATCH or BATCH in out.parents:p.error('--output must be NEW and outside this batch')
  out.mkdir(parents=True)
 r=run(out);print(json.dumps({'passed':True,'new_endpoints':4,'source_pngs':len(r['images']),'changed_horizontal_middle_pixels':r['horizontal_middle_adjustment']['changed_pixels'],'old_horizontal_16_edge_mismatches':r['old_horizontal_16_mismatched_edge_positions'],'checks':[{k:v for k,v in c.items() if k not in ['interfaces','topology']} for c in r['checks']]}))
