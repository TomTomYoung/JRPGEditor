"""Rebuild deterministic pixels from archived sources; default is read-only verification."""
from pathlib import Path
import argparse,hashlib,json,shutil,tempfile
import numpy as np
import PIL
from PIL import Image,ImageDraw
B=Path(__file__).resolve().parents[1];R=B.parents[2];C=R/'assets/tilesets/method-comparison-r001'
P=json.loads((B/'palette.json').read_text());PAL=np.array([tuple(bytes.fromhex(c[1:])) for c in P['colors']],np.int32)
TILES=[(0,'grass_a','草地A','support'),(1,'grass_b','草地B','support'),(8,'town_entrance','町の入口・3棟','entrance'),(9,'castle_entrance','城の入口','entrance'),(10,'cave_entrance','洞窟の入口','entrance'),(12,'cottage','民家・比較用','comparison')]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def quant(im,n):
 a=np.array(im.convert('RGB').resize((n,n),Image.Resampling.BOX),np.int32)
 return Image.fromarray(PAL[((a[...,None,:]-PAL)**2).sum(-1).argmin(-1)].astype(np.uint8)).convert('RGBA')
def delta(a,b):
 a=np.array(a.convert('RGBA'));b=np.array(b.convert('RGBA'))
 return [{'x':int(x),'y':int(y),'before':a[y,x].tolist(),'after':b[y,x].tolist()} for y,x in np.argwhere(np.any(a!=b,axis=2))]
def save(im,p):p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
def build(out):
 cfg=json.loads((B/'source/conversion.json').read_text());original=B/'source/generated/town-entrance.png'
 assert sha(original)==cfg['original_sha256']
 for dep in cfg['dependencies']:assert sha(R/dep['repository_path'])==dep['sha256'],dep['repository_path']
 assert (B/'palette.json').read_bytes()==(C/'palette.json').read_bytes()
 town=Image.open(original);assert list(town.size)==cfg['source_size'];assert town.convert('RGBA').getextrema()[3]==(255,255)
 master={name:Image.open(C/f'generated-32/source/{name}.png').convert('RGBA') for name in ['grass_a','grass_b','cottage']}
 master['town_entrance']=quant(town.crop(cfg['crop_xyxy']),32)
 old=Image.open(C/'generated-32/source/castle.png').convert('RGBA');a=np.array(old);a[:2]=a[-2:]=[*PAL[3],255];a[:,:2]=a[:,-2:]=[*PAL[3],255];master['castle_entrance']=Image.fromarray(a)
 master['cave_entrance']=Image.open(C/'generated-32/source/cave.png').convert('RGBA')
 report={'passed':True,'runtime':{'pillow':PIL.__version__,'numpy':np.__version__},'original_calls':1,'new_town_per_size':1,'castle_adjusted_per_size':1,'byte_reused_per_size':4,'images':[],'reused':[],'castle_changes':[],'edges':[],'sample_edges':[]}
 alltiles={32:master,16:{name:quant(im,16) for name,im in master.items()}}
 for n in [32,16]:
  dst=out/f'generated-{n}';tiles=alltiles[n];cid=f'overworld-entrance-generated-r001-{n}';atlas=Image.new('RGBA',(3*n,2*n));entries=[]
  for pos,(id,name,label,group) in enumerate(TILES):
   im=tiles[name];source=dst/f'source/{name}.png'
   if name in ['grass_a','grass_b','cottage','cave_entrance']:
    oldname='cave' if name=='cave_entrance' else name;ref=C/f'generated-{n}/source/{oldname}.png'
    assert np.array_equal(im,Image.open(ref).convert('RGBA'));source.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ref,source);report['reused'].append({'name':name,'size':n,'sha256':sha(ref),'byte_identical':True})
   else:save(im,source)
   arr=np.array(im);assert np.all(arr[:,:,3]==255);colors={tuple(c) for row in arr[:,:,:3] for c in row};assert colors<=set(map(tuple,PAL));assert im.size==(n,n)
   atlas.paste(im,((pos%3)*n,(pos//3)*n));report['images'].append({'name':name,'size':n,'colors':len(colors),'opaque':True,'sha256':sha(source)})
   source_meta={'kind':'generated','path':f'source/{name}.png','conversion_repository_path':str((B/'source/conversion.json').relative_to(R)),'usage_repository_path':str((B/'usage-map.json').relative_to(R)),'palette_repository_path':str((B/'palette.json').relative_to(R)),'derived':n==16,'manual_art_corrections':False}
   if name=='town_entrance':source_meta.update({'original_repository_path':str(original.relative_to(R)),'prompt_repository_path':str((B/'source/prompts/town-entrance.en.txt').relative_to(R)),'prompt_ja_repository_path':str((B/'source/prompts/town-entrance.ja.txt').relative_to(R)),'pipeline':['full canvas','BOX32','nearest16palette']+(['BOX16 from32','same nearest16palette'] if n==16 else [])})
   else:
    oldname={'castle_entrance':'castle','cave_entrance':'cave'}.get(name,name)
    source_meta.update({'original_repository_path':str((B/'source/reference/comparison-atlas.png').relative_to(R)),'prompt_repository_path':str((B/'source/reference/comparison-prompt.txt').relative_to(R)),'extraction_repository_path':str((B/'source/reference/comparison-extraction.json').relative_to(R)),'reused_source_repository_path':str((C/f'generated-{n}/source/{oldname}.png').relative_to(R)),'byte_identical_reuse':name!='castle_entrance','edge_adjustment':'outer2px32 to grass then BOX16' if name=='castle_entrance' else 'none'})
   if n==16:source_meta['derived_from']={'tileset_id':'overworld-entrance-generated-r001-32','tile_id':id,'size':{'width':32,'height':32}}
   entries.append({'id':id,'name':name,'note':label,'group':group,'tags':['candidate','generated',name,'入口' if group=='entrance' else group],'source':source_meta,'rect':{'x':(pos%3)*n,'y':(pos//3)*n,'w':n,'h':n}})
  before=Image.open(C/f'generated-{n}/source/castle.png');changes=delta(before,tiles['castle_entrance']);report['castle_changes'].append({'size':n,'count':len(changes),'pixels':changes});assert len(changes)==(7 if n==32 else 1)
  pairs=0;pixels=0
  for name,im in tiles.items():
   a=np.array(im)
   for other,im2 in tiles.items():
    b=np.array(im2)
    for x,y in [(a[0],b[-1]),(a[-1],b[0]),(a[:,0],b[:,-1]),(a[:,-1],b[:,0])]:assert np.array_equal(x,y),(name,other);pairs+=1;pixels+=n
  report['edges'].append({'size':n,'oriented_pairs':pairs,'pixel_comparisons':pixels,'mismatches':0})
  width,height=20,12;landmarks={(4,3):8,(14,3):9,(4,8):10,(14,8):12};cells=[{'x':x,'y':y,'tile_id':landmarks.get((x,y),1 if (x+2*y)%5==0 else 0)} for y in range(height) for x in range(width)];byid={id:tiles[name] for id,name,_,_ in TILES};sample=Image.new('RGBA',(width*n,height*n))
  for cell in cells:sample.paste(byid[cell['tile_id']],(cell['x']*n,cell['y']*n))
  count=0
  for cell in cells:
   x,y=cell['x'],cell['y'];im=np.array(byid[cell['tile_id']])
   if x+1<width:assert np.array_equal(im[:,-1],np.array(byid[cells[y*width+x+1]['tile_id']])[:,0]);count+=1
   if y+1<height:assert np.array_equal(im[-1],np.array(byid[cells[(y+1)*width+x]['tile_id']])[0]);count+=1
  report['sample_edges'].append({'size':n,'adjacencies':count,'pixel_comparisons':count*n,'mismatches':0})
  save(atlas,dst/'atlas.png');save(sample,dst/'sample-map.png')
  write(dst/'manifest.json',{'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'町・城・洞窟の入口 / {n}px / candidate','tile_size':{'width':n,'height':n},'atlas':{'image':'atlas.png','width':3*n,'height':2*n,'margin':0,'spacing':0,'packing':'row-major'},'tiles':entries,'animations':[],'autotiles':[],'groups':[]})
  write(dst/'sample-map.json',{'format':'dq1editor-tileset-preview','version':1,'width':width,'height':height,'cells':cells})
  write(dst/'production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':cid,'status':'candidate','user_approved':False,'tiles':6,'entrances':3,'support_and_comparison':3,'tile_size':n,'method':'image-generation-to-pixels','derived':n==16,'master_collection_id':'overworld-entrance-generated-r001-32','producer':{'name':'Built-in image_gen + deterministic Pillow/NumPy conversion'},'generation_calls':1,'new_town':1,'castle_edge_adjusted':1,'byte_reused':4,'palette_limit':16,'dither':False,'manual_art_corrections':False,'source_repository_path':str((B/'source').relative_to(R)),'limitations':['ワールドマップの入口記号候補です。内部の町・城・ダンジョン部材は別です。','単独の民家は比較用です。町入口とは別の用途です。','草地上の1マス配置です。道路端部への直接接続は含みません。','通行・接触・遷移先・出現座標は設定していません。正式採用は別工程です。']})
 board=Image.new('RGB',(980,840),'#F2EEE5');d=ImageDraw.Draw(board)
 for row,n in enumerate([32,16]):
  for col,name in enumerate(['town_entrance','castle_entrance','cave_entrance','cottage']):
   x=12+col*242;y=32+row*300;d.text((x,y-22),f'{name} / {n}px',fill='black');board.paste(alltiles[n][name].resize((224,224),Image.Resampling.NEAREST).convert('RGB'),(x,y));board.paste(alltiles[n][name].convert('RGB'),(x,y+226))
 legacy=Image.open(R/'assets/tilesets/overworld/atlas.png');lm=json.loads((R/'assets/tilesets/overworld/manifest.json').read_text())
 for col,name in enumerate(['town_entrance','castle_entrance','cave_entrance']):
  rect=next(t['rect'] for t in lm['tiles'] if t['name']==name);im=legacy.crop((rect['x'],rect['y'],rect['x']+16,rect['y']+16));x=12+col*242;d.text((x,630),'legacy '+name+' /16px',fill='black');board.paste(im.resize((160,160),Image.Resampling.NEAREST).convert('RGB'),(x,655))
 save(board,out/'evidence/contact-sheet.png')
 for n in [32,16]:
  strip=Image.new('RGBA',(n*4,n));
  for i,name in enumerate(['town_entrance','castle_entrance','cave_entrance','cottage']):strip.paste(alltiles[n][name],(i*n,0))
  save(strip,out/f'evidence/entrances-{n}.png');save(strip.resize((768,192),Image.Resampling.NEAREST),out/f'evidence/entrances-{n}-zoom.png')
 write(out/'evidence/pixel-validation.json',report)
 return report
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path);args=parser.parse_args()
 if args.output:
  out=args.output.resolve();assert out!=B and B not in out.parents and not out.exists(),'Output must be new and outside batch';out.mkdir(parents=True);report=build(out)
 else:
  with tempfile.TemporaryDirectory() as folder:
   out=Path(folder);report=build(out)
   for p in out.rglob('*'):
    if not p.is_file():continue
    target=B/p.relative_to(out);assert target.exists(),target
    if p.suffix=='.png':assert np.array_equal(Image.open(p).convert('RGBA'),Image.open(target).convert('RGBA')),target
    else:assert json.loads(p.read_text())==json.loads(target.read_text()),target
 print(json.dumps({'passed':True,'images':len(report['images']),'byte_reused':len(report['reused']),'edge_pixel_comparisons':sum(e['pixel_comparisons'] for e in report['edges']+report['sample_edges'])}))
if __name__=='__main__':main()
