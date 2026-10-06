#!/usr/bin/env python3
"""Read-only floor inventory; writes reports only below this audit batch. --check verifies saved evidence."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json,hashlib,argparse,tempfile
B=Path(__file__).resolve().parents[1];R=B.parents[2]
S=json.loads((B/'scope.json').read_text())
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build(out):
 deps={};rows=[];excluded=[];images={};matrix=[];counts=[];visuals={};checks=0
 def pin(p):
  rel=str(p.relative_to(R));h=sha(p);assert h==S['dependencies_sha256'][rel],rel;deps[rel]=h
 pin(R/'assets/catalog.json');catalog=read(R/'assets/catalog.json');assert len(catalog['collections'])==66
 for size in [32,16]:
  entries=[]
  for region,names in S['regions'].items():
   collection=f'{region}-generated-r001-{size}';cat=next(c for c in catalog['collections'] if c['id']==collection);mp=R/cat['manifest'];pin(mp);m=read(mp);assert m['tile_size']==dict(width=size,height=size)
   atlas_path=mp.parent/m['atlas']['image'];pin(atlas_path);atlas=Image.open(atlas_path).convert('RGBA')
   cp=mp.parent.parent/'source/conversion.json';pin(cp);conv=read(cp);pp=mp.parent.parent/'source/prompts.md';pin(pp)
   assert set(names).issubset({t['name'] for t in m['tiles']})
   for t in m['tiles']:
    if t['name'] not in names:
     excluded.append(dict(collection=collection,id=t['id'],name=t['name'],group=t.get('group'),reason='not a standalone basic floor'))
     continue
    p=mp.parent/t['source']['path'];pin(p);im=Image.open(p).convert('RGBA');a=np.array(im);assert im.size==(size,size);assert np.all(a[:,:,3]==255)
    rect=t['rect'];assert np.array_equal(a,np.array(atlas.crop((rect['x'],rect['y'],rect['x']+size,rect['y']+size)))),p
    key=f'{region}/{t["name"]}';source_key='wood-floor' if t['name']=='wood_floor' else ('dungeon-floor' if region=='dungeon' else 'stone-floor');origin=conv['sources'][source_key]
    floor_type=names[t['name']];row=dict(key=key,size=size,collection=collection,id=t['id'],name=t['name'],floor_type=floor_type,png=str(p.relative_to(R)),png_sha256=sha(p),rgba_sha256=hashlib.sha256(a.tobytes()).hexdigest(),colors=len(np.unique(a.reshape(-1,4),axis=0)),opaque=True,atlas_pixel_match=True,source=t['source'],original_sha256_recorded_in_conversion=origin['sha256'])
    rows.append(row);entries.append((row,a));images[(size,key)]=im
    repeat=Image.new('RGBA',(size*3,size*3))
    for y in range(3):
     for x in range(3):repeat.paste(im,(x*size,y*size))
    visuals[f'evidence/repeat-{size}-{region}-{t["name"]}.png']=repeat.resize((384,384),Image.Resampling.NEAREST)
  assert len(entries)==6
  for i,(a,aa) in enumerate(entries):
   for j,(b,bb) in enumerate(entries):
    ew=int(np.any(aa[:,-1]!=bb[:,0],axis=1).sum());sn=int(np.any(aa[-1]!=bb[0],axis=1).sum());changed=int(np.any(aa!=bb,axis=2).sum());checks+=size*2
    matrix.append(dict(size=size,a=a['key'],b=b['key'],east_west_mismatches=ew,south_north_mismatches=sn,compatible=ew==sn==0,changed_pixels=changed,identical_pixels=changed==0,same_floor_type=a['floor_type']==b['floor_type']))
    if i==j:assert ew==sn==changed==0
  for kind,target in S['minimum_targets'].items():
   selected=[e for e,a in entries if e['floor_type']==kind];distinct=len({e['rgba_sha256'] for e in selected});assert distinct==S['expected_distinct'][kind]
   counts.append(dict(size=size,floor_type=kind,files=len(selected),distinct_pixel_images=distinct,minimum_target=target,minimum_shortfall=max(0,target-distinct),duplicate_files=len(selected)-distinct))
  # Regional compatibility groups; two non-compatible stone families stay separate.
  groups=[dict(name='interior-wood',keys=['interior/wood_floor']),dict(name='interior-stone',keys=['interior/stone_floor']),dict(name='castle-stone',keys=['castle/stone_floor','castle/stone_floor_variant']),dict(name='dungeon-stone',keys=['dungeon/dungeon_floor','dungeon/dungeon_floor_variant'])]
  for g in groups:
   for a in g['keys']:
    for b in g['keys']:assert next(m for m in matrix if m['size']==size and m['a']==a and m['b']==b)['compatible']
   mix=Image.new('RGBA',(size*12,size*9))
   for y in range(9):
    for x in range(12):mix.paste(images[(size,g['keys'][(x+y)%len(g['keys'])])],(x*size,y*size))
   visuals[f'evidence/mixed-{size}-{g["name"]}.png']=mix.resize((576,432),Image.Resampling.NEAREST)
  # Diagnostic only: incompatible interior/castle stone is shown rather than corrected.
  bad=Image.new('RGBA',(size*12,size*9));keys=['interior/stone_floor','castle/stone_floor']
  for y in range(9):
   for x in range(12):bad.paste(images[(size,keys[(x+y)%2])],(x*size,y*size))
  visuals[f'evidence/incompatible-stone-{size}.png']=bad.resize((576,432),Image.Resampling.NEAREST)
 sheet=Image.new('RGB',(1152,448),'#162222');d=ImageDraw.Draw(sheet)
 for size,yy in [(32,0),(16,224)]:
  for i,row in enumerate(r for r in rows if r['size']==size):
   sheet.paste(images[(size,row['key'])].resize((192,192),Image.Resampling.NEAREST),(i*192,yy));d.text((i*192+4,yy+194),f'{i}: {row["collection"].split("-")[0]} ID{row["id"]} / {size}px',fill='white')
 visuals['evidence/contact-sheet.png']=sheet
 assert len(rows)==12 and len(excluded)==380 and checks==3456
 report=dict(format='dq1editor-floor-inventory',version=1,base_commit=S['base_commit'],catalog_collections=66,audit_completed=True,source_files_modified=False,new_assets=0,generation_calls=0,rows=rows,counts=counts,compatibility=matrix,compatibility_groups=groups,edge_pixels_compared=checks,self_repeat_compatible=True,all_pairs_compatible=False,excluded_count=len(excluded),counting_rule='Exact standalone floor names only; distinct decoded RGBA per size; shared originals may yield distinct floors; same type does not imply seamless cross-region mixing.',next_batch=dict(kind='wood_floor',new_variants=1,retain_existing=True,following=dict(kind='dungeon_floor',new_variants=1)))
 data={'inventory.json':report,'excluded-tiles.json':excluded,'source-dependencies.json':dict(base_commit=S['base_commit'],sha256=deps)}
 for name,im in visuals.items():p=out/name;p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
 for name,v in data.items():p=out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
 return list(visuals)+list(data)
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args()
 if a.check:
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);files=build(p)
   for f in files:
    if f.endswith('.png'):assert Image.open(p/f).tobytes()==Image.open(B/f).tobytes(),f
    else:assert read(p/f)==read(B/f),f
 else:files=build(B)
 print(json.dumps(dict(passed=True,files=len(files),basic_floor_pngs=12,excluded_tiles=380,edge_pixels_compared=3456)))
