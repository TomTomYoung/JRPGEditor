#!/usr/bin/env python3
"""Reproduce four generated battle backgrounds and previews. Python3 + Pillow.
Raw built-in image_gen originals are immutable inputs. --check compares all bytes.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import argparse, gzip, hashlib, io, json, math, tempfile

B=Path(__file__).resolve().parents[1]
R=B.parents[3]
OUT={}
def read(p): return json.loads((B/p).read_text())
def sha(d): return hashlib.sha256(d).hexdigest()
def blob(d): return hashlib.sha1(b'blob '+str(len(d)).encode()+b'\0'+d).hexdigest()
def js(p,v): OUT[p]=(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def png(p,im):
 b=io.BytesIO();im.save(b,format='PNG',optimize=False);OUT[p]=b.getvalue()
def image(p): return Image.open(R/p).convert('RGBA')

GEO=read('battle-layout.json')
CONFIG=read('source/conversion.json')
THEMES=read('source/production-contract.json')['subjects']
PALETTE=read('source/palette.json')['colors']
REPRESENTATIVES=['moss_blob','grave_hound','bone_crow','brass_wisp','glass_bat','iron_toad','marsh_colossus','eclipse_titan']

def audit():
 deps=read('source-dependencies.json')
 for f in deps['files']:
  p=B/f['snapshot'] if 'snapshot' in f else R/f['path'];d=p.read_bytes()
  assert sha(d)==f['sha256'] and blob(d)==f['git_blob_sha'],f['path']
 for g in read('source/generation.json')['originals']:
  assert sha((B/g['file']).read_bytes())==g['sha256'],g['file']
  assert list(Image.open(B/g['file']).size)==g['actual_dimensions']
 assert len(PALETTE)==len({tuple(x) for x in PALETTE})==32
 assert GEO['runtime_support'] is False
 prior=R/'assets/battle/backgrounds/battle-background-basic-generated-r001'
 assert read('source/geometry-contract.json')==json.loads((prior/'battle-layout.json').read_text())
 assert read('source/inventory.json')==json.loads((prior/'inventory.json').read_text())
 assert read('source/placements.json')==json.loads((prior/'placements.json').read_text())
 return deps

def quantize(im,stage):
 pal=Image.new('P',(1,1));pal.putpalette(sum(PALETTE,[])+PALETTE[-1]*(256-len(PALETTE)))
 out=im.convert('RGB').quantize(palette=pal,dither=Image.Dither.NONE).convert('RGBA')
 log=io.BytesIO();count=0
 with gzip.GzipFile(fileobj=log,mode='wb',mtime=0,filename='',compresslevel=9) as z:
  for i,(before,after) in enumerate(zip(im.convert('RGBA').getdata(),out.getdata())):
   if before!=after:
    z.write((json.dumps([i%im.width,i//im.width,list(before),list(after)],separators=(',',':'))+'\n').encode());count+=1
 name=f'source/corrections/{stage}.jsonl.gz';OUT[name]=log.getvalue()
 return out,{'stage':stage,'width':im.width,'height':im.height,'changed_pixels':count,'log':name,'format':'one JSON line [x,y,beforeRGBA,afterRGBA] per changed pixel; includes all quantization changes','sha256':sha(OUT[name])}

def placement(m,width):
 s=width//320;x0,y0,x1,y1=m['alpha_bbox'];lift=GEO['floating_lift'] if m['placement']=='floating' else 0
 dx=math.floor(160-(x0+x1)/2);dy=GEO['ground_contact_y']-lift-y1
 return {'id':m['id'],'width':width,'scale':s,'draw_origin':[dx*s,dy*s],'visible_rect':[(dx+x0)*s,(dy+y0)*s,(dx+x1)*s,(dy+y1)*s],'visible_bottom':(152-lift)*s,'horizontal_center_error_px':(dx+(x0+x1)/2-160)*s}

def draw_ui(out,width,tiles):
 s=width//320;size=16*s
 for p in GEO['panels']:
  l,t,r,b=p['rect'];w,h=p['cells']
  for y in range(h):
   for x in range(w):
    row=0 if y==0 else 2 if y==h-1 else 1;col=0 if x==0 else 2 if x==w-1 else 1
    out.alpha_composite(tiles[row*3+col],(l*s+x*size,t*s+y*size))
 out.alpha_composite(tiles[9],(32*s,184*s))

def build():
 deps=audit();backgrounds={};corrections=[];raster=[];collections=[]
 for theme in THEMES:
  raw=Image.open(B/f'source/{theme}.raw.png');crop=CONFIG['crops'][theme];l,t,r,b=crop
  assert (r-l)*3==(b-t)*4 and 0<=l<r<=raw.width and 0<=t<b<=raw.height
  reduced=raw.crop(crop).convert('RGBA').resize((640,480),Image.Resampling.BOX)
  master,log=quantize(reduced,f'{theme}-640');corrections.append(log);backgrounds[(640,theme)]=master
  derivative,log=quantize(master.resize((320,240),Image.Resampling.BOX),f'{theme}-320');corrections.append(log);backgrounds[(320,theme)]=derivative
 js('source/corrections.json',{'manual_edits':0,'stages':corrections,'total_changed_pixels':sum(x['changed_pixels'] for x in corrections),'coordinate_policy':'per-stage coordinates after crop/resize, before fixed-palette quantization; raw images unchanged'})
 for width in (640,320):
  height=width*3//4;directory=f'generated-{width}';cid=f'{B.name}-{width}';atlas=Image.new('RGBA',(width,height*len(THEMES)));tiles=[]
  for i,theme in enumerate(THEMES):
   im=backgrounds[(width,theme)];colors={c for n,c in im.getcolors(width*height)}
   assert len(colors)<=32 and all(c[3]==255 and list(c[:3]) in PALETTE for c in colors)
   png(f'{directory}/source/{theme}.png',im);atlas.paste(im,(0,i*height))
   tiles.append({'id':i,'name':theme,'rect':{'x':0,'y':i*height,'w':width,'h':height},'tags':['battle-background','candidate',theme,'opaque','not-repeatable'],'source':{'path':f'source/{theme}.png'}})
   raster.append({'width':width,'height':height,'subject':theme,'visible_colors':len(colors),'alpha_values':[255],'rgba_sha256':sha(im.tobytes()),'png_sha256':sha(OUT[f'{directory}/source/{theme}.png'])})
  png(f'{directory}/atlas.png',atlas)
  manifest={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'戦闘背景 残り4題材 candidate {width}×{height}','tile_size':{'width':width,'height':height},'atlas':{'image':'atlas.png','width':width,'height':height*len(THEMES),'margin':0,'spacing':0,'packing':'row-major'},'tiles':tiles,'groups':[],'animations':[],'autotiles':[]}
  js(f'{directory}/manifest.json',manifest)
  js(f'{directory}/production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':cid,'status':'candidate','user_approved':False,'tile_size':{'width':width,'height':height},'derived':width==320,'tiles':len(THEMES),'new_tiles':len(THEMES),'reused_tiles':0,'animations':0,'autotiles':0,'generation_calls_completed':4,'layout':'../battle-layout.json','runtime_support':False,'limitations':read('source/production-contract.json')['limitations']})
  js(f'{directory}/sample-map.json',{'format':'dq1editor-tileset-preview','version':1,'name':'砂漠・山・沼・城内の全景（背景全体で1セル）','width':1,'height':len(THEMES),'cells':[{'x':0,'y':i,'tile_id':i} for i in range(len(THEMES))]})
  collections.append({'id':cid,'name':f'戦闘背景 砂漠・山・沼・城内 {width}×{height} candidate','kind':'tileset','manifest':f'assets/battle/backgrounds/{B.name}/{directory}/manifest.json','production':f'assets/battle/backgrounds/{B.name}/{directory}/production.json','sample':f'assets/battle/backgrounds/{B.name}/{directory}/sample-map.json'})
 js('collections.json',{'collections':collections})
 rows=[]
 for m in read('source/inventory.json')['approved']:
  im=image(m['path']);assert sha((R/m['path']).read_bytes())==m['sha256'];assert list(im.size)==m['size'];assert list(im.getchannel('A').getbbox())==m['alpha_bbox']
  rows.append({k:m[k] for k in ['id','name','tags','path','size','alpha_bbox','alpha_values','sha256','placement']})
 assert len(rows)==40
 js('inventory.json',{'base_commit':deps['base_commit'],'approved_count':40,'approved':rows,'sources_unchanged':True,'rendered640_used':False})
 positions=[];previews=[];quiet=GEO['quiet_rect']
 for width in (640,320):
  s=width//320;height=240*s;ui_dir=R/f'assets/ui/ui-basic-generated-r001/generated-{16*s}';ui_m=json.loads((ui_dir/'manifest.json').read_text());ui={t['id']:Image.open(ui_dir/t['source']['path']).convert('RGBA') for t in ui_m['tiles']}
  for m in rows:
   p=placement(m,width);l,t,r,b=p['visible_rect'];assert quiet[0]*s<=l<r<=quiet[2]*s and quiet[1]*s<=t<b<=quiet[3]*s;assert b<GEO['ui_reserved_rect'][1]*s
   positions.append(p)
  for theme in THEMES:
   # Forty scenes at native pixels; IDs printed outside their image region.
   sheet=Image.new('RGB',(width*5,(height+20)*8),(16,25,39));draw=ImageDraw.Draw(sheet)
   for j,m in enumerate(rows):
    pos=placement(m,width);out=backgrounds[(width,theme)].copy();sprite=image(m['path']);out.alpha_composite(sprite.resize((sprite.width*s,sprite.height*s),Image.Resampling.NEAREST),pos['draw_origin'])
    no_ui=out.copy();draw_ui(out,width,ui);semi=any(a not in (0,255) for a in m['alpha_values']);ref=f'evidence/composite-{width}-{theme}-{m["id"]}.png' if semi or m['id'] in REPRESENTATIVES else None
    no_ui_ref=f'evidence/no-ui-{width}-{theme}-{m["id"]}.png' if semi else None
    if ref:png(ref,out)
    if no_ui_ref:png(no_ui_ref,no_ui)
    previews.append({'width':width,'height':height,'theme':theme,'monster':m['id'],'rgba_sha256':sha(out.tobytes()),'no_ui_rgba_sha256':sha(no_ui.tobytes()),'semi_alpha':semi,'reference':ref,'no_ui_reference':no_ui_ref})
    x=j%5*width;y=j//5*(height+20);sheet.paste(out.convert('RGB'),(x,y));draw.text((x+4,y+height+3),m['id'],fill=(238,242,247))
   png(f'evidence/contact-{width}-{theme}.png',sheet)
 js('placements.json',{'status':'candidate-layout','placements':positions,'source_policy':'approved40 unchanged, NEAREST1x/2x, alpha bottom anchor only'})
 js('evidence/composite-hashes.json',{'count':len(previews),'cases':previews,'text':False,'final_generated_backgrounds':True,'ui_variants_per_case':2})
 js('evidence/raster-validation.json',{'passed':True,'backgrounds':raster,'shared_visible_rgb_count':len(set(tuple(c[:3]) for im in backgrounds.values() for n,c in im.getcolors(im.width*im.height))),'alpha':255,'master_to_derived':'completed640 -> BOX320 -> same palette','source_corrections':sum(x['changed_pixels'] for x in corrections),'manual_edits':0,'immutable_dependencies':deps['count'],'originals_retained':4})
 # Seven environments at native320, old three images are copied only into this review sheet.
 old=R/'assets/battle/backgrounds/battle-background-basic-generated-r001'
 comparison=Image.new('RGB',(1280,520),(16,25,39));labels=ImageDraw.Draw(comparison)
 all_themes=[('previous',t) for t in ['field','forest','cave_dungeon']]+[('new',t) for t in THEMES]
 for i,(origin,theme) in enumerate(all_themes):
  im=Image.open(old/f'generated-320/source/{theme}.png').convert('RGB') if origin=='previous' else backgrounds[(320,theme)].convert('RGB')
  x=i%4*320;y=i//4*260;comparison.paste(im,(x,y));labels.text((x+4,y+243),f'{origin}: {theme}',fill=(238,242,247))
 png('evidence/seven-theme-comparison-320.png',comparison)
 js('evidence/previous-batch-preservation.json',{'passed':True,'base_commit':deps['base_commit'],'previous_batch_files':deps['previous_batch_files_preserved'],'background_source_pngs':6,'all_previous_batch_bytes_unchanged':True,'palette_requantized':False,'geometry_template_unchanged':True})
 js('evidence/geometry-validation.json',{'passed':True,'placements':len(positions),'four_theme_bounds_cases':len(positions)*4,'raster_composite_cases':len(previews),'ui_variants':2,'ui_overlap_monster_pixels':0,'integer_scales':[1,2],'background_shape':[4,3],'horizon':'guide y72/144; natural terrain silhouette near this line; visual review required','existing_source_files_unchanged':True})

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args();build()
 if args.check:
  with tempfile.TemporaryDirectory() as t:
   for name,data in OUT.items():
    p=Path(t)/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);assert (B/name).read_bytes()==p.read_bytes(),name
  (B/'evidence/reproduction.json').write_text(json.dumps({'passed':True,'outputs':len(OUT),'files':[{'path':n,'sha256':sha(d)} for n,d in sorted(OUT.items())]},indent=2)+'\n')
 else:
  for name,data in OUT.items():
   p=B/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
 print(json.dumps({'passed':True,'mode':'check' if args.check else 'write','outputs':len(OUT)}))
if __name__=='__main__':main()
