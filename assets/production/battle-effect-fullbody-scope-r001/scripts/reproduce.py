#!/usr/bin/env python3
"""Rebuild geometry fixtures and measure approved alpha. This creates no artwork."""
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
 catalog=read('source/catalog.json');assert catalog==json.loads((R/'assets/catalog.json').read_text());assert len(catalog['collections'])==88
 inv=read('source/approved-inventory.json');poses=read('source/monster-placements.json')['placements'];themes=read('source/themes.json');n=read('next-batch.json');scope=read('scope.json');g=read('geometry-contract.json');coverage=[];placements=[]
 assert len(inv['approved'])==40 and len(themes)==7
 for m in inv['approved']:
  im=Image.open(R/m['path']).convert('RGBA');bb=list(im.getchannel('A').getbbox());assert bb==m['alpha_bbox'];assert sha((R/m['path']).read_bytes())==m['sha256'];p=next(p for p in poses if p['id']==m['id']and p['width']==320);x,y=p['draw_origin'];l,t,r,b=[bb[0]+x,bb[1]+y,bb[2]+x,bb[3]+y];assert [l,t,r,b]==p['visible_rect'];center=(l+r)//2;origin=[center-40,b-68];local=[l-origin[0],t-origin[1],r-origin[0],b-origin[1]];el,et,er,eb=g['body_envelope80'];clearance=[local[0]-el,local[1]-et,er-local[2],eb-local[3]];assert min(clearance)>=4,m['id']
  # Independent nonzero-alpha pixel containment, including antialiased source pixels.
  for py in range(im.height):
   for px in range(im.width):
    if im.getpixel((px,py))[3]:assert el<=px+x-origin[0]<er and et<=py+y-origin[1]<eb
  coverage.append({'monster':m['id'],'source_alpha_bbox':bb,'placed_alpha_bbox':[l,t,r,b],'width':r-l,'height':b-t,'local_alpha_bbox80':local,'envelope_clearance80':clearance,'nonzero_alpha_pixels':sum(im.getchannel('A').histogram()[1:])})
  for kind in n['subjects']+['map_warp','heal','buff']:
   cell=80 if kind in n['subjects']else 16 if kind=='map_warp'else 32;localanchor=[40,68]if cell==80 else [8,8]if cell==16 else [16,24];target=[center,b];o=[target[i]-localanchor[i]for i in [0,1]];rect=o+[o[0]+cell,o[1]+cell];assert 0<=rect[0]<rect[2]<=320 and 0<=rect[1]<rect[3]<=164
   for scale in [1,2]:placements.append({'monster':m['id'],'effect':kind,'width':320*scale,'scale':scale,'target':[v*scale for v in target],'origin':[v*scale for v in o],'cell_rect':[v*scale for v in rect],'local_anchor':[v*scale for v in localanchor],'cell':cell*scale,'ui_gap':(168-rect[3])*scale,'layer':'under-monster'if kind=='map_warp'else'over-monster','kind':'geometry-fixture'if kind in n['subjects']else'existing-art-reference'})
  high=next(p for p in poses if p['id']==m['id']and p['width']==640);assert high['visible_rect']==[v*2 for v in [l,t,r,b]]
 js('evidence/body-coverage.json',{'passed':True,'monsters':40,'max_width320':max(c['width']for c in coverage),'max_height320':max(c['height']for c in coverage),'min_envelope_clearance80':min(min(c['envelope_clearance80'])for c in coverage),'cases':coverage,'scope':'Cell/envelope capacity only, no claim that unproduced artwork covers silhouettes.'})
 oldwarp=json.loads((R/'assets/production/battle-effect-scope-r001/placements.json').read_text())['cases']
 for p in placements:
  if p['effect']=='map_warp':
   old=next(q for q in oldwarp if q['effect']=='warp'and q['monster']==p['monster']and q['width']==p['width'])
   for key in ['origin','cell_rect','local_anchor','target','layer']:assert p[key]==old[key],(p['monster'],key)
 js('placements.json',{'cases':placements,'fixture_unique_cases':160,'fixture_seven_theme_cases':1120,'reference_unique_cases':240,'all_cases':400,'passed':True})
 inventory=[]
 for c in catalog['collections']:
  m=json.loads((R/c['manifest']).read_text());inventory.append({'id':c['id'],'kind':c['kind'],'manifest':c['manifest'],'tiles':len(m.get('tiles',[])),'animations':[{'id':a['id'],'frames':len(a['frames']),'total_ms':sum(a['durations_ms']),'loop':a['loop']}for a in m.get('animations',[])]})
 js('inventory.json',{'status':'design-not-production','base_commit':scope['base_commit'],'catalog_count':88,'collections':inventory,'battle_uses_produced':['physical_hit','fire','heal','ice','lightning','poison','buff','debuff'],'planned_uses':n['subjects'],'new_artwork':0})
 colors={'warp_fullbody':(182,146,240,255),'level_up':(255,196,108,255)};collections=[];frames={};extents={
 'warp_fullbody':[[30,60,50,72],[20,32,60,72],[8,4,72,73],[8,4,72,73],[20,4,60,48],[34,6,46,18]],
 'level_up':[[34,60,46,72],[24,40,56,72],[14,18,66,73],[8,4,72,73],[14,4,66,40],[28,6,52,18]]};measurements=[]
 for size in [160,80]:
  scale=size//80;atlas=Image.new('RGBA',(size*6,size*2));tiles=[];animations=[]
  for row,kind in enumerate(n['subjects']):
   hashes=[]
   for f,rect in enumerate(extents[kind]):
    im=Image.new('RGBA',(80,80));d=ImageDraw.Draw(im);l,t,r,b=rect;d.rectangle((l,t,r-1,b-1),outline=colors[kind],width=2);d.rectangle((5+f*10,5,7+f*10,7),fill=(240,246,255,255));im=im.resize((size,size),Image.Resampling.NEAREST);bb=im.getchannel('A').getbbox();assert bb[0]>=4*scale and bb[1]>=4*scale and bb[2]<=76*scale and bb[3]<=76*scale
    if f==3:assert l<g['body_envelope80'][0] and t<g['body_envelope80'][1] and r>g['body_envelope80'][2] and b>g['body_envelope80'][3]
    hashes.append(sha(im.tobytes()));frames[(size,kind,f)]=im;png(f'fixtures/{size}/{kind}-f{f}.png',im);atlas.paste(im,(f*size,row*size));i=row*6+f;tiles.append({'id':i,'name':f'{kind}-geometry-f{f}','tags':['geometry-fixture','not-artwork'],'rect':{'x':f*size,'y':row*size,'w':size,'h':size},'source':{'path':f'{kind}-f{f}.png'}});measurements.append({'size':size,'effect':kind,'frame':f,'probe_extent':[v*scale for v in rect],'fixed_anchor':n[f'anchors{size}'][kind]})
   assert len(set(hashes))==6;animations.append({'id':kind,'frames':list(range(row*6,row*6+6)),'durations_ms':n['durations_ms'][kind],'loop':False})
  cid=f'{B.name}-fixture-{size}';png(f'fixtures/{size}/atlas.png',atlas)
  js(f'fixtures/{size}/manifest.json',{'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'GEOMETRY ONLY / FULL BODY / {size}px','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*6,'height':size*2,'margin':0,'spacing':0,'packing':'row-major'},'tiles':tiles,'animations':animations,'autotiles':[],'groups':[]});js(f'fixtures/{size}/production.json',{'status':'design-fixture','not_production_asset':True,'user_approved':False});js(f'fixtures/{size}/sample-map.json',{'format':'dq1editor-tileset-preview','version':1,'name':'All12 geometry frames only','width':6,'height':2,'cells':[{'x':i%6,'y':i//6,'tile_id':i}for i in range(12)]});collections.append({'id':cid,'name':f'FULL BODY GEOMETRY ONLY {size}px','kind':'tileset','manifest':f'assets/production/{B.name}/fixtures/{size}/manifest.json','production':f'assets/production/{B.name}/fixtures/{size}/production.json','sample':f'assets/production/{B.name}/fixtures/{size}/sample-map.json'})
  panel=Image.new('RGBA',(size*6+210,(size+26)*5+32),(28,40,55,255));draw=ImageDraw.Draw(panel);draw.text((8,8),'GEOMETRY PROBES / EXISTING ART SHOWN AT NATIVE SIZE',fill='white')
  for row,kind in enumerate(n['subjects']+['map_warp','heal','buff']):
   top=32+row*(size+26);draw.text((8,top+8),kind+(' / PROBE'if kind in n['subjects']else' / EXISTING'),fill='white')
   for f in range(6 if kind in n['subjects']else 4):
    if kind in n['subjects']:im=frames[(size,kind,f)]
    elif kind=='map_warp':im=Image.open(R/f'assets/objects/warp-generated-r001/generated-{16*scale}/source/warp_light_f{f}.png').convert('RGBA')
    else:
     batch='battle-effect-basic-generated-r001'if kind=='heal'else'battle-effect-status-generated-r001';im=Image.open(R/f'assets/battle/effects/{batch}/generated-{32*scale}/source/{kind}_f{f}.png').convert('RGBA')
    panel.alpha_composite(im,(210+f*size+(size-im.width)//2,top+size-im.height));draw.text((210+f*size,top+size+4),f'f{f}',fill='white')
  png(f'evidence/comparison-{size}.png',panel)
 js('fixtures/collections.json',{'status':'browser-session-only-not-catalogued','collections':collections});js('evidence/probe-validation.json',{'passed':True,'cases':measurements,'fixture_only':True,'artwork_motion_validated':False})
 timings=[]
 for kind,ds in n['durations_ms'].items():
  ends=[];v=0
  for d in ds:v+=d;ends.append(v)
  total=sum(ds);times=sorted(set([0]+[end+offset for end in ends for offset in [-1,0]]+[total+199,total+200,total+201,2*(total+200)-1,2*(total+200),2*(total+200)+1]))
  def frame(t):return next((i for i,end in enumerate(ends)if t<end),5)
  for t in times:
   phase=t%(total+200);timings.append({'effect':kind,'time_ms':t,'native_frame':frame(t),'once_frame':frame(t)if t<total else None,'repeat_frame':frame(phase)if phase<total else None})
 js('evidence/timing-oracle.json',{'generator':'independent Python boundary table, local frame indices','cases':timings})
 probes=[('src/tileset-animation.mjs','Math.min(elapsedMs, total - 1)','nonloop holds final frame'),('src/tileset-browser.mjs','animationRequest=requestAnimationFrame(animationTick)','editor keeps RAF until manual pause'),('src/asset-library-browser.mjs','resolveAnimationFrame(anim,elapsed)','library uses native final-frame hold'),('src/asset-library-browser.mjs','now-lastPaint>=80','library redraw80ms'),('src/asset-library-model.mjs',"['tileset','monsters'].includes(c.kind)",'generic tileset carrier, no effect-specific kind')];evidence=[]
 for path,term,finding in probes:
  hits=[{'line':i+1,'excerpt':s[max(0,s.index(term)-30):s.index(term)+len(term)+40]}for i,s in enumerate((R/path).read_text().splitlines())if term in s];assert hits,path;evidence.append({'path':path,'term':term,'finding':finding,'matches':hits})
 runtime=read('source/repository-index.json')['runtime_paths'];scan=[{'path':p,'fullbody_layout_occurrences':(R/p).read_text().count('battle-effect-fullbody')}for p in runtime];assert all(r['fullbody_layout_occurrences']==0 for r in scan);js('consumer-inventory.json',{'base_commit':scope['base_commit'],'runtime_files':len(runtime),'evidence':evidence,'scan':scan,'runtime_added':False})
 warp=json.loads((R/'assets/objects/warp-generated-r001/generated-16/manifest.json').read_text())['animations'][0];assert warp['durations_ms']==[200]*4 and warp['loop'];js('evidence/warp-reuse.json',{'existing':warp,'existing_scope':'16/32px looping map foot light and separate static marker retained','new_scope':'80/160px foreground fullbody six-frame transient; no automatic stacking/replacement','source_preservation':'All old batch Git blobs and SHA256 in source-dependencies.json'})
 fixture=[p for p in placements if p['effect']in n['subjects']];js('evidence/geometry-validation.json',{'passed':True,'dependencies':len(deps),'monsters':40,'themes':7,'fixture_unique_placements':160,'fixture_theme_cases':1120,'reference_placements':240,'min_ui_gap_320':min(p['ui_gap']for p in fixture if p['width']==320),'per_use_min_ui_gap_320':{s:min(p['ui_gap']for p in fixture if p['width']==320 and p['effect']==s)for s in n['subjects']},'fixture_pngs':24,'new_artwork':0,'catalog_count':88,'production_collections_added':0})
 return len(deps)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args();deps=build()
 for p,b in OUT.items():
  dest=B/p
  if a.check:assert dest.read_bytes()==b,p
  else:dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
 report={'passed':True,'outputs':len(OUT),'dependencies':deps,'new_artwork':0,'files':[{'path':p,'sha256':sha(b)}for p,b in sorted(OUT.items())]};(B/'evidence/reproduction.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:report[k]for k in ['passed','outputs','dependencies','new_artwork']}))
if __name__=='__main__':main()
