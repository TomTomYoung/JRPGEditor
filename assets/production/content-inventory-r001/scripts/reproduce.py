#!/usr/bin/env python3
"""Read current baseline, audit existing walking pixels, reproduce inventory evidence."""
from pathlib import Path
import argparse,hashlib,io,json,re
import numpy as np
from PIL import Image
B=Path(__file__).resolve().parents[1];R=B.parents[2];OUTPUTS={}
def read(p):return json.loads(p.read_text())
def sha(data):return hashlib.sha256(data).hexdigest()
def js(name,value):OUTPUTS[name]=(json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
def png(name,im):
 out=io.BytesIO();im.save(out,format='PNG');OUTPUTS[name]=out.getvalue()
baseline=read(B/'source/baseline.json');dependencies=[]
for entry in baseline['entries']:
 p=B/entry['snapshot'] if entry['snapshot'] else R/entry['path'];data=p.read_bytes();assert sha(data)==entry['sha256'],entry['path'];assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==entry['git_blob'];dependencies.append(dict(path=entry['path'],read_from=str(p.relative_to(R)),git_blob=entry['git_blob'],sha256=sha(data)))
js('evidence/dependencies.json',dict(passed=True,base_commit=baseline['base_commit'],inputs=len(dependencies),files=dependencies))
catalog=read(R/'assets/catalog.json');rows=[];pairs=[];images={};order=['hero','villager','soldier','merchant','priest'];characters=[]
for key in order:
 for size in [32,16]:
  c=next(c for c in catalog['collections'] if c['id']==f'{key}-generated-r001-{size}');m=read(R/c['manifest']);folder=(R/c['manifest']).parent;atlas=Image.open(folder/m['atlas']['image']).convert('RGBA');colors=set();by_id={};assert len(m['tiles'])==8 and len(m['animations'])==4
  for t in m['tiles']:
   im=Image.open(folder/t['source']['path']).convert('RGBA');a=np.array(im);assert im.size==(size,size);assert set(np.unique(a[:,:,3]))=={0,255};assert not np.any(a[a[:,:,3]==0]);box=im.getbbox();assert box[3]==size-(2 if size==32 else 1),(key,size,t['id'],box)
   r=t['rect'];assert im.tobytes()==atlas.crop((r['x'],r['y'],r['x']+size,r['y']+size)).tobytes();colors.update(map(tuple,a[a[:,:,3]>0,:3].tolist()));by_id[t['id']]=a;images[(key,size,t['id'])]=im
   rows.append(dict(collection=c['id'],id=t['id'],name=t['name'],bounds=list(box),rgba_sha256=sha(a.tobytes()),atlas_match=True))
  assert len(colors)<=16,(key,size,len(colors))
  for animation in m['animations']:
   a,b=[by_id[i] for i in animation['frames']];assert len(animation['frames'])==2 and animation['durations_ms']==[180,180] and animation['loop'];different=np.any(a!=b,axis=2);lower=int(different[size//2:,:].sum());assert lower>0
   pairs.append(dict(collection=c['id'],animation=animation['id'],changed_pixels=int(different.sum()),lower_half_changed_pixels=lower,period_ms=360))
  characters.append(dict(key=key,size=size,palette_colors=len(colors),frames=8,anchor=[size//2,size-(2 if size==32 else 1)]))
for size in [32,16]:
 for phase in [0,1]:
  sheet=Image.new('RGBA',(4*size,5*size),(24,36,56,255))
  for row,key in enumerate(order):
   for direction in range(4):sheet.alpha_composite(images[(key,size,direction*2+phase)],(direction*size,row*size))
  png(f'evidence/roster-{size}-phase{phase}.png',sheet)
js('evidence/walking-pixels.json',dict(passed=True,decoded_source_pngs=len(rows),decoded_atlases=10,source_atlas_matches=len(rows),characters=characters,frames=rows,phase_pairs=pairs,minimum_lower_half_changes=min(x['lower_half_changed_pixels'] for x in pairs),row_order=order,column_order=['down','left','right','up']))
matches=[];pattern=re.compile(r'item_id|requires_item|shop_id|\bweapons?\b|\barmou?rs?\b|\bequipment\b|道具|武器|防具',re.I)
for name in baseline['code_paths']:
 for line,text in enumerate((R/name).read_text().splitlines(),1):
  if pattern.search(text):matches.append(dict(path=name,line=line,text=text.strip()))
assert any(x['path']=='index.html' and 'magic_key' in x['text'] for x in matches)
js('evidence/item-definition-search.json',dict(base_commit=baseline['base_commit'],scope='41 tracked application/build HTML/JS/MJS/JSON files outside assets, doc and tests; source paths are recorded in baseline.json',files_scanned=len(baseline['code_paths']),pattern=pattern.pattern,matches=matches,manual_conclusion='アプリの宝箱item_id・扉requires_item/magic_key・shop_idの参照はある。網羅的な道具/武器/防具の品目表とicon対応表は、この範囲と登録catalogで確認できない。総必要icon数を確定しない。'))
next_batch=read(B/'next-batch.json');backlog=read(B/'backlog.json');assert len(backlog['regional_extra_design_slots'])==25;assert sum(x['status']=='candidate-produced' for x in backlog['regional_extra_design_slots'])==1;assert next_batch['catalog_after']==94 and next_batch['total_png_tiles']==16
js('evidence/selection-validation.json',dict(passed=True,selected=next_batch['archetype'],reason='既存の優先順で最初の未制作移動NPC',existing_mobile_npc=['villager_male','soldier_guard','merchant','priest_healer'],remaining_mobile_npc=['villager_female','elder','mage','child'],regional_design_slots=25,existing_brazier_reused=1,new_regional_png_count=None,item_icon_count=None,current_catalog=92,planned_catalog=94,production_pngs_added=0))
report=dict(passed=True,outputs_including_report=len(OUTPUTS)+1,files=[dict(path=p,sha256=sha(b),bytes=len(b)) for p,b in sorted(OUTPUTS.items())]);js('evidence/reproduction.json',report)
parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
for name,data in OUTPUTS.items():
 p=B/name
 if args.check:assert p.read_bytes()==data,name
 else:p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
print(json.dumps(dict(passed=True,inputs=len(dependencies),source_pngs=len(rows),atlases=10,phase_pairs=len(pairs),outputs=len(OUTPUTS))))
