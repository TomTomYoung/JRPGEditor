#!/usr/bin/env python3
"""Dungeon floor byte reuse + generated crack and wear; fixed outer edges, deterministic static candidate. --check is read-only."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,argparse,tempfile,shutil
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=json.loads((B/'source/conversion.json').read_text());PALETTES={int(size):np.array([tuple(bytes.fromhex(c[1:])) for c in colors],np.int32) for size,colors in C['palettes'].items()}
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def quant(a,size=32):
 PAL=PALETTES[size]
 ix=((a[:,:,None].astype(float)-PAL)**2).sum(3).argmin(2)
 return Image.fromarray(np.dstack([PAL[ix].astype(np.uint8),np.full(ix.shape,255,np.uint8)]))
def build(out):
 ims={};data={};files=[];frames=[];changes=[];dependencies={};stats=[];edge_checks=0;adjacency_pixels=0
 reference=R/C['reference_repository_path'];assert sha(reference)==C['reuse_sha256'][C['reference_repository_path']];ims['source/reference-dungeon-floor-32.png']=Image.open(reference).resize((512,512),Image.Resampling.NEAREST)
 for name in ['dungeon_floor_worn']:
  spec=C['sources'][name];p=B/spec['path'];assert sha(p)==spec['sha256'];im=Image.open(p).convert('RGB');assert list(im.size)==spec['dimensions']
  a=np.array(im.crop(spec['crop']).resize((32,32),Image.Resampling.BOX)).astype(float)
  tile=quant(a);ims[f'evidence/before-edge-lock-{name}-32.png']=tile;frames.append(tile)
 for size in [32,16]:
  PAL=PALETTES[size];folder=f'generated-{size}';cid=f'dungeon-floor-variation-generated-r001-{size}';origin=R/f'assets/tilesets/dungeon-generated-r001/generated-{size}/source';fs=[]
  for name in ['dungeon_floor','dungeon_floor_variant']:
   p=origin/f'{name}.png';assert sha(p)==C['reuse_sha256'][str(p.relative_to(R))];dependencies[str(p.relative_to(R))]=sha(p);fs.append(Image.open(p).convert('RGBA'))
  base=np.array(fs[0]);border=C['border_pixels'][str(size)];mask=np.zeros((size,size),bool);mask[:border]=True;mask[-border:]=True;mask[:,:border]=True;mask[:,-border:]=True
  for index,name in enumerate(['dungeon_floor_worn']):
   im=frames[index] if size==32 else quant(np.array(locked32[index].resize((16,16),Image.Resampling.BOX))[:,:,:3],16);a=np.array(im);b=a.copy();b[mask]=base[mask];ys,xs=np.where(np.any(a!=b,axis=2));changes.append(dict(size=size,name=name,changes=[dict(x=int(x),y=int(y),before=a[y,x].tolist(),after=b[y,x].tolist()) for y,x in zip(ys,xs)]));fs.append(Image.fromarray(b))
   ims[f'source/border-mask-{size}.png']=Image.fromarray((mask*255).astype(np.uint8))
   assert np.array_equal(b[mask],base[mask]);assert np.all(b[:,:,3]==255)
  if size==32:locked32=fs[2:]
  arrays=[np.array(im) for im in fs];distinct=len({a.tobytes() for a in arrays});assert distinct==3
  atlas=Image.new('RGBA',(size*3,size));tiles=[]
  for i,(name,im) in enumerate(zip(['dungeon_floor','dungeon_floor_variant','dungeon_floor_worn'],fs)):
   a=arrays[i];assert set(map(tuple,a.reshape(-1,4)[:,:3])).issubset(set(map(tuple,PAL)));assert np.all(a[:,:,3]==255)
   path=f'{folder}/source/{name}.png';atlas.paste(im,(i*size,0))
   if i<2:
    q=out/path;q.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(origin/f'{name}.png',q);files.append(path);source=dict(kind='reused',path=f'source/{name}.png',original_repository_path=str((origin/f'{name}.png').relative_to(R)))
   else:
    ims[path]=im;source=dict(kind='generated',path=f'source/{name}.png',derived=size==16,original_repository_path=f'assets/tilesets/dungeon-floor-variation-generated-r001/source/{name}.png',conversion_repository_path='assets/tilesets/dungeon-floor-variation-generated-r001/source/conversion.json',prompts_repository_path='assets/tilesets/dungeon-floor-variation-generated-r001/source/prompts.md',reference_repository_path='assets/tilesets/dungeon-floor-variation-generated-r001/source/reference-dungeon-floor-32.png')
   tiles.append(dict(id=i,name=name,note=['既存床 / byte reuse','既存床差分 / byte reuse','割れ目と摩耗 / candidate'][i],group='dungeon',tags=['candidate','dungeon','static','reused' if i<2 else 'generated'],rect=dict(x=i*size,y=0,w=size,h=size),source=source))
   non_remap=any(len(np.unique(a[(arrays[0]==color).all(axis=2)],axis=0))>1 for color in np.unique(arrays[0].reshape(-1,4),axis=0)) if i else False
   if i>=2:assert non_remap and np.any(a[~mask]!=arrays[0][~mask])
   stat=dict(size=size,id=i,name=name,not_global_color_remap=non_remap,protected_pixels=int(mask.sum()),protected_mismatches=int(np.any(a[mask]!=arrays[0][mask],axis=1).sum()),colors=len(np.unique(a.reshape(-1,4),axis=0)),rgba_sha256=hashlib.sha256(a.tobytes()).hexdigest(),changed_from_a=int(np.any(a!=arrays[0],axis=2).sum()),byte_reused=i<2);stats.append(stat)
   repeat=Image.new('RGBA',(size*3,size*3))
   for y in range(3):
    for x in range(3):repeat.paste(im,(x*size,y*size))
   ims[f'evidence/repeat-{size}-{name}.png']=repeat.resize((384,384),Image.Resampling.NEAREST)
  for a in arrays:
   for b in arrays:
    assert np.array_equal(a[0],b[-1]);assert np.array_equal(a[:,-1],b[:,0]);edge_checks+=2*size
  ims[f'{folder}/atlas.png']=atlas;ims[f'evidence/atlas-{size}-preview.png']=atlas.resize((768,256),Image.Resampling.NEAREST)
  cells=[];sample=Image.new('RGBA',(size*24,size*18))
  for y in range(18):
   for x in range(24):
    i=(x//8) if y<6 else ((x//2+y//2)%3 if y<12 else (x+y)%3);cells.append(dict(x=x,y=y,tile_id=i));sample.paste(fs[i],(x*size,y*size))
  grid=np.array(sample)
  for y in range(18):
   for x in range(24):
    if x<23:assert np.array_equal(grid[y*size:(y+1)*size,(x+1)*size-1],grid[y*size:(y+1)*size,(x+1)*size]);adjacency_pixels+=size
    if y<17:assert np.array_equal(grid[(y+1)*size-1,x*size:(x+1)*size],grid[(y+1)*size,x*size:(x+1)*size]);adjacency_pixels+=size
  ims[f'evidence/sample-map-{size}.png']=sample;ims[f'evidence/sample-map-{size}-preview.png']=sample.resize((768,576),Image.Resampling.NEAREST)
  data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=24,height=18,cells=cells)
  data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'ダンジョン床差分3ID / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*3,height=size,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=[],autotiles=[],groups=[dict(id='dungeon',name='ダンジョン床')],provenance=dict(method='generated-image-to-pixels',status='candidate',user_approved=False))
  data[f'{folder}/production.json']=dict(format='dq1editor-content-batch',version=1,batch='dungeon-floor-variation-generated-r001',collection_id=cid,status='candidate',user_approved=False,tile_size=size,derived=size==16,tiles=3,representatives=3,new_tiles=1,reused_tiles=2,distinct_pixel_images=distinct,generation_calls_completed=1,animations=0,autotiles=0,limitations=['既存床2種をバイト再利用。新規割れ目と摩耗は画像生成から縮小・減色。','外周32px2画素・16px1画素を既存ダンジョン床へ固定。','通行・遭遇率・ゲーム適用・正式採用は別工程。','階段・壁などとの合成チップは別工程。'])
 data['palette.json']=dict(opaque_colors_by_size=C['palettes'],alpha=255)
 data['source-dependencies.json']=dict(base_commit=C['base_commit'],sha256=dependencies)
 data['id-mapping.json']=dict(tiles=stats,original_collection='dungeon-generated-r001',ids=dict(dungeon_floor=0,dungeon_floor_variant=1,dungeon_floor_worn=2))
 data['placement-rules.json']=dict(status='candidate',layout_cells=[1,1],manual_variation=True,compatible_dungeon_ids=[0,1,2],border_mask="source/border-mask-32.png",border32=2,border16=1,semantics_inherited=False,gameplay_applied=False)
 data['evidence/pixel-validation.json']=dict(passed=True,tiles=stats,all_pair_edge_pixels=edge_checks,sample_adjacency_pixels=adjacency_pixels,all_pair_edge_mismatches=0,sample_edge_mismatches=0,border_adjustments=changes,generation_calls=1)
 for p,im in ims.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);im.save(q);files.append(p)
 for p,v in data.items():q=out/p;q.parent.mkdir(parents=True,exist_ok=True);q.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');files.append(p)
 return files
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args()
 if a.check:
  with tempfile.TemporaryDirectory() as t:
   out=Path(t);files=build(out)
   for f in files:
    if f.endswith('.png'):assert (Image.open(out/f).size,Image.open(out/f).mode,Image.open(out/f).tobytes())==(Image.open(B/f).size,Image.open(B/f).mode,Image.open(B/f).tobytes()),f
    else:assert read(out/f)==read(B/f),f
   for size in [32,16]:
    for name in ['dungeon_floor','dungeon_floor_variant']:assert (out/f'generated-{size}/source/{name}.png').read_bytes()==(B/f'generated-{size}/source/{name}.png').read_bytes()==(R/f'assets/tilesets/dungeon-generated-r001/generated-{size}/source/{name}.png').read_bytes()
 else:files=build(B)
 print(json.dumps(dict(passed=True,files=len(files),new_tiles=2,reused_tiles=4,sizes=[32,16])))
