#!/usr/bin/env python3
"""Replay archived grass/swamp animation. Default verifies; --output writes NEW external dir."""
import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import PIL
sys.dont_write_bytecode=True
B=Path(__file__).resolve().parents[1];R=B.parents[2];PREFIX=B.name
C=json.loads((B/'source/conversion.json').read_text());S=R/C['static_batch']
for dep in C['dependencies']:assert hashlib.sha256((R/dep['path']).read_bytes()).hexdigest()==dep['sha256'],dep['path']
spec=importlib.util.spec_from_file_location('static_grass_swamp',S/'scripts/reproduce.py');M=importlib.util.module_from_spec(spec);spec.loader.exec_module(M)
PAL=M.PAL;quant=M.quantize;rgba=M.rgba;write=M.write_json
STATIC=json.loads((S/'evidence/pixel-validation.json').read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def arr(im):return np.array(im.convert('RGB'))
def water(a):return np.any(np.all(a[...,None,:]==PAL[C['water_palette_indices']],axis=-1),axis=-1)
def source(key):
 d=C['images'][key];p=B/d['path'];assert sha(p.read_bytes())==d['sha256'];im=Image.open(p).convert('RGBA');assert list(im.size)==d['size']
 if 'reused_from_repository_path' in d:assert p.read_bytes()==(R/d['reused_from_repository_path']).read_bytes()
 return im

def warp(im,mask):
 a=arr(im)
 for w in next(x for x in STATIC['adjustments'] if x['mask']==mask)['warps']:
  k=['north','east','south','west'].index(w['edge']);r=np.rot90(a,k).copy();d=w['depth'];r[d]=r[d][w['source_x_for_target']];a=np.rot90(r,-k).copy()
 return rgba(a)
def delta(before,after):
 a,b=arr(before),arr(after);coords=np.argwhere(np.any(a!=b,axis=2));return {'changed_pixels':len(coords),'pixels':[{'x':int(x),'y':int(y),'before':a[y,x].tolist(),'after':b[y,x].tolist()} for y,x in coords]}
def tileid(m,f):return m if f==0 or m in [0,16] else (44+f if m==15 else 16+(f-1)*14+m)
def name(m,f):return M.NAMES[m]+(f'_frame_{f:02d}' if f else '')
def basins(m):
 if m==15:canon,turn=15,0
 else:
  canon,turn=next((c,d//90) for c in [1,3,7,5] for d in M.C['rotations_clockwise'][str(c)] if M.rotate_mask(c,d//90)==m)
 result=[]
 for poly in M.C['mask']['basin_polygons_xy32'][str(canon)]:
  im=Image.new('1',(32,32));ImageDraw.Draw(im).polygon([tuple(p) for p in poly],fill=1);result.append(np.rot90(np.array(im),-turn))
 return result

def check_edges(frames,size,sample):
 arrays={f:{m:np.array(im) for m,im in frames[f].items()} for f in range(3)};pairs=grass=count=0;cells={(c['x'],c['y']):c['tile_id'] for c in sample['cells']}
 for f in range(3):
  a=arrays[f]
  for m in range(16):
   for bits,p,q in [(3,a[m][0],a[16][-1]),(6,a[m][:,-1],a[16][:,0]),(12,a[m][-1],a[16][0]),(9,a[m][:,0],a[16][:,-1])]:
    if not m&bits:assert np.array_equal(p,q);grass+=1
  for g in range(3):
   b=arrays[g]
   for m in range(16):
    for n in range(16):
     for valid,p,q in [((bool(m&2),bool(m&4))==(bool(n&1),bool(n&8)),a[m][:,-1],b[n][:,0]),((bool(m&8),bool(m&4))==(bool(n&1),bool(n&2)),a[m][-1],b[n][0])]:
      if valid:assert np.array_equal(p,q),(size,f,g,m,n);pairs+=1
   for (x,y),m in cells.items():
    for dx,dy in [(1,0),(0,1)]:
     if (x+dx,y+dy) in cells:
      n=cells[x+dx,y+dy];p,q=(a[m][:,-1],b[n][:,0]) if dx else (a[m][-1],b[n][0]);assert np.array_equal(p,q);count+=1
 assert pairs==1152 and grass==48 and count==7398
 return {'size':size,'phase_pairs':9,'compatible_oriented_pairs':pairs,'grass_b_pairs':grass,'sample_adjacencies_all_phase_pairs':count,'compared_full_edge_pixels':size*(pairs+grass+count)}

def build():
 M.run(None)
 for key in C['images']:source(key)
 assert (B/'palette.json').read_bytes()==(S/'palette.json').read_bytes()
 base={size:{m:Image.open(S/f'generated-{size}/source/{M.NAMES[m]}.png').convert('RGBA') for m in range(17)} for size in [32,16]}
 masks={size:{m:np.array(Image.open(S/f'masks/{M.NAMES[m]}-editable-{size}.png'))>0 for m in range(17)} for size in [32,16]}
 frames={32:{f:dict(base[32]) for f in range(3)}};out={};js={};adjustments=[]
 for m in [1,3,7,5,15]:
  for f in [1,2]:
   key=f'full-swamp-f{f}-32' if m==15 else C['selected'][f'{m}:{f}'];raw=source(key) if m==15 else quant(source(key),(32,32));aligned=raw if m==15 else warp(raw,m)
   accepted=masks[32][m]&water(arr(aligned));a=arr(base[32][m]);a[accepted]=arr(aligned)[accepted];composed=rgba(a)
   adjustments.append({'canonical_mask':m,'phase':f,'image':key,'accepted_pixels':int(accepted.sum()),'rejected_nonwater_pixels_in_mask':int((masks[32][m]&~accepted).sum()),'raw_to_composed':delta(raw,composed),'f0_to_composed':delta(base[32][m],composed)})
   out[f'evidence/mask{m:02d}-f{f}-raw32.png']=raw;out[f'evidence/mask{m:02d}-f{f}-aligned32.png']=aligned;out[f'masks/mask{m:02d}-f{f}-accepted32.png']=Image.fromarray(accepted.astype(np.uint8)*255)
   d=np.zeros((32,32,4),np.uint8);d[np.any(a!=arr(base[32][m]),axis=2)]=[231,217,172,255];out[f'evidence/mask{m:02d}-f{f}-delta32.png']=Image.fromarray(d)
   for degrees in ([0] if m==15 else M.C['rotations_clockwise'][str(m)]):frames[32][f][M.rotate_mask(m,degrees//90)]=rgba(np.rot90(a,-degrees//90))
 frames[16]={f:{m:quant(im,(16,16)) for m,im in frames[32][f].items()} for f in range(3)}
 sample=json.loads((S/'generated-32/sample-map.json').read_text());sample['note']='草／沼の四隅指定による手動配置と15ループの閲覧用。静止f0の配置を保持。gameplayへの採用なし。'
 report={'format':'dq1editor-grass-swamp-animation-validation','version':1,'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},'generated_calls':11,'selected_generated_images':8,'frames_per_loop':3,'duration_ms':C['duration_ms'],'cycle_ms':sum(C['duration_ms']),'adjustments':adjustments,'images':[],'topology':[],'temporal':[],'edges':[]};samples={}
 rule=json.loads((S/'corner-layout-rule.json').read_text());rule['animation_base_ids']=list(range(1,16));rule['phase_ids']={str(m):[tileid(m,f) for f in range(3)] for m in range(1,16)};js['corner-layout-rule.json']=rule
 js['source/sample-vertices.json']=json.loads((S/'source/sample-vertices.json').read_text())
 for size in [32,16]:
  for m in range(17):
   assert frames[size][0][m].tobytes()==base[size][m].tobytes(),('f0 preservation',size,m)
   for kind,a in [('editable',masks[size][m]),('fixed',~masks[size][m])]:out[f'masks/{M.NAMES[m]}-{kind}-{size}.png']=Image.fromarray(a.astype(np.uint8)*255)
  for m in range(1,16):
   ims=[frames[size][f][m] for f in range(3)];arrays=[np.array(im) for im in ims];mask=masks[size][m]
   assert len({im.tobytes() for im in ims})==3,('phase collapse',size,m)
   for f,a in enumerate(arrays):
    assert np.array_equal(a[~mask],arrays[0][~mask]),('fixed pixels',size,m,f)
    assert np.array_equal(a[~water(arr(ims[0]))],arrays[0][~water(arr(ims[0]))]),('soil/reeds',size,m,f)
   ds=[int(np.any(arrays[f]!=arrays[(f+1)%3],axis=2).sum()) for f in range(3)];union=np.logical_or.reduce([np.any(a!=arrays[0],axis=2) for a in arrays]);bc=[]
   for region in basins(m):
    if size==16:region=region.reshape(16,2,16,2).any(axis=(1,3))
    bc.append(int((region&union).sum()))
   assert all(bc),('pool has no motion',size,m,bc)
   report['temporal'].append({'size':size,'corner_mask':m,'unique_frames':3,'editable_pixels':int(mask.sum()),'fixed_pixels':int((~mask).sum()),'fixed_region_changes':0,'soil_reed_changes':0,'edge_changes':0,'transition_changed_pixels_f0_f1_f2_f0':ds,'wrap_to_largest_internal_ratio':round(ds[2]/max(ds[:2]),3),'maximum_channel_step':max(int(np.abs(arrays[f][:,:,:3].astype(int)-arrays[(f+1)%3][:,:,:3].astype(int)).max()) for f in range(3)),'changed_pixels_by_pool':bc})
  folder=f'generated-{size}';cid=PREFIX+f'-{size}';atlas=Image.new('RGBA',(8*size,6*size));entries=[]
  for m,f in sorted([(m,0) for m in range(17)]+[(m,f) for f in [1,2] for m in range(1,16)],key=lambda mf:tileid(*mf)):
   ident=tileid(m,f);im=frames[size][f][m];a=np.array(im);colors={tuple(p) for p in a[:,:,:3].reshape(-1,3)};assert colors<={tuple(p) for p in PAL.tolist()} and np.all(a[:,:,3]==255);n=name(m,f);out[f'{folder}/source/{n}.png']=im;atlas.paste(im,((ident%8)*size,(ident//8)*size));report['topology'].append(M.topology(im,m if m!=16 else 0))
   meta={'kind':'generated','path':f'source/{n}.png','corner_mask':m if m!=16 else 0,'frame':f,'derived':size==16,'conversion_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json','editable_mask_repository_path':f'assets/tilesets/{PREFIX}/masks/{M.NAMES[m]}-editable-{size}.png','fixed_mask_repository_path':f'assets/tilesets/{PREFIX}/masks/{M.NAMES[m]}-fixed-{size}.png'}
   if f==0:meta['reused_from_repository_path']=f'{C["static_batch"]}/{folder}/source/{M.NAMES[m]}.png'
   elif m==15:meta.update(original_repository_path=C['images'][f'full-swamp-f{f}-32']['reused_from_repository_path'],connection_adjusted_existing=True)
   else:
    canon,deg=next((c,d) for c in [1,3,7,5] for d in M.C['rotations_clockwise'][str(c)] if M.rotate_mask(c,d//90)==m);meta.update(canonical_corner_mask=canon,clockwise_degrees=deg,original_repository_path=f'assets/tilesets/{PREFIX}/'+C['images'][C['selected'][f'{canon}:{f}']]['path'])
   if size==16:meta['derived_from']={'tileset_id':PREFIX+'-32','tile_id':ident,'size':{'width':32,'height':32}}
   entries.append({'id':ident,'name':n,'note':f'草／沼 mask{m:02d} / f{f}','tags':['candidate','generated','grass-swamp-animation'],'group':'boundary' if 0<m<15 else 'context','source':meta,'rect':{'x':(ident%8)*size,'y':(ident//8)*size,'w':size,'h':size}});report['images'].append({'path':f'{folder}/source/{n}.png','opaque':True,'size':[size,size],'colors':len(colors),'rgba_sha256':sha(im.tobytes())})
  animations=[{'id':f'grass-swamp-{m:02d}','frames':[tileid(m,f) for f in range(3)],'durations_ms':C['duration_ms'],'loop':True} for m in range(1,16)]
  js[f'{folder}/manifest.json']={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'草／沼15ループ / {size}px / candidate','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':8*size,'height':6*size,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':animations,'autotiles':[],'groups':[{'id':'boundary','name':'草／沼境界アニメーション'},{'id':'context','name':'全面沼と草地'}],'provenance':{'method':'image-generation-to-pixels-static-water-mask-and-recorded-warp','status':'candidate','user_approved':False,'static_f0_pixel_preserved':True,'placement':'manual shared corner labels'}}
  js[f'{folder}/production.json']={'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':cid,'status':'candidate','user_approved':False,'tiles':47,'new_boundary_frames':28,'connection_adjusted_existing_frames':2,'reused_static_frames':17,'logical_shapes':17,'animations':15,'tile_size':size,'derived':size==16,'master_collection_id':PREFIX+'-32','method':'image-generation-to-pixels-static-water-mask-and-recorded-warp','dither':False,'manual_aipaint_used':False,'pipeline':['eleven generated images; eight selected','BOX32 nearest shared16 colors','recorded static warp mappings','water-color gate inside unchanged archived editable32 mask','canonical rotation; static f0 retained','full-swamp phases reused inside static mask']+(['complete composed32 BOX16 and same palette'] if size==16 else []),'limitations':['四隅指定の手動配置。既存N/E/S/W自動ブラシとは別方式です。','同じ模様・位相が反復します。','16pxの小領域は1〜数画素の控えめな変化です。','全面沼は接続調整版です。元の沼アニメーションとの混在辺は保証しません。','candidate。既存マップへの適用は別工程です。']}
  js[f'{folder}/sample-map.json']=sample;out[f'{folder}/atlas.png']=atlas;samples[size]=[]
  for f in range(3):
   sim=Image.new('RGBA',(24*size,18*size))
   for c in sample['cells']:sim.paste(frames[size][f][c['tile_id']],(c['x']*size,c['y']*size))
   samples[size].append(sim);out[f'evidence/sample-map-{size}-f{f}.png']=sim
  out[f'{folder}/sample-map.png']=samples[size][0];report['edges'].append(check_edges(frames[size],size,sample))
 return out,js,report,frames,samples

def indexed(im):
 a=arr(im);idx=((a.astype(np.int32)[...,None,:]-PAL)**2).sum(-1).argmin(-1).astype(np.uint8);assert np.array_equal(PAL[idx].astype(np.uint8),a);im=Image.fromarray(idx).convert('P');im.putpalette(PAL.flatten().tolist()+[0]*(768-PAL.size));return im

def canonical_board(frames,size,phase):
 im=Image.new('RGB',(1020,260),'#202D36');d=ImageDraw.Draw(im);font=ImageFont.load_default(size=16)
 d.text((10,8),f'{size}px / mask1 3 7 5 15 / 300ms x3 / candidate',font=font,fill='#E7D9AC')
 for col,m in enumerate([1,3,7,5,15]):
  x=10+col*204;d.text((x,32),f'mask {m}',font=font,fill='#92A0A0');im.paste(frames[size][phase][m].resize((192,192),Image.Resampling.NEAREST),(x,58))
 # Board labels use antialiasing; quantize board into shared palette for deterministic GIF.
 return quant(im,im.size)

def boards(out,frames,samples):
 font=ImageFont.load_default(size=16);board=Image.new('RGB',(1120,960),'#142022');d=ImageDraw.Draw(board);d.text((12,8),'Grass/swamp / static f0 + generated f1 f2 / 300ms each / candidate',font=font,fill='#E7D9AC')
 for row,m in enumerate([1,3,7,5,15]):
  y=50+row*180
  for size,left in [(32,12),(16,572)]:
   for f in range(3):
    x=left+f*180;im=frames[size][f][m];d.text((x,y-20),f'{size}px mask{m} f{f}',font=font,fill='#92A0A0');board.paste(im.resize((128,128),Image.Resampling.NEAREST),(x,y));board.paste(im,(x,y+132))
 board.save(out/'evidence/contact-sheet.png')
 for size in [32,16]:
  canonical=[indexed(canonical_board(frames,size,f)) for f in range(3)];canonical[0].save(out/f'evidence/canonical-loops-{size}.gif',save_all=True,append_images=canonical[1:],duration=C['duration_ms'],loop=0,disposal=2,optimize=False)
  scale=2 if size==32 else 3;ims=[indexed(im.resize((im.width*scale,im.height*scale),Image.Resampling.NEAREST)) for im in samples[size]];ims[0].save(out/f'evidence/sample-map-{size}-loop.gif',save_all=True,append_images=ims[1:],duration=C['duration_ms'],loop=0,disposal=2,optimize=False)

def run(out):
 images,jsons,report,frames,samples=build();target=out or B
 for path,im in images.items():
  p=target/path
  if out:p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
  else:
   with Image.open(p) as saved:assert saved.size==im.size and saved.convert('RGBA').tobytes()==im.convert('RGBA').tobytes(),path
 for path,data in jsons.items():
  if out:write(target/path,data)
  else:assert json.loads((target/path).read_text())==data,path
 if out:boards(out,frames,samples);write(out/'evidence/pixel-validation.json',report)
 else:
  old=json.loads((B/'evidence/pixel-validation.json').read_text());old.pop('runtime');now=dict(report);now.pop('runtime');assert old==now
 for size in [32,16]:
  scale=2 if size==32 else 3
  with Image.open(target/f'evidence/sample-map-{size}-loop.gif') as gif:
   assert gif.n_frames==3 and gif.info['loop']==0
   for f in range(3):gif.seek(f);assert gif.info['duration']==C['duration_ms'][f];assert gif.convert('RGB').tobytes()==samples[size][f].resize(gif.size,Image.Resampling.NEAREST).convert('RGB').tobytes()
 for size in [32,16]:
  with Image.open(target/f'evidence/canonical-loops-{size}.gif') as gif:
   assert gif.n_frames==3 and gif.info['loop']==0
   for f in range(3):gif.seek(f);assert gif.info['duration']==300;assert gif.convert('RGB').tobytes()==canonical_board(frames,size,f).convert('RGB').tobytes()
 return report
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path);args=p.parse_args();out=args.output.resolve() if args.output else None
 if out:
  if out.exists() or out==B or B in out.parents:p.error('--output must be NEW outside batch')
  out.mkdir(parents=True)
 r=run(out);print(json.dumps({'passed':True,'source_pngs':len(r['images']),'loops_per_size':15,'topology_checks':len(r['topology']),'temporal_checks':len(r['temporal']),'edges':r['edges']}))
