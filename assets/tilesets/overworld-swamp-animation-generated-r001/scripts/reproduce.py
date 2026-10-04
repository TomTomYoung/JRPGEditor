#!/usr/bin/env python3
"""Read-only replay of the archived swamp animation. --output writes a NEW external directory.
Python3.10+, Pillow10.1+, NumPy. Image generation/network are not used on replay.
"""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
import PIL
from PIL import Image,ImageDraw,ImageFont
BATCH=Path(__file__).resolve().parents[1];ROOT=BATCH.parents[2];PREFIX=BATCH.name
C=json.loads((BATCH/'source/conversion.json').read_text())
PAL=np.array([list(bytes.fromhex(c[1:])) for c in json.loads((BATCH/'palette.json').read_text())['colors']],dtype=np.int32)
NAMES=['swamp','swamp_frame_01','swamp_frame_02']
def sha(b):return hashlib.sha256(b).hexdigest()
def arr(im):return np.array(im.convert('RGB'))
def rgba(a):return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def near(a):return PAL[((a.astype(np.int32)[...,None,:]-PAL)**2).sum(-1).argmin(-1)].astype(np.uint8)
def quant(im,size):return rgba(near(np.array(im.convert('RGB').resize(size,Image.Resampling.BOX))))
def water(a):return np.any(np.all(a[...,None,:]==PAL[C['mask']['water_palette_indices']],axis=-1),axis=-1)
def write_json(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def source(name):
 x=C['images'][name];p=BATCH/'source'/x['path'];assert sha(p.read_bytes())==x['sha256'],name
 im=Image.open(p).convert('RGBA');assert list(im.size)==x['size'],name
 if 'reused_from_repository_path' in x:assert p.read_bytes()==(ROOT/x['reused_from_repository_path']).read_bytes()
 return im
def f0_from_original():
 a=arr(quant(source('swamp-f0-original.png'),(32,32))).astype(np.int32)
 for i in range(2):v=near((a[:,i]+a[:,31-i])//2);a[:,i]=a[:,31-i]=v
 for i in range(2):v=near((a[i]+a[31-i])//2);a[i]=a[31-i]=v
 return rgba(a)
def mask_for(base32,base16):
 basins=[]
 for polygon in C['mask']['basin_polygons_xy32']:
  im=Image.new('1',(32,32));ImageDraw.Draw(im).polygon([tuple(p) for p in polygon],fill=1);basins.append(np.array(im))
 region=np.logical_or.reduce(basins);m16=region.reshape(16,2,16,2).all(axis=(1,3))&water(arr(base16));m16[[0,15]]=False;m16[:,[0,15]]=False
 assert [[int(x),int(y)] for y,x in np.argwhere(m16)]==C['mask']['active_cells_xy16']
 m32=np.repeat(np.repeat(m16,2,0),2,1)&water(arr(base32))
 assert np.array_equal(m32.reshape(16,2,16,2).any(axis=(1,3)),m16)
 return {32:m32,16:m16},basins
def changed(a,b):
 a=arr(a);b=arr(b);coords=np.argwhere(np.any(a!=b,axis=2))
 return {'changed_pixels':len(coords),'pixels':[{'x':int(x),'y':int(y),'before':a[y,x].tolist(),'after':b[y,x].tolist()} for y,x in coords]}
def build():
 for name in C['images']:source(name)
 base32=source('swamp-f0-32.png');base16=source('swamp-f0-16.png')
 assert f0_from_original().tobytes()==base32.tobytes(),'f0 original replay'
 assert quant(base32,(16,16)).tobytes()==base16.tobytes(),'f0 BOX16 replay'
 masks,basins=mask_for(base32,base16);tiles={32:[base32],16:[base16]};outputs={};records=[]
 for f in [1,2]:
  raw=quant(source(f'swamp-f{f}.png').crop(C['images'][f'swamp-f{f}.png']['crop']),(32,32));a=arr(base32);allowed=masks[32]&water(arr(raw));a[allowed]=arr(raw)[allowed];im=rgba(a)
  tiles[32].append(im);tiles[16].append(quant(im,(16,16)))
  outputs[f'evidence/swamp-f{f}-raw-32.png']=raw
  outputs[f'masks/swamp-f{f}-accepted-generated-pixels-32.png']=Image.fromarray(allowed.astype(np.uint8)*255)
  correction=changed(raw,im);delta=changed(base32,im)
  records.append({'frame':f,'accepted_generated_pixels':int(allowed.sum()),'rejected_nonwater_pixels_inside_mask':int((masks[32]&~allowed).sum()),'raw_to_composed':correction,'f0_to_composed':delta})
  diff=np.zeros((32,32,4),np.uint8);diff[np.any(arr(base32)!=a,axis=2)]=[231,217,172,255];outputs[f'evidence/swamp-f{f}-changed-pixels-32.png']=Image.fromarray(diff)
 sample={'format':'dq1editor-tileset-preview','version':1,'width':9,'height':7,'cells':[{'x':x,'y':y,'tile_id':0} for y in range(7) for x in range(9)],'note':'閲覧専用の沼反復配置。論理ID0を同じ位相で再生。異種地形境界・通行判定・既存マップへの適用は行いません。'}
 report={'format':'dq1editor-swamp-animation-validation','version':1,'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},'generated_originals':2,'new_frames_per_size':2,'reused_f0_per_size':1,'duration_ms':C['duration_ms'],'cycle_ms':sum(C['duration_ms']),'adjustments':records,'temporal':[],'edges':[],'images':[]};jsons={};samples={}
 for size in [32,16]:
  ims=tiles[size];arrays=[np.array(im) for im in ims];base=arrays[0];mask=masks[size];fixed_nonwater=~water(base[:,:,:3]);deltas=[];max_diff=[]
  assert len({sha(im.tobytes()) for im in ims})==3
  for f,a in enumerate(arrays):
   assert np.array_equal(a[~mask],base[~mask]),('fixed region changed',size,f)
   assert np.array_equal(a[fixed_nonwater],base[fixed_nonwater]),('soil or vegetation changed',size,f)
   assert np.array_equal(a[0],base[0]) and np.array_equal(a[-1],base[-1]) and np.array_equal(a[:,0],base[:,0]) and np.array_equal(a[:,-1],base[:,-1])
   delta=np.any(a!=arrays[(f+1)%3],axis=2);deltas.append(int(delta.sum()));assert deltas[-1]>0
   max_diff.append(int(np.abs(a[:,:,:3].astype(int)-arrays[(f+1)%3][:,:,:3].astype(int)).max()))
  union=np.any(np.stack([a!=base for a in arrays]),axis=(0,3));by_basin=[]
  for region in basins:
   if size==16:region=region.reshape(16,2,16,2).any(axis=(1,3))
   by_basin.append(int((region&union).sum()))
  assert all(n>0 for n in by_basin),('a pool lost all animation',size,by_basin)
  report['temporal'].append({'size':size,'unique_frames':3,'editable_pixels':int(mask.sum()),'fixed_pixels':int((~mask).sum()),'fixed_soil_vegetation_pixels':int(fixed_nonwater.sum()),'fixed_region_changes':0,'soil_vegetation_changes':0,'edge_changes':0,'transition_changed_pixels_f0_f1_f2_f0':deltas,'maximum_channel_step':max_diff,'wrap_to_largest_internal_ratio':round(deltas[-1]/max(deltas[:-1]),3),'changed_pixels_across_loop_by_basin_nw_e_s':by_basin})
  n=0
  for f,a in enumerate(arrays):
   for g,b in enumerate(arrays):
    assert np.array_equal(a[:,-1],b[:,0]) and np.array_equal(a[-1],b[0]),('phase edge',size,f,g);n+=2*size
  fixture=(8*7+9*6)*size*3
  for f,a in enumerate(arrays):assert np.array_equal(a[:,-1],a[:,0]) and np.array_equal(a[-1],a[0])
  report['edges'].append({'size':size,'phase_pairs':9,'full_edge_pixel_comparisons':n,'sample_adjacencies_per_phase':110,'sample_phases':3,'sample_edge_pixel_comparisons':fixture})
  outputs[f'masks/swamp-editable-{size}.png']=Image.fromarray(mask.astype(np.uint8)*255)
  folder=f'generated-{size}';cid=f'{PREFIX}-{size}';atlas=Image.new('RGBA',(size*3,size));entries=[]
  for f,im in enumerate(ims):
   colors={tuple(p) for p in arr(im).reshape(-1,3)};assert colors<={tuple(p) for p in PAL.tolist()} and np.all(np.array(im)[:,:,3]==255)
   name=NAMES[f];path=f'{folder}/source/{name}.png';outputs[path]=im;atlas.paste(im,(f*size,0))
   original=f'assets/tilesets/{PREFIX}/source/'+('reference/swamp-f0-original.png' if f==0 else f'generated/swamp-f{f}.png')
   meta={'kind':'generated','path':f'source/{name}.png','derived':size==16,'frame':f,'original_repository_path':original,'conversion_repository_path':f'assets/tilesets/{PREFIX}/source/conversion.json','prompts_repository_path':f'assets/tilesets/{PREFIX}/source/prompts.md','editable_mask_repository_path':f'assets/tilesets/{PREFIX}/masks/swamp-editable-{size}.png'}
   if f==0:meta['reused_from_repository_path']=f'{C["static_batch"]}/generated-{size}/source/swamp.png'
   if size==16:meta['derived_from']={'tileset_id':PREFIX+'-32','tile_id':f,'size':{'width':32,'height':32}}
   entries.append({'id':f,'name':name,'note':f'沼 / f{f}'+(' / 既存静止画' if f==0 else ' / 追加位相'),'tags':['candidate','generated','swamp-animation'],'group':'swamp','source':meta,'rect':{'x':f*size,'y':0,'w':size,'h':size}})
   report['images'].append({'path':path,'size':[size,size],'colors':len(colors),'opaque':True,'rgba_sha256':sha(im.tobytes())})
  jsons[f'{folder}/manifest.json']={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'沼3フレーム / {size}px / candidate','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*3,'height':size,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[{'id':'generated-swamp','frames':[0,1,2],'durations_ms':C['duration_ms'],'loop':True}],'autotiles':[],'groups':[{'id':'swamp','name':'沼アニメーション'}],'provenance':{'method':'image-generation-to-pixels-and-fixed-soil-water-mask','status':'candidate','user_approved':False,'static_f0_pixel_preserved':True}}
  jsons[f'{folder}/production.json']={'format':'dq1editor-content-batch','version':1,'batch':PREFIX,'collection_id':cid,'status':'candidate','user_approved':False,'tiles':3,'new_frames':2,'reused_static_frames':1,'tile_size':size,'derived':size==16,'master_collection_id':PREFIX+'-32','method':'image-generation-to-pixels-and-fixed-soil-water-mask','dither':False,'manual_aipaint_used':False,'pipeline':['two built-in edits of archived f0','full-image BOX32 and shared16 palette','recorded water-only mask; archived f0 elsewhere']+(['complete32 BOX16 and same palette'] if size==16 else []),'limitations':['固定16色の暗い沼。波紋の変化は小さく、色調と地形の判別は既存f0を引き継ぎます。','生成原画の変化すべては採用せず、記録した水面マスク内の水色だけを使用します。','同じ模様・位相が反復します。ランダム位相・沼と草地の境界は後続。','candidate。既存マップへ自動採用しません。']}
  jsons[f'{folder}/sample-map.json']=sample;outputs[f'{folder}/atlas.png']=atlas;samples[size]=[]
  for f,im in enumerate(ims):
   sim=Image.new('RGBA',(9*size,7*size))
   for cell in sample['cells']:sim.paste(im,(cell['x']*size,cell['y']*size))
   samples[size].append(sim);outputs[f'evidence/sample-map-{size}-f{f}.png']=sim
  outputs[f'{folder}/sample-map.png']=samples[size][0]
 return outputs,jsons,report,tiles,samples
def indexed(im):
 a=arr(im);idx=((a.astype(np.int32)[...,None,:]-PAL)**2).sum(-1).argmin(-1).astype(np.uint8);assert np.array_equal(PAL[idx].astype(np.uint8),a)
 out=Image.fromarray(idx).convert('P');out.putpalette(PAL.flatten().tolist()+[0]*(768-PAL.size));return out
def gif_frames(samples,size):
 scale=2 if size==32 else 4
 return [indexed(im.resize((im.width*scale,im.height*scale),Image.Resampling.NEAREST)) for im in samples[size]]
def boards(out,tiles,samples):
 board=Image.new('RGB',(780,640),'#202D36');d=ImageDraw.Draw(board);font=ImageFont.load_default(size=16)
 d.text((12,12),'Swamp / f0 preserved + generated f1 f2 / 300ms each / candidate',font=font,fill='#E7D9AC')
 for row,size in enumerate([32,16]):
  for f,im in enumerate(tiles[size]):
   x=12+f*256;y=48+row*296;d.text((x,y),f'{size}px / f{f}',font=font,fill='#92A0A0');board.paste(im.resize((208,208),Image.Resampling.NEAREST),(x,y+26));board.paste(im,(x,y+240))
 board.save(out/'evidence/contact-sheet.png')
 for size in [32,16]:
  fs=gif_frames(samples,size);fs[0].save(out/f'evidence/sample-map-{size}-loop.gif',save_all=True,append_images=fs[1:],duration=C['duration_ms'],loop=0,disposal=2,optimize=False)
def run(out):
 outputs,jsons,report,tiles,samples=build();target=out or BATCH
 for path,im in outputs.items():
  p=target/path
  if out:p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
  else:
   with Image.open(p) as saved:assert saved.size==im.size and saved.convert('RGBA').tobytes()==im.convert('RGBA').tobytes(),path
 for path,data in jsons.items():
  if out:write_json(target/path,data)
  else:assert json.loads((target/path).read_text())==data,path
 if out:boards(out,tiles,samples);write_json(out/'evidence/pixel-validation.json',report)
 else:
  saved=json.loads((BATCH/'evidence/pixel-validation.json').read_text());saved.pop('runtime');current=dict(report);current.pop('runtime');assert saved==current
 for size in [32,16]:
  expected=gif_frames(samples,size)
  with Image.open(target/f'evidence/sample-map-{size}-loop.gif') as gif:
   assert gif.n_frames==3 and gif.info['loop']==0
   for f in range(3):gif.seek(f);assert gif.info['duration']==C['duration_ms'][f];assert gif.convert('RGB').tobytes()==expected[f].convert('RGB').tobytes(),('gif',size,f)
 return report
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path);args=p.parse_args();out=args.output.resolve() if args.output else None
 if out:
  if out.exists() or out==BATCH or BATCH in out.parents:p.error('--output must be NEW and outside the batch')
  out.mkdir(parents=True)
 r=run(out);print(json.dumps({'passed':True,'source_pngs':len(r['images']),'temporal':r['temporal'],'edges':r['edges']}))
