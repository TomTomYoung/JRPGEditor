#!/usr/bin/env python3
"""Verify archived scope inputs and rebuild evidence; no generation or production writes."""
from pathlib import Path
import argparse, hashlib, io, json
import numpy as np
from PIL import Image

B=Path(__file__).resolve().parents[1];R=B.parents[2];OUT={}
def read(p):return json.loads(p.read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def js(p,v):OUT[p]=(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def png(p,im):
    out=io.BytesIO();im.save(out,format='PNG');OUT[p]=out.getvalue()

baseline=read(B/'source/baseline.json');next_batch=read(B/'next-batch.json');scope=read(B/'scope.json')
dependencies=[]
for entry in baseline['entries']:
    data=(B/entry['snapshot'] if entry['snapshot'] else R/entry['path']).read_bytes()
    assert sha(data)==entry['sha256'],entry['path']
    assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==entry['git_blob']
    dependencies.append(dict(path=entry['path'],snapshot=entry['snapshot'],sha256=sha(data),git_blob=entry['git_blob']))
js('evidence/dependencies.json',dict(passed=True,inputs=len(dependencies),base_commit=baseline['base_commit'],entries=dependencies))
catalog=read(B/'source/assets--catalog.json');assert len(catalog['collections'])==96
order=baseline['roster_order'];rows=[];pairs=[];images={};roster=[]
for key in order:
    for size in [32,16]:
        c=next(c for c in catalog['collections'] if c['id']==f'{key}-generated-r001-{size}')
        m=read(R/c['manifest']);folder=(R/c['manifest']).parent;atlas=Image.open(folder/m['atlas']['image']).convert('RGBA')
        colors=set();by_id={};assert len(m['tiles'])==8 and len(m['animations'])==4
        for t in m['tiles']:
            im=Image.open(folder/t['source']['path']).convert('RGBA');a=np.array(im);assert im.size==(size,size)
            assert set(np.unique(a[:,:,3]))=={0,255};assert not np.any(a[a[:,:,3]==0])
            box=im.getbbox();assert box[3]==(30 if size==32 else 15),(key,size,t['id'],box)
            assert 0<box[0]<box[2]<size and 0<box[1]
            r=t['rect'];assert im.tobytes()==atlas.crop((r['x'],r['y'],r['x']+size,r['y']+size)).tobytes()
            colors.update(map(tuple,a[a[:,:,3]>0,:3].tolist()));by_id[t['id']]=a;images[key,size,t['id']]=im
            rows.append(dict(collection=c['id'],id=t['id'],bounds=list(box),rgba_sha256=sha(im.tobytes()),atlas_match=True))
        assert len(colors)<=16,(key,size,len(colors))
        for anim in m['animations']:
            assert anim['durations_ms']==[180,180] and anim['loop'] and len(anim['frames'])==2
            a,z=[by_id[i] for i in anim['frames']];delta=np.any(a!=z,axis=2);lower=int(delta[size//2:,:].sum());assert lower>0
            pairs.append(dict(collection=c['id'],animation=anim['id'],changed_pixels=int(delta.sum()),lower_half_changed_pixels=lower))
        roster.append(dict(key=key,size=size,frames=8,palette_colors=len(colors),anchor=[size//2,30 if size==32 else 15]))
for size in [32,16]:
    for phase in [0,1]:
        im=Image.new('RGBA',(size*4,size*7),(205,208,211,255))
        for y,key in enumerate(order):
            for x in range(4):im.alpha_composite(images[key,size,2*x+phase],(x*size,y*size))
        png(f'evidence/roster-{size}-f{phase}.png',im)
        png(f'evidence/roster-{size}-f{phase}-4x.png',im.resize((im.width*4,im.height*4),Image.Resampling.NEAREST))
js('evidence/walking-pixels.json',dict(passed=True,source_pngs=112,atlases=14,atlas_checks=112,phase_pairs=56,minimum_lower_half_changes=min(p['lower_half_changed_pixels'] for p in pairs),row_order=order,column_order=['down','left','right','up'],roster=roster,frames=rows,pairs=pairs))
geometry=[]
for size in [32,16]:
    allowed=next_batch['allowed_visible_bounds'][str(size)];anchor=next_batch['anchor'][str(size)]
    assert anchor==[size//2,allowed[3]] and next_batch['bottom_visible_y'][str(size)]==allowed[3]-1
    assert allowed[3]-allowed[1]==next_batch['target_max_height'][str(size)]
    assert all(0<v<size for v in allowed) and allowed[0]<allowed[2] and allowed[1]<allowed[3]
    cells=[]
    for name,ident in next_batch['ids'].items():
        x,y=(ident//2)*size,(ident%2)*size
        cells.append(dict(id=ident,name=name,cell=[x,y,x+size,y+size],visible=[x+allowed[0],y+allowed[1],x+allowed[2],y+allowed[3]],anchor=[x+anchor[0],y+anchor[1]]))
    assert len(cells)==8
    for i,a in enumerate(cells):
        for b in cells[i+1:]:
            u,v=a['visible'],b['visible'];assert not(max(u[0],v[0])<min(u[2],v[2]) and max(u[1],v[1])<min(u[3],v[3]))
    geometry.append(dict(size=size,atlas=[4*size,2*size],allowed_visible_bounds=allowed,anchor=anchor,max_height=allowed[3]-allowed[1],cells=cells))
assert geometry[0]['allowed_visible_bounds']==[x*2 for x in geometry[1]['allowed_visible_bounds']]
assert next_batch['handheld_item'] is None and next_batch['catalog_after']==98 and scope['generation_calls']==0
js('evidence/geometry.json',dict(passed=True,status='planned bounds only; mage sprite does not exist',sizes=geometry,planned_cells=16,pairwise_nonoverlap_checks=56,scale_rule='min(28/max_height,24/max_width), same isotropic scale for all8, floor integer sizes'))
parts=['<svg xmlns="http://www.w3.org/2000/svg" width="620" height="400" viewBox="0 0 620 400">','<rect width="620" height="400" fill="#192634"/>','<g font-family="sans-serif" font-size="14" fill="#edf2f5">','<text x="24" y="25">MAGE / PLANNED BOUNDS ONLY / NO SPRITE PRODUCED</text>']
for i,size in enumerate([32,16]):
    x=24+i*304;y=65;k=256/size;v=next_batch['allowed_visible_bounds'][str(size)];a=next_batch['anchor'][str(size)]
    parts.extend([f'<text x="{x}" y="50">{size} x {size} cell / {int(k)}x diagram</text>',f'<rect x="{x}" y="{y}" width="256" height="256" fill="#263a4e" stroke="#8699ac"/>'])
    for n in range(1,size):
        parts.append(f'<path d="M {x+n*k} {y} v 256 M {x} {y+n*k} h 256" stroke="#3a5063" stroke-width="0.5"/>')
    parts.extend([f'<rect x="{x+v[0]*k}" y="{y+v[1]*k}" width="{(v[2]-v[0])*k}" height="{(v[3]-v[1])*k}" fill="#dec474" fill-opacity="0.16" stroke="#dec474" stroke-width="2"/>',f'<path d="M {x} {y+a[1]*k} h 256" stroke="#67d2c7" stroke-dasharray="4 4"/>',f'<circle cx="{x+a[0]*k}" cy="{y+a[1]*k}" r="4" fill="#67d2c7"/>',f'<text x="{x}" y="346">Bounds: [{v[0]}, {v[1]}, {v[2]}, {v[3]})</text>',f'<text x="{x}" y="369">Foot: ({a[0]}, {a[1]}) / last pixel y{v[3]-1}</text>'])
parts.extend(['</g></svg>']);OUT['evidence/dimensions.svg']=('\n'.join(parts)+'\n').encode()
contexts=[]
for c in next_batch['contexts']:
    for size in [32,16]:
        folder=R/f"assets/tilesets/{c['batch']}/generated-{size}";m=read(folder/'manifest.json');ids=[c['floor'],c.get('wall'),c.get('door')]+c.get('stairs',[])
        for t in m['tiles']:
            if t['id'] in ids:
                p=folder/t['source']['path'];im=Image.open(p).convert('RGBA');assert im.size==(size,size)
                contexts.append(dict(region=c['key'],size=size,id=t['id'],path=str(p.relative_to(R)),rgba_sha256=sha(im.tobytes())))
js('evidence/context-inputs.json',dict(passed=True,regions=5,decoded_references=len(contexts),references=contexts,mage_composites_produced=False))
report=dict(passed=True,outputs_including_report=len(OUT)+1,files=[dict(path=p,sha256=sha(v),bytes=len(v)) for p,v in sorted(OUT.items())]);js('evidence/reproduction.json',report)
ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args()
for name,data in OUT.items():
    p=B/name
    if args.check:assert p.read_bytes()==data,name
    else:p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
print(json.dumps(dict(passed=True,dependencies=len(dependencies),walking_pngs=112,atlases=14,phase_pairs=56,context_references=len(contexts),outputs=len(OUT),production_pngs_added=0)))
