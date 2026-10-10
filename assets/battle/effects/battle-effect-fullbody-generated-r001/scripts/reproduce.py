#!/usr/bin/env python3
"""Deterministic generated-image conversion/composition; no hand-drawn effect pixels."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,hashlib,base64,gzip,io,argparse
B=Path(__file__).resolve().parents[1];R=B.parents[3];OUT={}
def read(p):return json.loads((B/p).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def js(p,v):OUT[p]=(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def png(p,im):
 b=io.BytesIO();im.save(b,format='PNG',optimize=False);OUT[p]=b.getvalue()
def image(p):return Image.open(R/p).convert('RGBA')
C=read('source/conversion.json');N=read('source/production-contract.json');PAL=np.array(read('source/palette.json')['visible_rgb'],np.int32);CORRECTIONS=[]
def corrected(name,before,after):
 a=np.array(before);b=np.array(after);yy,xx=np.where(np.any(a!=b,axis=2));data=''.join(json.dumps([int(x),int(y),a[y,x].tolist(),b[y,x].tolist()],separators=(',',':'))+'\n'for y,x in zip(yy,xx)).encode();p=f'source/corrections/{name}.jsonl.gz';OUT[p]=gzip.compress(data,compresslevel=6,mtime=0);CORRECTIONS.append({'stage':name,'path':p,'dimensions':list(before.size),'changed_pixels':len(xx),'sha256':sha(OUT[p]),'records':'[x,y,beforeRGBA,afterRGBA], all changed pixels, no omission'})
def quant(im,subject):
 pal=PAL[:8]if subject=='warp_fullbody'else PAL[8:];a=np.array(im);out=np.zeros(a.shape,np.uint8);idx=((a[:,:,:3,None].transpose(0,1,3,2).astype(np.int32)-pal)**2).sum(3).argmin(2);out[:,:,:3]=pal[idx];out[:,:,3]=np.where(a[:,:,3]>=128,255,0);out[out[:,:,3]==0]=0;return Image.fromarray(out)
def build():
 deps=read('source-dependencies.json')['files']
 for d in deps:
  data=(B/d['snapshot'] if d['snapshot'] else R/d['path']).read_bytes();assert sha(data)==d['sha256'],d['path'];assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==d['git_blob_sha'],d['path']
 for g in read('source/generation.json')['images']:assert sha((B/g['path']).read_bytes())==g['sha256'],g['id']
 corrected('level_up-v1-v2-generated-edit',Image.open(B/'source/level_up-v1.raw.png').convert('RGBA'),Image.open(B/'source/level_up.raw.png').convert('RGBA'))
 frames={};pixels=[]
 for subject,c in C['subjects'].items():
  raw=Image.open(B/f'source/{subject}.raw.png').convert('RGBA');assert sha((B/f'source/{subject}.raw.png').read_bytes())==c['raw_sha256'];assert list(raw.size)==c['raw_size'];kept=np.zeros((raw.height,raw.width),bool)
  for f,crop in enumerate(c['crops']):
   x0,y0,x1,y1=crop;kept[max(0,y0):min(raw.height,y1),max(0,x0):min(raw.width,x1)]=True;original=raw.crop(crop);a=np.array(original);a[:,:,3]=np.where(a[:,:,3]>=128,255,0);a[a[:,:,3]==0]=0;normalized=Image.fromarray(a);corrected(f'{subject}-f{f}-crop-alpha',original,normalized);png(f'source/masks/{subject}-f{f}.png',normalized.getchannel('A'))
   prepared=Image.new('RGBA',(160,160));prepared.paste(normalized.resize(c['fit'],Image.Resampling.BOX),c['offset'])
   master=quant(prepared,subject);corrected(f'{subject}-f{f}-160',prepared,master);down=master.resize((80,80),Image.Resampling.BOX);small=quant(down,subject);corrected(f'{subject}-f{f}-80',down,small)
   for size,im in [(160,master),(80,small)]:
    a=np.array(im);alpha=a[:,:,3];ys,xs=np.where(alpha>0);bb=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1];pad=8 if size==160 else 4;assert min(bb[:2])>=pad and max(bb[2:])<=size-pad,(subject,f,size,bb);assert set(np.unique(alpha))=={0,255};assert np.all(a[alpha==0]==0);assert set(map(tuple,a[alpha>0,:3])).issubset(set(map(tuple,PAL)))
    frames[(size,subject,f)]=im;png(f'generated-{size}/source/{subject}_f{f}.png',im);pixels.append({'size':size,'subject':subject,'frame':f,'bbox':bb,'anchor':N[f'anchors{size}'][subject],'visible_pixels':int((alpha>0).sum()),'visible_colors':len(set(map(tuple,a[alpha>0,:3]))),'rgba_sha256':sha(im.tobytes()),'no_recenter':True})
  assert not np.any((np.array(raw)[:,:,3]>=128)&~kept),subject+' crop clips visible art'
  for size in [160,80]:assert len({frames[(size,subject,f)].tobytes()for f in range(6)})==6
 for size in [160,80]:
  for subject in N['subjects']:
   counts=[p['visible_pixels']for p in pixels if p['size']==size and p['subject']==subject];peak=3;assert counts[peak]>counts[0] and counts[peak]>counts[5],(size,subject,counts)
 collections=[]
 for size in [160,80]:
  cid=f'{B.name}-{size}';atlas=Image.new('RGBA',(size*6,size*2));tiles=[];animations=[]
  for row,subject in enumerate(N['subjects']):
   for f in range(6):
    atlas.paste(frames[(size,subject,f)],(f*size,row*size));tiles.append({'id':row*6+f,'name':f'{subject}_f{f}','group':subject,'tags':['candidate','generated','battle-effect','animation','overlay'],'rect':{'x':f*size,'y':row*size,'w':size,'h':size},'source':{'kind':'generated','path':f'source/{subject}_f{f}.png','derived':size==80,'original_repository_path':f'assets/battle/effects/{B.name}/source/{subject}.raw.png','conversion_repository_path':f'assets/battle/effects/{B.name}/source/conversion.json','prompts_repository_path':f'assets/battle/effects/{B.name}/source/prompts.md'}})
   animations.append({'id':subject,'frames':list(range(row*6,row*6+6)),'durations_ms':N['durations_ms'][subject],'loop':False})
  png(f'generated-{size}/atlas.png',atlas);js(f'generated-{size}/manifest.json',{'format':'dq1editor-tileset','version':1,'tileset_id':cid,'name':f'戦闘effect 全身ワープ・レベルアップ / {size}px / candidate','tile_size':{'width':size,'height':size},'atlas':{'image':'atlas.png','width':size*6,'height':size*2,'margin':0,'spacing':0,'packing':'row-major'},'tiles':tiles,'animations':animations,'autotiles':[],'groups':[{'id':s,'name':s}for s in N['subjects']],'provenance':{'method':'generated-image-to-pixels','status':'candidate','user_approved':False}});js(f'generated-{size}/production.json',{'format':'dq1editor-content-batch','version':1,'batch':B.name,'collection_id':cid,'status':'candidate','user_approved':False,'tile_size':size,'derived':size==80,'tiles':12,'representatives':2,'animations':2,'autotiles':0,'generation_calls_completed':3,'raw_versions':3,'new_effect_uses':2,'limitations':['Foreground full-body envelopes only; approved monster alpha unchanged.','loop=false holds last frame in native library/editor. Batch preview hides after total and repeats with200ms blank.','No game triggers,target selection,damage/poison logic,status icons,sound or adoption.']});js(f'generated-{size}/sample-map.json',{'format':'dq1editor-tileset-preview','version':1,'name':'全身ワープ・レベルアップ 全12コマ','width':6,'height':2,'cells':[{'x':i%6,'y':i//6,'tile_id':i}for i in range(12)]});collections.append({'id':cid,'name':f'戦闘effect 全身ワープ・レベルアップ {size}px candidate','kind':'tileset','manifest':f'assets/battle/effects/{B.name}/generated-{size}/manifest.json','production':f'assets/battle/effects/{B.name}/generated-{size}/production.json','sample':f'assets/battle/effects/{B.name}/generated-{size}/sample-map.json'})
  panel=Image.new('RGBA',atlas.size);d=ImageDraw.Draw(panel)
  for y in range(0,panel.height,8):
   for x in range(0,panel.width,8):d.rectangle((x,y,x+7,y+7),fill=(38,50,64,255)if(x//8+y//8)%2 else(66,80,95,255))
  panel.alpha_composite(atlas);png(f'evidence/atlas-{size}-native.png',panel);png(f'evidence/atlas-{size}-4x.png',panel.resize((panel.width*4,panel.height*4),Image.Resampling.NEAREST))
 js('collections.json',{'collections':collections});js('source/corrections.json',{'stages':CORRECTIONS,'total_changed_pixels':sum(x['changed_pixels']for x in CORRECTIONS),'manual_paint':False,'no_per_frame_recenter':True})
 js('evidence/pixel-validation.json',{'passed':True,'frames':pixels,'all_frames_distinct':True,'visible_rgb_total':len({tuple(c)for im in frames.values()for c in np.array(im)[:,:,:3][np.array(im)[:,:,3]>0]}),'binary_alpha':True,'transparent_rgb_zero':True,'peak_coverage_exceeds_onset_and_residual':True,'padding160':8,'padding80':4,'crop_no_nonzero_alpha128_lost':True})

 motion=[]
 for size in [160,80]:
  for subject in N['subjects']:
   centers=[float(np.where(np.array(frames[size,subject,f])[:,:,3]>0)[0].mean())for f in range(6)]
   assert all(b<a for a,b in zip(centers,centers[1:])),(size,subject,centers)
   scale=size//80;peak=frames[size,subject,3];bb=peak.getbbox();assert bb[0]<=10*scale and bb[1]<=5*scale and bb[2]>=71*scale and bb[3]>=72*scale,(subject,size,bb)
   core=np.array(peak)[25*scale:55*scale,30*scale:50*scale,3];assert not np.any(core),('peak center not open',subject,size)
   motion.append({'size':size,'subject':subject,'visible_alpha_y_centroids':centers,'direction':'upward growth then upward fade','fixed_anchor':N[f'anchors{size}'][subject],'peak_bbox':list(bb),'center_clear_rect':[30*scale,25*scale,50*scale,55*scale]})
  kinds=['warp_fullbody','map_warp','level_up','heal','buff'];panel=Image.new('RGBA',(size*6+200,5*(size+30)+40),(28,41,56,255));d=ImageDraw.Draw(panel);d.text((8,8),'GENERATED FULLBODY CANDIDATES / EXISTING ART AT NATIVE SIZE',fill='white')
  for row,kind in enumerate(kinds):
   y=32+row*(size+30);d.text((8,y),kind+(' / NEW'if kind in N['subjects']else' / EXISTING'),fill='white')
   for f in range(6 if kind in N['subjects']else 4):
    if kind in N['subjects']:im=frames[size,kind,f]
    elif kind=='map_warp':im=image(f'assets/objects/warp-generated-r001/generated-{size//5}/source/warp_light_f{f}.png')
    else:
     prior='battle-effect-basic-generated-r001'if kind=='heal'else'battle-effect-status-generated-r001';im=image(f'assets/battle/effects/{prior}/generated-{size*2//5}/source/{kind}_f{f}.png')
    panel.alpha_composite(im,(200+f*size+(size-im.width)//2,y+size-im.height));d.text((202+f*size,y+size+4),f'f{f}',fill='white')
  png(f'evidence/comparison-{size}.png',panel)
 js('evidence/motion-validation.json',{'passed':True,'artwork_motion_validated':True,'frames':motion,'no_per_frame_recenter':True})
 inv=read('source/approved-inventory.json');poses=read('source/monster-placements.json')['placements'];themes=read('source/themes.json');layout=read('source/background-layout.json');positions=[]
 for p in [p for p in poses if p['width']==320]:
  l,t,r,b=p['visible_rect'];center=[(l+r)//2,(t+b)//2]
  for subject in N['subjects']:
   target=[center[0],b];local=N['anchors80'][subject];origin=[target[i]-local[i]for i in [0,1]]
   for scale in [1,2]:
    rect=[origin[0]*scale,origin[1]*scale,(origin[0]+80)*scale,(origin[1]+80)*scale];assert rect[0]>=0 and rect[2]<=320*scale and rect[1]>=0 and rect[3]<=164*scale;positions.append({'monster':p['id'],'effect':subject,'width':320*scale,'scale':scale,'target':[v*scale for v in target],'origin':[v*scale for v in origin],'cell_rect':rect,'cell':80*scale,'local_anchor':[v*scale for v in local],'ui_gap':168*scale-rect[3],'layer':'over-monster'})

 coverage=[]
 for ep in positions:
  p=next(p for p in poses if p['id']==ep['monster']and p['width']==ep['width']);m=next(m for m in inv['approved']if m['id']==ep['monster']);alpha=image(m['path']).getchannel('A');bb=alpha.getbbox();scale=ep['scale'];actual=[(bb[0]*scale+p['draw_origin'][0]),(bb[1]*scale+p['draw_origin'][1]),(bb[2]*scale+p['draw_origin'][0]),(bb[3]*scale+p['draw_origin'][1])];assert actual==p['visible_rect'];fx=frames[ep['cell'],ep['effect'],3].getbbox();x,y=ep['origin'];visible=[fx[0]+x,fx[1]+y,fx[2]+x,fx[3]+y];clearance=[actual[0]-visible[0],actual[1]-visible[1],visible[2]-actual[2],visible[3]-actual[3]];assert min(clearance)>=4*scale,(ep['monster'],ep['effect'],clearance);coverage.append({'monster':ep['monster'],'effect':ep['effect'],'width':ep['width'],'body_rect':actual,'peak_extent':visible,'clearance':clearance})
 js('evidence/body-coverage.json',{'passed':True,'cases':coverage,'minimum_clearance320':min(min(c['clearance'])for c in coverage if c['width']==320),'scope':'Peak bbox encloses body; sparse overlay does not erase character alpha. Center30..50,25..55 at80 remains transparent.'})
 js('placements.json',{'cases':positions,'unique_cases':len(positions),'background_invariant_cases':len(positions)*7,'passed':True});position_map={(p['width'],p['monster'],p['effect']):p for p in positions};pose_map={(p['width'],p['id']):p for p in poses};sprites={m['id']:image(m['path'])for m in inv['approved']};patches={};cases=[];uis={};examples=[]
 for width in [320,640]:
  scale=width//320;size=80*scale;u=Image.new('RGBA',(width,240*scale));uiSize=16*scale;up=f'assets/ui/ui-basic-generated-r001/generated-{uiSize}';um=json.loads((R/up/'manifest.json').read_text());ut={t['id']:image(up+'/'+t['source']['path'])for t in um['tiles']}
  for panel in layout['panels']:
   l,t=panel['rect'][:2];w,h=panel['cells']
   for yy in range(h):
    for xx in range(w):row=0 if yy==0 else 2 if yy==h-1 else 1;col=0 if xx==0 else 2 if xx==w-1 else 1;u.alpha_composite(ut[row*3+col],(l*scale+xx*uiSize,t*scale+yy*uiSize))
  u.alpha_composite(ut[9],(32*scale,184*scale));uis[width]=u
  for theme in themes:
   bg=image(theme['paths'][str(width)]);contact=Image.new('RGBA',(10*96*scale,8*128*scale),(20,30,42,255));draw=ImageDraw.Draw(contact);contact_index=[]
   for mi,m in enumerate(inv['approved']):
    sprite=sprites[m['id']].resize((m['size'][0]*scale,m['size'][1]*scale),Image.Resampling.NEAREST);p=pose_map[(width,m['id'])];base=bg.copy();base.alpha_composite(sprite,p['draw_origin']);semi=any(a not in [0,255]for a in m['alpha_values'])
    for si,subject in enumerate(N['subjects']):
     ep=position_map[(width,m['id'],subject)];gifframes=[]
     for f in range(6):
      out=base.copy();out.alpha_composite(frames[(size,subject,f)],ep['origin']);out.alpha_composite(u);row={'key':f'{width}/{theme["id"]}/{m["id"]}/{subject}/{f}','width':width,'theme':theme['id'],'monster':m['id'],'effect':subject,'frame':f,'rgba_sha256':sha(out.tobytes()),'semi_alpha':semi,'patch':None}
      if semi:
       x,y=p['draw_origin'];patch=out.crop((x,y,x+sprite.width,y+sprite.height));pb=patch.tobytes();ph=sha(pb);patches[ph]={'size':list(patch.size),'rgba_base64':base64.b64encode(pb).decode()};row['patch']=ph
      cases.append(row)
      if f==3:
       ix=mi*2+si;cx=(ix%10)*96*scale;cy=(ix//10)*128*scale;contact.paste(out.crop((112*scale,56*scale,208*scale,168*scale)),(cx,cy));draw.text((cx+2,cy+113*scale),f'{mi:02d} {subject[:3]}',fill=(236,242,249,255));contact_index.append({'cell':ix,'monster':m['id'],'effect':subject,'frame':f})
      example_theme={'warp_fullbody':'castle_interior','level_up':'field'}[subject]
      if m['id']=='grave_hound'and theme['id']==example_theme:
       png(f'evidence/example-{width}-{subject}-f{f}.png',out);gifframes.append(out.convert('RGB'))
     if gifframes:
      blank=base.copy();blank.alpha_composite(u);gifframes.append(blank.convert('RGB'));buffer=io.BytesIO();gifframes[0].save(buffer,format='GIF',save_all=True,append_images=gifframes[1:],duration=N['durations_ms'][subject]+[200],loop=0,disposal=2);OUT[f'evidence/example-{width}-{subject}-repeat.gif']=buffer.getvalue();examples.append({'width':width,'effect':subject,'theme':theme['id'],'monster':m['id'],'animation':'source nonloop; GIF adds200ms blank and repeats for review'})
   png(f'evidence/contact-{width}-{theme["id"]}.png',contact);js(f'evidence/contact-{width}-{theme["id"]}.json',{'native_crop':[112,56,208,168],'scale':scale,'columns':10,'rows':8,'includes_ui_top':False,'index':contact_index})
 OUT['evidence/semi-alpha-patches.json.gz']=gzip.compress(json.dumps(patches,separators=(',',':')).encode(),mtime=0)
 js('evidence/composite-hashes.json',{'cases':cases,'count':len(cases),'patches':'semi-alpha-patches.json.gz','patch_policy':'Only for original6 semi-alpha monsters. Reference patches are Pillow final composite RGBA over unchanged sprite source canvas. Replace this region and hash full browser canvas to require all other pixels exact; allow original semi-alpha pixels RGB delta<=1, exact alpha.','unique_patches':len(patches)})
 js('evidence/geometry-validation.json',{'passed':True,'unique_placements':len(positions),'seven_theme_cases':len(positions)*7,'all_frame_composites':len(cases),'monsters':40,'themes':7,'subjects':2,'sizes':[160,80],'min_ui_gap_320':min(p['ui_gap']for p in positions if p['width']==320),'per_use_min_ui_gap_320':{s:min(p['ui_gap']for p in positions if p['width']==320 and p['effect']==s)for s in N['subjects']},'examples':examples,'dependency_count':len(deps),'prior_scope_files':sum('/battle-effect-scope-r001/'in f['path']for f in deps),'prior_background_files':sum('/battle/backgrounds/'in f['path']for f in deps),'prior_warp_files':sum('/warp-generated-r001/'in f['path']for f in deps)})
 return len(deps)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args();dependencies=build()
 for p,b in OUT.items():
  out=B/p
  if a.check:assert out.read_bytes()==b,p
  else:out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(b)
 report={'passed':True,'outputs':len(OUT),'dependencies':dependencies,'files':[{'path':p,'sha256':sha(b)}for p,b in sorted(OUT.items())]};(B/'evidence/reproduction.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'passed':True,'outputs':len(OUT),'dependencies':dependencies,'composites':6720,'correction_pixels':sum(c['changed_pixels']for c in CORRECTIONS)}))
if __name__=='__main__':main()
