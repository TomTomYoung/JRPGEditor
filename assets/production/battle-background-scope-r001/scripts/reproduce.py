#!/usr/bin/env python3
"""Read-only source audit and exact geometry fixtures. No background artwork generation.
Python3 + Pillow. --check byte-compares generated planning outputs.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json, hashlib, io, math, argparse, tempfile
from collections import Counter
B=Path(__file__).resolve().parents[1];R=B.parents[2]
def read(p):return json.loads((B/p).read_text())
def sha(d):return hashlib.sha256(d).hexdigest()
def blob(d):return hashlib.sha1(b'blob '+str(len(d)).encode()+b'\0'+d).hexdigest()
OUT={}
def js(p,v):OUT[p]=(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def png(p,im):
 b=io.BytesIO();im.save(b,format='PNG',optimize=False);OUT[p]=b.getvalue()
def image(p):return Image.open(R/p).convert('RGBA')
GEO=read('geometry-contract.json');SCOPE=read('scope.json');NEXT=read('next-batch.json')
COLORS={'field':[[76,106,128],[108,129,82],[79,97,65]],'forest':[[70,91,80],[86,113,84],[55,80,63]],'cave_dungeon':[[53,55,70],[78,76,88],[51,52,66]]}
REPRESENTATIVES=['moss_blob','grave_hound','brass_wisp','eclipse_titan']

def placement(mon,width):
 scale=width//320;x0,y0,x1,y1=mon['alpha_bbox'];lift=GEO['floating_lift'] if mon['placement']=='floating' else 0
 dx=math.floor(160-(x0+x1)/2);dy=GEO['ground_contact_y']-lift-y1
 return {'id':mon['id'],'width':width,'scale':scale,'draw_origin':[dx*scale,dy*scale],'visible_rect':[(dx+x0)*scale,(dy+y0)*scale,(dx+x1)*scale,(dy+y1)*scale],'visible_bottom':(GEO['ground_contact_y']-lift)*scale,'horizontal_center_error_px':((dx+(x0+x1)/2)-160)*scale,'anchor_semantics':'visible alpha bottom, not an anatomical or game collision foot point'}

def fixture(width,theme):
 # Three solid bands with geometry-only outlines: technical test pattern, not terrain art.
 scale=width//320;height=240*scale;im=Image.new('RGBA',(width,height));draw=ImageDraw.Draw(im)
 for color,y0,y1 in zip(COLORS[theme],[0,72,160],[72,160,240]):draw.rectangle((0,y0*scale,width-1,y1*scale-1),fill=tuple(color)+(255,))
 # Distinct4:3 corner markers make accidental square stretching apparent.
 for x,y in [(4,4),(308,4),(4,228),(308,228)]:draw.rectangle((x*scale,y*scale,(x+7)*scale-1,(y+7)*scale-1),fill=(244,193,94,255))
 return im

def draw_ui(out,size,tiles):
 scale=size//16
 for panel in GEO['panels']:
  l,t,r,b=panel['rect'];w,h=panel['cells']
  for y in range(h):
   for x in range(w):
    row=0 if y==0 else 2 if y==h-1 else 1;col=0 if x==0 else 2 if x==w-1 else 1
    out.alpha_composite(tiles[row*3+col],((l*scale+x*size),(t*scale+y*size)))
 out.alpha_composite(tiles[9],(32*scale,184*scale))

def composite(width,theme,mon,ui):
 out=fixture(width,theme);p=placement(mon,width);sprite=image(mon['path']);out.alpha_composite(sprite.resize((sprite.width*p['scale'],sprite.height*p['scale']),Image.Resampling.NEAREST),p['draw_origin']);draw_ui(out,16*p['scale'],ui);return out

def audit_sources():
 deps=read('source-dependencies.json');index={x['path']:x for x in read('source/repository-index.json')['entries']}
 for f in deps['files']:
  # This production plan is updated after the scope audit. Its immutable snapshot is the input.
  snapshots={s['repository_path']:s['copy'] for s in read('source/snapshots.json')}
  path=B/snapshots[f['path']] if f['path'] in snapshots else R/f['path'];data=path.read_bytes()
  assert sha(data)==f['sha256'] and blob(data)==f['git_blob_sha']==index[f['path']]['sha'],f['path']
 return deps

def build():
 deps=audit_sources();mon=read('source/monster-manifest.json');large=read('source/monster-large-manifest.json');rendered=read('source/monster-rendered-manifest.json');roster=read('source/monster-roster.json');catalog=read('source/catalog.json');tree=read('source/repository-index.json');idx={x['path']:x for x in tree['entries']}
 ids={m['id'] for m in mon['monsters']};assert len(ids)==40 and len(mon['monsters'])==40
 assert ids=={m['id'] for m in large['monsters']}=={m['id'] for m in rendered['entries']}=={m['id'] for m in roster['monsters']}
 assert len(catalog['collections'])==78 and not tree['battle_asset_paths']
 rows=[];large_map={m['id']:m for m in large['monsters']};render_map={m['id']:m for m in rendered['entries']}
 for m in mon['monsters']:
  assert m['status']=='approved';im=image(m['approved_path']);assert list(im.size)==m['recommended_size'];a=im.getchannel('A');colors=im.getcolors(im.width*im.height);box=a.getbbox();assert box
  la=large_map[m['id']];rr=render_map[m['id']];data=(R/m['approved_path']).read_bytes()
  assert sha(data)==la['source_sha256'];assert la['source_size']==list(im.size)
  assert la['scale_factor']==640//im.width and la['path'] in idx and rr['path'] in idx
  assert rr['source_path']==m['approved_path'] and la['source_path']==m['approved_path']
  row={'id':m['id'],'name':m['name'],'family':m['family'],'tags':m['tags'],'path':m['approved_path'],'size':list(im.size),'alpha_bbox':list(box),'alpha_values':sorted(set(a.tobytes())),'visible_pixels':sum(n for n,c in colors if c[3]),'visible_rgb_colors':len({c[:3] for n,c in colors if c[3]}),'sha256':sha(data),'placement':'floating' if {'flying','floating'} & set(m['tags']) else 'grounded','large':{'path':la['path'],'declared_size':la['size'],'scale_factor':la['scale_factor'],'content_rect':la['content_rect'],'source_hash_match':True,'pixel_decode_this_audit':False},'rendered':{'path':rr['path'],'declared_size':rr['size'],'registered_file_present':True,'pixel_decode_this_audit':False,'used_for_composition':False}}
  rows.append(row)
 js('inventory.json',{'base_commit':SCOPE['base_commit'],'passed':True,'approved_count':40,'measured_sizes':dict(Counter(f'{m["size"][0]}x{m["size"][1]}' for m in rows)),'approved':rows,'large_registered':40,'rendered_registered':40,'rendered_extras':rendered['extras'],'variant_limits':'Only approved40 PNGs are decoded here. large/rendered40 are metadata and tree-presence audits; declared640 is not an actual-dimension/alpha audit. High-detail rendered set has separate provenance and is not used.','battle_background_assets_present':tree['battle_asset_paths'],'catalog_collections':78})
 placements=[]
 for width in (640,320):
  scale=width//320;quiet=[n*scale for n in GEO['quiet_rect']];reserved=[n*scale for n in GEO['ui_reserved_rect']]
  for m in rows:
   p=placement(m,width);l,t,r,b=p['visible_rect'];assert quiet[0]<=l<r<=quiet[2] and quiet[1]<=t<b<=quiet[3],p
   assert b<reserved[1];assert p['draw_origin'][0]>=0 and p['draw_origin'][1]>=0
   assert p['draw_origin'][0]+m['size'][0]*scale<=width and p['draw_origin'][1]+m['size'][1]*scale<=240*scale
   placements.append(p)
 js('placements.json',{'status':'design-preflight','source_policy':'approved PNG only, original alpha preserved, integer nearest-neighbor; no source asset rewrite','placements':placements,'theme_invariant_geometry_cases':80*len(SCOPE['themes'])})
 # Consumer evidence is derived from exact baseline runtime files, with repeatable excerpts.
 probes=[('catalog_kind','src/asset-library-model.mjs',"['tileset','monsters'].includes(c.kind)", 'Only tileset/monsters accepted, no battle-background kind.'),('approved_source','src/asset-library-model.mjs',"const p = m.status === 'approved' ? m.approved_path : m.path;",'Asset library resolves approved originals.'),('rectangular_validation','src/tileset-validation.mjs','rect.w !== tileWidth || rect.h !== tileHeight','Logical width/height may differ, rect must match both.'),('library_details','src/asset-library-browser.mjs','const scale=Math.min(c.width/source.width,c.height/source.height)','Selected detail preserves aspect ratio.'),('library_thumbnails','src/asset-library-browser.mjs','c.width=item.rect.w;c.height=item.rect.h','Gallery canvas retains logical width/height.'),('library_thumbnail_fit','src/asset-library.css','width:100%;height:100%;object-fit:contain','Gallery CSS letterboxes rectangular intrinsic pixels within square slot.'),('editor_thumbnail','tileset.html','aspect-ratio:1','Tileset library thumbnail CSS is square.'),('editor_chip','src/tileset-browser.mjs','chipCanvas.width = tile.rect.w * zoom; chipCanvas.height = tile.rect.h * zoom;','Chip canvas keeps logical aspect.'),('editor_repeat','src/tileset-browser.mjs','repeatContext.drawImage(source,x*size,y*size,size,size)','Editor repeat forces square; whole backgrounds are not repeatable tiles.'),('editor_rotate','src/tileset-browser.mjs','Non-square tiles cannot rotate without changing the manifest tile size','CW rotation is rejected for these rectangles.'),('image_editor_limit','editor.html','const w=clamp(parseInt($("#imageWidth").value,10)||16,1,512)','Generic image conversion caps512, not the640 authoring route.'),('monster_source_modes','editor.html','if (value === "large640") return "large640";','Editor source modes approved/working/large640, not rendered640.'),('boss_metadata','index.html','type:{ const:"boss" }, battle_id:{ type:"string" }','battle_id metadata does not establish a battle scene renderer.')]
 evidence=[]
 for kind,path,term,finding in probes:
  lines=(R/path).read_text().splitlines();matches=[{'line':i+1,'excerpt':s[max(0,s.index(term)-80):s.index(term)+len(term)+120]} for i,s in enumerate(lines) if term in s];assert matches,(kind,path);evidence.append({'topic':kind,'path':path,'contains':term,'matches':matches,'finding':finding})
 absence=['battle-background','battleBackground','battleScene','combatScene'];runtime=[]
 for path in tree['runtime_paths']:
  text=(R/path).read_text();runtime.append({'path':path,'matches':{t:text.count(t) for t in absence}})
 assert not any(n for x in runtime for n in x['matches'].values())
 js('consumer-inventory.json',{'base_commit':SCOPE['base_commit'],'runtime_files':len(runtime),'evidence':evidence,'absence_scan':{'terms':absence,'files':runtime,'limit':'Exact terms plus manual reading of render paths. No claim about external applications.'},'decision':'Use rectangular tileset as storage carrier, batch-only battle-layout sidecar/compositor. No battle runtime integration, CSS or catalog changes in this scope batch.'})
 previews=[];manifests=[];ui_by_width={}
 for width,height,size in ((640,480,32),(320,240,16)):
  ui_m=json.loads((R/f'assets/ui/ui-basic-generated-r001/generated-{size}/manifest.json').read_text());ui_by_width[width]={t['id']:image(str(Path(f'assets/ui/ui-basic-generated-r001/generated-{size}')/t['source']['path'])) for t in ui_m['tiles']}
  directory=f'fixtures/{width}';cid=f'battle-background-preflight-{width}';atlas=Image.new('RGBA',(width,height*3));tiles=[]
  for i,theme in enumerate(NEXT['subjects']):
   im=fixture(width,theme);png(f'{directory}/{theme}.png',im);atlas.paste(im,(0,i*height));tiles.append({'id':i,'name':theme,'rect':{'x':0,'y':i*height,'w':width,'h':height},'tags':['geometry-fixture','not-produced-background'],'source':{'path':theme+'.png'}})
  png(f'{directory}/atlas.png',atlas);manifest={'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'GEOMETRY ONLY / {width}x{height}','tile_size':{'width':width,'height':height},'atlas':{'image':'atlas.png','width':width,'height':height*3,'margin':0,'spacing':0,'packing':'row-major'},'tiles':tiles,'groups':[],'animations':[],'autotiles':[]};js(f'{directory}/manifest.json',manifest);js(f'{directory}/production.json',{'status':'design-fixture','user_approved':False,'not_production_asset':True});js(f'{directory}/sample-map.json',{'format':'dq1editor-tileset-preview','version':1,'name':'three geometry fixtures only','width':1,'height':3,'cells':[{'x':0,'y':i,'tile_id':i} for i in range(3)]});manifests.append({'id':cid,'name':f'GEOMETRY ONLY / {width}','kind':'tileset','manifest':f'assets/production/{B.name}/{directory}/manifest.json','production':f'assets/production/{B.name}/{directory}/production.json','sample':f'assets/production/{B.name}/{directory}/sample-map.json'})
  for theme in NEXT['subjects']:
   for m in rows:
    out=composite(width,theme,m,ui_by_width[width]);semi=any(a not in (0,255) for a in m['alpha_values']);reference=f'evidence/alpha-reference-{width}-{theme}-{m["id"]}.png' if semi else None;previews.append({'width':width,'height':height,'theme':theme,'monster':m['id'],'rgba_sha256':sha(out.tobytes()),'semi_alpha':semi,'reference':reference})
    if semi:png(reference,out)
    if m['id'] in REPRESENTATIVES:png(f'evidence/composite-{width}-{theme}-{m["id"]}.png',out)
  # Native monster roster on neutral cells; informational contact sheet, not a new asset.
  if width==320:
   sheet=Image.new('RGBA',(8*80,5*80),(42,47,56,255))
   for i,m in enumerate(rows):
    im=image(m['path']);sheet.alpha_composite(im,(i%8*80+(80-im.width)//2,i//8*80+(80-im.height)//2))
   png('evidence/approved-native-contact.png',sheet)
 js('fixtures/collections.json',{'test_only':True,'actual_catalog_unchanged':True,'collections':manifests})
 js('evidence/composite-hashes.json',{'cases':previews,'count':len(previews),'text':False,'fixtures_only':True})
 # Exact, annotated geometry diagram. No generated scenery.
 svg='''<svg xmlns="http://www.w3.org/2000/svg" width="900" height="670" viewBox="0 0 900 670"><rect width="900" height="670" fill="#101927"/><g font-family="sans-serif" fill="#eef2f6"><text x="32" y="36" font-size="24">Battle background layout — geometry only</text><text x="32" y="64" font-size="16">640×480 master / 320×240 derivative · approved sprites at2× /1×</text></g><g transform="translate(32,90)"><rect width="640" height="480" fill="#344659"/><rect y="144" width="640" height="336" fill="#4e6253"/><path d="M0 144H640" stroke="#92d2e8" stroke-width="2"/><rect x="192" y="160" width="256" height="160" fill="#8ba68c" fill-opacity=".22" stroke="#b9e7c1" stroke-dasharray="8 6"/><path d="M224 304H416" stroke="#ffd784" stroke-width="3"/><path d="M224 264H416" stroke="#edb8ff" stroke-width="2" stroke-dasharray="5 5"/><rect x="32" y="336" width="192" height="128" fill="#182438" stroke="#f8f0de"/><rect x="224" y="336" width="384" height="128" fill="#182438" stroke="#f8f0de"/><g font-family="sans-serif" font-size="16" fill="#eef2f6"><text x="12" y="28">Distant zone</text><text x="12" y="138">Horizon / floor-wall boundary y144</text><text x="210" y="184">Quiet region</text><text x="54" y="370">Commands6×4</text><text x="246" y="370">Message12×4</text><text x="246" y="400">UI begins at y336</text></g></g><g font-family="sans-serif" font-size="15" fill="#eef2f6"><text x="695" y="252">Quiet:</text><text x="695" y="277">192,160 →448,320</text><text x="695" y="350">Float bottom264</text><text x="695" y="397">Ground bottom304</text><text x="32" y="606">UI32px uses integer9slice;320 version halves all coordinates and usesUI16px.</text><text x="32" y="634">Colors are diagnostic zones. Final artwork readability is still unverified.</text></g></svg>'''
 OUT['evidence/layout.svg']=svg.encode()
 js('evidence/geometry-validation.json',{'passed':True,'approved_pngs_measured':40,'placements':len(placements),'theme_invariant_bounds_cases':len(placements)*len(SCOPE['themes']),'raster_composite_cases':len(previews),'ui_panels_per_scene':2,'ui_overlap_monster_pixels':0,'approved_and_ui_source_files_unchanged':True,'new_background_artwork':0,'generation_calls':0,'dependencies_verified':deps['count'],'limits':'Proof is for layout, existing inputs and rectangular consumer compatibility. No generated background readability/contrast claim.'})

def main():
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();build()
 if args.check:
  with tempfile.TemporaryDirectory() as t:
   for name,data in OUT.items():
    f=Path(t)/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(data);assert (B/name).read_bytes()==f.read_bytes(),name
  (B/'evidence/reproduction.json').write_text(json.dumps({'passed':True,'outputs':len(OUT),'files':[{'path':n,'sha256':sha(d)} for n,d in sorted(OUT.items())]},indent=2)+'\n')
 else:
  for name,data in OUT.items():
   f=B/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(data)
 print(json.dumps({'passed':True,'mode':'check' if args.check else 'write','outputs':len(OUT)}))
if __name__=='__main__':main()
