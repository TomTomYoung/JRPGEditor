#!/usr/bin/env python3
"""Reproduce geometry/time fixtures, never effect artwork. Requires Python3/Pillow."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib,io,argparse
B=Path(__file__).resolve().parents[1];R=B.parents[2];OUT={}
def read(p):return json.loads((B/p).read_text())
def js(p,v):OUT[p]=(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def png(p,im):
 b=io.BytesIO();im.save(b,format='PNG',optimize=False);OUT[p]=b.getvalue()
def sha(b):return hashlib.sha256(b).hexdigest()
def bbox(p):return list(Image.open(R/p).convert('RGBA').getchannel('A').getbbox())
def build():
 deps=read('source-dependencies.json')['files']
 for d in deps:
  b=(B/d['snapshot'] if d['snapshot'] else R/d['path']).read_bytes();assert sha(b)==d['sha256'],d['path'];assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==d['git_blob_sha'],d['path']
 cat=read('source/catalog.json');assert cat==json.loads((R/'assets/catalog.json').read_text());assert len(cat['collections'])==82
 inv=read('source/approved-inventory.json');positions=read('source/monster-placements.json')['placements'];geo=read('geometry-contract.json');next_=read('next-batch.json');themes=read('source/themes.json');assert len(themes)==7
 for m in inv['approved']:assert bbox(m['path'])==m['alpha_bbox'];assert sha((R/m['path']).read_bytes())==m['sha256']
 rows=[]
 for c in cat['collections']:
  m=json.loads((R/c['manifest']).read_text());rows.append({'id':c['id'],'kind':c['kind'],'manifest':c['manifest'],'tiles':len(m.get('tiles',[])),'animations':[{'id':a['id'],'frames':len(a['frames']),'total_ms':sum(a['durations_ms']),'loop':a['loop']}for a in m.get('animations',[])],'effect_named_tiles':[{'id':t['id'],'name':t['name']}for t in m.get('tiles',[]) if any(s in t['name'] for s in ['warp','barrier','torch','fireplace','campfire','bonfire'])]})
 warp_rows=[]
 for size in [32,16]:
  folder=R/f'assets/objects/warp-generated-r001/generated-{size}';wm=json.loads((folder/'manifest.json').read_text());assert wm['animations']==[{'id':'warp-light','frames':[0,1,2,3],'durations_ms':[200]*4,'loop':True}]
  for t in wm['tiles']:
   p=folder/t['source']['path'];im=Image.open(p).convert('RGBA');a=im.getchannel('A');bb=list(a.getbbox());assert im.size==(size,size) and set(a.tobytes())=={0,255};assert all(v>0 for v in bb[:2]) and all(v<size for v in bb[2:]);warp_rows.append({'size':size,'frame':t['id'],'path':str(p.relative_to(R)),'alpha_bbox':bb,'anchor':[size//2]*2,'sha256':sha(p.read_bytes())})
 js('inventory.json',{'status':'audit-not-production','base_commit':read('scope.json')['base_commit'],'collections':rows,'catalog_count':82,'approved_count':40,'background_themes':themes,'warp':warp_rows,'conclusions':{'warp':'Native16/32 foot cue can share source/frame timing; not a full-body battle warp or one-shot disappearance. No new battle art credit.','torch_fireplace_campfire':'Environmental props/flames with fixed structures or floor context; not attack fire.','barrier':'Static ground tile, no battle status or buff animation.','new_battle_effects':0}})
 placements=[]
 low=[p for p in positions if p['width']==320]
 for p in low:
  l,t,r,b=p['visible_rect'];cx=(l+r)//2;cy=(t+b)//2
  for kind in ['physical_hit','fire','heal','warp']:
   target=[cx,b if kind in ['heal','warp'] else cy];local=[8,8] if kind=='warp' else [16,24] if kind=='heal' else [16,16];cell=16 if kind=='warp' else 32;origin=[target[i]-local[i] for i in [0,1]];rect=origin+[origin[0]+cell,origin[1]+cell]
   assert 0<=rect[0]<rect[2]<=320 and 0<=rect[1]<rect[3]<=160 and rect[3]<=168-8,(p,kind,rect)
   for scale in [1,2]:placements.append({'monster':p['id'],'effect':kind,'width':320*scale,'scale':scale,'target':[v*scale for v in target],'origin':[v*scale for v in origin],'cell_rect':[v*scale for v in rect],'local_anchor':[v*scale for v in local],'cell':cell*scale,'ui_gap':(168-rect[3])*scale,'layer':'under-monster' if kind=='warp' else 'over-monster','scope':'bbox geometry only; no anatomy/collision/target selection'})
 js('placements.json',{'cases':placements,'unique_cases':len(placements),'background_invariant_cases':len(placements)*7,'themes':[t['id'] for t in themes],'passed':True})
 colors=[(255,180,70,255),(255,100,100,255),(110,235,195,255)]
 collections=[]
 for size in [64,32]:
  atlas=Image.new('RGBA',(size*4,size*3));tiles=[];animations=[]
  for row,subject in enumerate(next_['subjects']):
   local=next_['anchors32'][subject]
   for frame,radius in enumerate([4,7,10,3]):
    im=Image.new('RGBA',(32,32));draw=ImageDraw.Draw(im);x,y=local;cy=min(19,y);draw.rectangle((x-radius,cy-radius,x+radius-1,cy+min(radius,29-cy)-1),fill=colors[row]);draw.rectangle((3+frame*5,3,5+frame*5,5),fill=(235,240,255,255))
    # Blocks and frame-index markers deliberately look like measuring fixtures, not effect art.
    if size==64:im=im.resize((64,64),Image.Resampling.NEAREST)
    pp=f'fixtures/{size}/{subject}-f{frame}.png';png(pp,im);atlas.paste(im,(frame*size,row*size));i=row*4+frame
    a=im.getchannel('A');bb=a.getbbox();pad=geo['padding'][str(size)];assert bb[0]>=pad and bb[1]>=pad and bb[2]<=size-pad and bb[3]<=size-pad
    tiles.append({'id':i,'name':f'{subject}-geometry-f{frame}','tags':['geometry-fixture','not-artwork'],'rect':{'x':frame*size,'y':row*size,'w':size,'h':size},'source':{'path':f'{subject}-f{frame}.png'}})
   animations.append({'id':subject,'frames':list(range(row*4,row*4+4)),'durations_ms':next_['durations_ms'][subject],'loop':False})
  png(f'fixtures/{size}/atlas.png',atlas);cid=f'battle-effect-scope-fixture-{size}';js(f'fixtures/{size}/manifest.json',{'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'GEOMETRY ONLY / {size}px','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*4,'height':size*3,'margin':0,'spacing':0,'packing':'row-major'},'tiles':tiles,'animations':animations,'autotiles':[],'groups':[]});js(f'fixtures/{size}/production.json',{'status':'design-fixture','not_production_asset':True,'user_approved':False});js(f'fixtures/{size}/sample-map.json',{'format':'dq1editor-tileset-preview','version':1,'name':'All12 geometry frames only','width':4,'height':3,'cells':[{'x':i%4,'y':i//4,'tile_id':i} for i in range(12)]});collections.append({'id':cid,'name':f'GEOMETRY ONLY {size}px','kind':'tileset','manifest':f'assets/production/{B.name}/fixtures/{size}/manifest.json','production':f'assets/production/{B.name}/fixtures/{size}/production.json','sample':f'assets/production/{B.name}/fixtures/{size}/sample-map.json'})
 js('fixtures/collections.json',{'status':'browser-session-only-not-catalogued','collections':collections})
 timings=[]
 for name,ds in next_['durations_ms'].items():
  end=sum(ds);bounds=[0];acc=0
  for d in ds:acc+=d;bounds.append(acc)
  times=sorted(set([0,end+1,2*end,1000000]+[max(0,t-1)for t in bounds]+bounds+[end+199,end+200,end+201]))
  def frame(t):return next((i for i,v in enumerate(bounds[1:])if t<v),3)
  for t in times:
   rt=t%(end+200);timings.append({'effect':name,'time_ms':t,'native_frame':frame(t),'once_frame':frame(t) if t<end else None,'repeat_frame':frame(rt) if rt<end else None})
 for t in [0,199,200,399,400,599,600,799,800,801,1600,1000000]:timings.append({'effect':'warp','time_ms':t,'native_frame':(t%800)//200,'once_frame':(t%800)//200,'repeat_frame':(t%800)//200})
 js('evidence/timing-oracle.json',{'generator':'independent Python boundary table; local frame indices0..3; runtime uses manifest IDs','cases':timings})
 probes=[('nonloop-final-hold','src/tileset-animation.mjs','Math.min(elapsedMs, total - 1)','Non-loop resolver holds last frame after duration.'),('editor-loop-field','src/tileset-browser.mjs','loop:$("animationLoop").checked','Editor can store loop=false.'),('editor-raf','src/tileset-browser.mjs','animationRequest=requestAnimationFrame(animationTick)','Editor keeps RAF active until manual pause; no ended/hide check.'),('editor-restart','src/tileset-browser.mjs','animationStarted=performance.now()','Pause then Play restarts native editor, not resume.'),('library-resolver','src/asset-library-browser.mjs','resolveAnimationFrame(anim,elapsed)','Library uses the same last-frame-hold resolver.'),('library-tick','src/asset-library-browser.mjs','raf=requestAnimationFrame(tick)','Library keeps ticking while animate is enabled and page visible.'),('library-cadence','src/asset-library-browser.mjs','now-lastPaint>=80','Library redraw throttle80ms; wall-clock frame observation is not an exact timing oracle.'),('library-kinds','src/asset-library-model.mjs',"['tileset','monsters'].includes(c.kind)",'No dedicated effect collection kind. Use tileset storage and batch sidecar.'),('boss-event','index.html','battle_id','Map event metadata, not battle-effect consumer.')]
 consumers=[]
 for label,p,term,meaning in probes:
  matches=[{'line':i+1,'excerpt':line[max(0,line.index(term)-65):line.index(term)+len(term)+100]}for i,line in enumerate((R/p).read_text().splitlines())if term in line];assert matches,(label,p);consumers.append({'topic':label,'path':p,'term':term,'matches':matches,'finding':meaning})
 runtime=read('source/repository-index.json')['runtime_paths'];terms=['battleEffect','battle-effect-layout','battle-effect-basic'];scan=[{'path':p,'matches':{t:(R/p).read_text().count(t) for t in terms}}for p in runtime];assert not any(v for r in scan for v in r['matches'].values())
 js('consumer-inventory.json',{'base_commit':read('scope.json')['base_commit'],'runtime_files':len(runtime),'evidence':consumers,'scan':scan,'absence_limit':'Named consumer scan plus inspected current render paths; not a claim about external apps. Dedicated scope preview is outside runtime.','decision':'Storage supports loop=false; hide on completion requires a caller policy. Prove it only in batch preview; no src changes.'})
 fractions=[]
 for m in inv['approved']:
  w=m['alpha_bbox'][2]-m['alpha_bbox'][0];bounds=[x['alpha_bbox'][2]-x['alpha_bbox'][0]for x in warp_rows if x['size']==16];fractions.append({'monster':m['id'],'monster_visible_width':w,'warp_visible_width_range':[min(bounds),max(bounds)],'width_ratio_range':[round(min(bounds)/w,4),round(max(bounds)/w,4)]})
 js('evidence/warp-reuse.json',{'passed':True,'source_modified':False,'source_cells':[32,16],'period_ms':800,'small_foot_cue_only':True,'full_body_warp_satisfied':False,'static_marker_required':False,'static_marker_policy':'Preserve both original marker PNGs; not composited into battle preview.','layer':'background -> existing warp light -> monster -> UI','ratios':fractions,'timing_preserved':True,'note':'Binary alpha and fixed center meet technical reuse constraints; picture size does not cover a48/64px body. This is not a battle adoption decision.'})
 js('evidence/geometry-validation.json',{'passed':True,'dependencies':len(deps),'existing_background_files':sum('/battle/backgrounds/'in f['path']for f in deps),'existing_warp_files':sum('/warp-generated-r001/'in f['path']for f in deps),'monsters':40,'unique_placements':len(placements),'seven_theme_cases':len(placements)*7,'min_ui_gap_320':min(p['ui_gap']for p in placements if p['width']==320),'high_scale':'All anchors/origins2x low coordinates','fixture_pngs':24,'new_artwork':0,'catalog_count':82})
 layout='''<svg xmlns="http://www.w3.org/2000/svg" width="960" height="440" viewBox="0 0 960 440"><style>text{font-family:monospace;fill:#ecf3fa} .s{font-size:16px}.h{font-size:22px}</style><rect width="960" height="440" fill="#142233"/><text x="24" y="34" class="h">BATTLE EFFECT / GEOMETRY ONLY / 320px BASIS</text><g transform="translate(24 68) scale(1.2)"><rect width="320" height="240" fill="#344455"/><rect x="96" y="80" width="128" height="80" fill="#536356"/><rect x="136" y="104" width="48" height="48" fill="#8494a4"/><rect x="144" y="112" width="32" height="32" fill="none" stroke="#ffb446"/><path d="M156 128h8m-4-4v8" stroke="#ffb446"/><rect x="144" y="128" width="32" height="32" fill="none" stroke="#6eebc3"/><path d="M156 152h8m-4-4v8" stroke="#6eebc3"/><rect x="16" y="168" width="288" height="64" fill="#1c2b40"/><text x="24" y="198" class="s">UI RESERVED / y168..232</text></g><text x="445" y="100" class="s">Body: alpha bbox midpoint, floor at320</text><text x="445" y="132" class="s">Foot: alpha bottom (grounded152 / lifted132)</text><text x="445" y="178" class="s">Local body anchor32: (16,16)</text><text x="445" y="210" class="s">Local foot anchor32: (16,24)</text><text x="445" y="242" class="s">Cell32 padding2; master64 padding4</text><text x="445" y="288" class="s">Entire cell bottom &lt;=160: UI gap &gt;=8</text><text x="445" y="320" class="s">640 viewport: all coordinates exactly2x</text><text x="24" y="403" class="s">Blocks are probes, not art. Warp: native16/32 foot cue under monster; no full-body warp.</text></svg>'''
 OUT['evidence/layout.svg']=layout.encode()
 return deps

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args();deps=build()
 for p,b in OUT.items():
  target=B/p
  if args.check:assert target.read_bytes()==b,p
  else:target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b)
 report={'passed':True,'outputs':len(OUT),'dependencies':len(deps),'new_artwork':0,'files':[{'path':p,'sha256':sha(b)}for p,b in sorted(OUT.items())]};(B/'evidence/reproduction.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:report[k]for k in ['passed','outputs','dependencies','new_artwork']}))
if __name__=='__main__':main()
