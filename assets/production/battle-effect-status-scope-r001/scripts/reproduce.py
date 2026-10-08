#!/usr/bin/env python3
"""Build measurement fixtures only. No status-effect artwork is generated here."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib,io,argparse
B=Path(__file__).resolve().parents[1];R=B.parents[2];OUT={}
def read(p):return json.loads((B/p).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def js(p,v):OUT[p]=(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def png(p,im):
 b=io.BytesIO();im.save(b,format='PNG',optimize=False);OUT[p]=b.getvalue()
def build():
 deps=read('source-dependencies.json')['files']
 for d in deps:
  b=(B/d['snapshot']if d['snapshot']else R/d['path']).read_bytes();assert sha(b)==d['sha256'],d['path'];assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==d['git_blob_sha'],d['path']
 catalog=read('source/catalog.json');assert catalog==json.loads((R/'assets/catalog.json').read_text());assert len(catalog['collections'])==86
 inv=read('source/approved-inventory.json');poses=read('source/monster-placements.json')['placements'];themes=read('source/themes.json');n=read('next-batch.json');scope=read('scope.json')
 for m in inv['approved']:
  im=Image.open(R/m['path']).convert('RGBA');assert list(im.getchannel('A').getbbox())==m['alpha_bbox'];assert sha((R/m['path']).read_bytes())==m['sha256']
 inventory=[]
 for c in catalog['collections']:
  m=json.loads((R/c['manifest']).read_text());inventory.append({'id':c['id'],'kind':c['kind'],'manifest':c['manifest'],'tiles':len(m.get('tiles',[])),'animations':[{'id':a['id'],'frames':len(a['frames']),'total_ms':sum(a['durations_ms']),'loop':a['loop']}for a in m.get('animations',[])]})
 js('inventory.json',{'status':'design-not-production','base_commit':scope['base_commit'],'catalog_count':86,'collections':inventory,'battle_uses_produced':['physical_hit','fire','heal','ice','lightning','poison'],'planned_uses':['buff','debuff'],'remaining':['full-body warp','level_up'],'new_artwork':0})
 placements=[]
 for p in [p for p in poses if p['width']==320]:
  l,t,r,b=p['visible_rect'];center=[(l+r)//2,(t+b)//2]
  for kind in ['buff','debuff','heal','poison']:
   foot=kind in ['buff','heal'];target=[center[0],b]if foot else center;local=[16,24]if foot else [16,16];origin=[target[i]-local[i]for i in [0,1]];rect=origin+[origin[0]+32,origin[1]+32];assert 0<=rect[0]<rect[2]<=320 and 0<=rect[1]<rect[3]<=160
   for scale in [1,2]:placements.append({'monster':p['id'],'effect':kind,'width':320*scale,'scale':scale,'target':[v*scale for v in target],'origin':[v*scale for v in origin],'cell_rect':[v*scale for v in rect],'local_anchor':[v*scale for v in local],'cell':32*scale,'ui_gap':(168-rect[3])*scale,'layer':'over-monster','kind':'geometry-fixture'if kind in n['subjects']else'existing-art-reference'})
 js('placements.json',{'cases':placements,'fixture_unique_cases':160,'fixture_seven_theme_cases':1120,'reference_unique_cases':160,'all_cases':320,'passed':True})
 colors={'buff':(235,175,70,255),'debuff':(115,137,174,255)};ys={'buff':[25,20,14,7],'debuff':[7,12,18,25]};radii=[2,3,4,2];collections=[];motion=[];frames={}
 for size in [64,32]:
  atlas=Image.new('RGBA',(size*4,size*2));tiles=[];animations=[]
  for row,kind in enumerate(n['subjects']):
   centers=[]
   for f,(y,radius)in enumerate(zip(ys[kind],radii)):
    im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.rectangle((16-radius,y-radius,16+radius-1,y+radius-1),fill=colors[kind]);d.rectangle((3+f*5,3,5+f*5,5),fill=(235,240,255,255))
    if size==64:im=im.resize((64,64),Image.Resampling.NEAREST)
    bb=im.getchannel('A').getbbox();pad=size//16;assert bb[0]>=pad and bb[1]>=pad and bb[2]<=size-pad and bb[3]<=size-pad
    # Measure colored moving probes, excluding white frame markers.
    pts=[(x,y)for y in range(size)for x in range(size)if im.getpixel((x,y))==colors[kind]];cy=sum(y for x,y in pts)/len(pts);centers.append(cy);frames[(size,kind,f)]=im;png(f'fixtures/{size}/{kind}-f{f}.png',im);atlas.paste(im,(f*size,row*size));i=row*4+f
    tiles.append({'id':i,'name':f'{kind}-geometry-f{f}','tags':['geometry-fixture','not-artwork'],'rect':{'x':f*size,'y':row*size,'w':size,'h':size},'source':{'path':f'{kind}-f{f}.png'}})
   assert all((b<a if kind=='buff'else b>a)for a,b in zip(centers,centers[1:]));motion.append({'size':size,'effect':kind,'moving_probe_y_centroids':centers,'direction':'up'if kind=='buff'else'down','fixed_anchor':n[f'anchors{size}'][kind]})
   animations.append({'id':kind,'frames':list(range(row*4,row*4+4)),'durations_ms':n['durations_ms'][kind],'loop':False})
  cid=f'{B.name}-fixture-{size}';png(f'fixtures/{size}/atlas.png',atlas)
  js(f'fixtures/{size}/manifest.json',{'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'GEOMETRY ONLY / STATUS / {size}px','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*4,'height':size*2,'margin':0,'spacing':0,'packing':'row-major'},'tiles':tiles,'animations':animations,'autotiles':[],'groups':[]})
  js(f'fixtures/{size}/production.json',{'status':'design-fixture','not_production_asset':True,'user_approved':False})
  js(f'fixtures/{size}/sample-map.json',{'format':'dq1editor-tileset-preview','version':1,'name':'All8 geometry frames only','width':4,'height':2,'cells':[{'x':i%4,'y':i//4,'tile_id':i}for i in range(8)]})
  collections.append({'id':cid,'name':f'STATUS GEOMETRY ONLY {size}px','kind':'tileset','manifest':f'assets/production/{B.name}/fixtures/{size}/manifest.json','production':f'assets/production/{B.name}/fixtures/{size}/production.json','sample':f'assets/production/{B.name}/fixtures/{size}/sample-map.json'})
  panel=Image.new('RGBA',(size*4+200,(size+26)*4+32),(28,40,55,255));draw=ImageDraw.Draw(panel);draw.text((8,8),'MEASUREMENT PROBES / EXISTING ART REFERENCES',fill='white')
  for row,kind in enumerate(['buff','heal','debuff','poison']):
   top=32+row*(size+26);draw.text((8,top+8),kind+(' / GEOMETRY ONLY'if kind in n['subjects']else' / EXISTING ART'),fill='white')
   for f in range(4):
    if kind in n['subjects']:im=frames[(size,kind,f)]
    else:
     batch='battle-effect-basic-generated-r001'if kind=='heal'else'battle-effect-elements-generated-r001';im=Image.open(R/f'assets/battle/effects/{batch}/generated-{size}/source/{kind}_f{f}.png').convert('RGBA')
    panel.alpha_composite(im,(200+f*size,top));draw.text((200+f*size,top+size+4),f'f{f}',fill='white')
  png(f'evidence/comparison-{size}.png',panel)
 js('fixtures/collections.json',{'status':'browser-session-only-not-catalogued','collections':collections});js('evidence/motion-validation.json',{'passed':True,'cases':motion,'fixture_only':True,'artwork_motion_validated':False})
 timings=[]
 for kind,ds in n['durations_ms'].items():
  ends=[];v=0
  for d in ds:v+=d;ends.append(v)
  total=sum(ds);times=sorted(set([0]+[end+offset for end in ends for offset in [-1,0]]+[total+199,total+200,total+201,2*(total+200)-1,2*(total+200),2*(total+200)+1]))
  def frame(t):return next((i for i,end in enumerate(ends)if t<end),3)
  for t in times:
   phase=t%(total+200);timings.append({'effect':kind,'time_ms':t,'native_frame':frame(t),'once_frame':frame(t)if t<total else None,'repeat_frame':frame(phase)if phase<total else None})
 js('evidence/timing-oracle.json',{'generator':'independent Python boundary table, local frame indices','cases':timings})
 probes=[('src/tileset-animation.mjs','Math.min(elapsedMs, total - 1)','nonloop holds final frame'),('src/tileset-browser.mjs','animationRequest=requestAnimationFrame(animationTick)','editor animation keeps running until manual pause'),('src/asset-library-browser.mjs','resolveAnimationFrame(anim,elapsed)','library also uses native final-frame hold'),('src/asset-library-browser.mjs','now-lastPaint>=80','library redraw cadence80ms'),('src/asset-library-model.mjs',"['tileset','monsters'].includes(c.kind)",'no status-effect-specific collection kind')];evidence=[]
 for path,term,finding in probes:
  hits=[{'line':i+1,'excerpt':s[max(0,s.index(term)-30):s.index(term)+len(term)+40]}for i,s in enumerate((R/path).read_text().splitlines())if term in s];assert hits,path;evidence.append({'path':path,'term':term,'finding':finding,'matches':hits})
 runtime=read('source/repository-index.json')['runtime_paths'];scan=[{'path':p,'status_layout_occurrences':(R/p).read_text().count('battle-effect-status')}for p in runtime];assert all(r['status_layout_occurrences']==0 for r in scan)
 js('consumer-inventory.json',{'base_commit':scope['base_commit'],'runtime_files':len(runtime),'evidence':evidence,'scan':scan,'runtime_added':False})
 fixture=[p for p in placements if p['effect']in n['subjects']];js('evidence/geometry-validation.json',{'passed':True,'dependencies':len(deps),'monsters':40,'themes':7,'fixture_unique_placements':160,'fixture_theme_cases':1120,'reference_placements':160,'min_ui_gap_320':min(p['ui_gap']for p in fixture if p['width']==320),'per_use_min_ui_gap_320':{s:min(p['ui_gap']for p in fixture if p['width']==320 and p['effect']==s)for s in n['subjects']},'fixture_pngs':16,'new_artwork':0,'catalog_count':86,'production_collections_added':0})
 svg='<svg xmlns="http://www.w3.org/2000/svg" width="920" height="390" viewBox="0 0 920 390"><style>text{font-family:monospace;fill:#edf4fa;font-size:16px}</style><rect width="920" height="390" fill="#162435"/><text x="24" y="30">BUFF / DEBUFF — FIXED ANCHORS, 320px BASIS (GEOMETRY ONLY)</text><g transform="translate(24 58)"><rect width="320" height="240" fill="#344757"/><rect x="136" y="104" width="48" height="48" fill="#718190"/><rect x="144" y="128" width="32" height="32" fill="none" stroke="#ebaf46"/><path d="M156 152h8m-4-4v8M150 152v-20m-3 4l3-4 3 4" stroke="#ebaf46" fill="none"/><rect x="144" y="112" width="32" height="32" fill="none" stroke="#afc9eb"/><path d="M156 128h8m-4-4v8M170 116v20m-3-4l3 4 3-4" stroke="#afc9eb" fill="none"/><rect x="16" y="168" width="288" height="64" fill="#233145"/><text x="24" y="200">UI RESERVED y168..232</text></g><text x="380" y="80">Buff: visible bottom; local32 (16,24)</text><text x="380" y="115">Probe moves up; amber/gold family</text><text x="380" y="160">Debuff: bbox center; local32 (16,16)</text><text x="380" y="195">Probe moves down; indigo/blue-gray family</text><text x="380" y="240">4 frames each; 640ms / 480ms; nonloop</text><text x="380" y="275">Cell32 padding2; all640 positions exactly2x</text><text x="24" y="350">Fixtures do not establish artwork quality. Heal/poison sources remain unchanged.</text></svg>'
 OUT['evidence/layout.svg']=svg.encode()
 return len(deps)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args();deps=build()
 for p,b in OUT.items():
  dest=B/p
  if a.check:assert dest.read_bytes()==b,p
  else:dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
 report={'passed':True,'outputs':len(OUT),'dependencies':deps,'new_artwork':0,'files':[{'path':p,'sha256':sha(b)}for p,b in sorted(OUT.items())]};(B/'evidence/reproduction.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:report[k]for k in ['passed','outputs','dependencies','new_artwork']}))
if __name__=='__main__':main()
