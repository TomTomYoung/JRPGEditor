#!/usr/bin/env python3
"""Frozen P1 inventory at scope.base_commit. Reads assets; never rewrites them.

First run: --pin /path/to/git-tree-index.json (path -> {sha,size}).
Later: --check reproduces the JSON report against the pinned dependencies.
"""
from pathlib import Path
from PIL import Image
import argparse, hashlib, json

B = Path(__file__).resolve().parents[1]
R = B.parents[2]
S = json.loads((B/'scope.json').read_text())
ap = argparse.ArgumentParser()
ap.add_argument('--pin', type=Path)
ap.add_argument('--check', action='store_true')
args = ap.parse_args()
assert not (args.pin and args.check)
index = json.loads(args.pin.read_text()) if args.pin else None
pinned = None if index else json.loads((B/'source-dependencies.json').read_text())['files']
dependencies = {}

def data(path):
    p = (R/path).resolve() if isinstance(path, str) else path.resolve()
    rel = str(p.relative_to(R.resolve()))
    raw = p.read_bytes()
    meta = dict(bytes=len(raw), git_blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest(), sha256=hashlib.sha256(raw).hexdigest())
    if index:
        assert index[rel]['sha'] == meta['git_blob'], f'Not baseline blob: {rel}'
        assert index[rel]['size'] == len(raw), rel
    else:
        assert pinned[rel] == meta, f'Dependency changed: {rel}'
    dependencies[rel] = meta
    return raw

def read(path):
    return json.loads(data(path))

def img(path):
    from io import BytesIO
    return Image.open(BytesIO(data(path))).convert('RGBA')

catalog = read('assets/catalog.json')
assert len(catalog['collections']) == S['catalog_collections']
collections = {c['id']: c for c in catalog['collections']}
manifests = {cid: read(c['manifest']) for cid,c in collections.items()}
assert len(manifests) == len(collections)
png_checks = {}
atlases = {}

def candidate(cid):
    p = read(collections[cid]['production'])
    assert p['status'] == 'candidate' and p['user_approved'] is False, cid

def tile(cid, tid):
    key = f'{cid}:{tid}'
    if key in png_checks:
        return png_checks[key]
    c,m = collections[cid],manifests[cid]
    t = next(t for t in m['tiles'] if t['id'] == tid)
    folder = (R/c['manifest']).parent
    im = img(folder/t['source']['path'])
    size = m['tile_size']
    assert im.size == (size['width'],size['height']), key
    if cid not in atlases:
        atlases[cid] = img(folder/m['atlas']['image'])
    r = t['rect']
    assert im.tobytes() == atlases[cid].crop((r['x'],r['y'],r['x']+r['w'],r['y']+r['h'])).tobytes(), key
    record = dict(collection=cid,id=tid,name=t['name'],path=str((folder/t['source']['path']).relative_to(R)),
        size=list(im.size),rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest(),atlas_match=True)
    png_checks[key] = record
    return record

autotiles=[]
for purpose, spec in S['autotiles'].items():
    for size in S['sizes']:
        cid = spec['collection_prefix']+f'-{size}'
        m = manifests[cid]
        candidate(cid)
        rules=[]
        for rid in spec['rules']:
            rule = next(r for r in m['autotiles'] if r['id']==rid)
            assert rule['mode']=='bitmask-4'
            assert sorted(map(int,rule['members'])) == list(range(16))
            ids=[rule['members'][str(i)] for i in range(16)]
            assert len(set(ids))==16
            for tid in ids: tile(cid,tid)
            rules.append(dict(id=rid,member_ids=ids,shapes=16))
        if purpose=='interior_wall': assert m['autotiles']==[]
        autotiles.append(dict(purpose=purpose,collection=cid,rules=rules,minimum_status='missing' if purpose=='interior_wall' else 'candidate-present'))

animations=[]
for purpose,spec in S['animations'].items():
    for size in S['sizes']:
        cid=spec['prefix']+f'-{size}';m=manifests[cid];candidate(cid)
        assert len(m['animations'])==spec['loops']
        rows=[]
        for anim in m['animations']:
            assert anim['loop'] is True
            assert len(anim['frames'])==spec['frames']
            assert anim['durations_ms']==[spec['duration_ms']]*spec['frames']
            hashes=[tile(cid,tid)['rgba_sha256'] for tid in anim['frames']]
            # Composite fireplace tiles may stay unchanged; each other whole effect moves.
            if purpose!='fireplace': assert len(set(hashes))==spec['frames'], (cid,anim['id'])
            rows.append(dict(id=anim['id'],frames=anim['frames'],durations_ms=anim['durations_ms'],loop_ms=sum(anim['durations_ms']),distinct_rgba=len(set(hashes))))
        if purpose=='fireplace':
            for floor in ['wood','stone']:
                group=[a for a in m['animations'] if a['id'].startswith('fireplace-'+floor+'-')]
                assert len(group)==4
                states=[tuple(tile(cid,a['frames'][f])['rgba_sha256'] for a in group) for f in range(4)]
                assert len(set(states))==4
        animations.append(dict(purpose=purpose,collection=cid,loops=rows,minimum_status='candidate-present'))

variations=[]
for purpose,spec in S['variations'].items():
    for size in S['sizes']:
        if 'prefix' in spec:
            cid=spec['prefix']+f'-{size}';sources={cid:[t['id']for t in manifests[cid]['tiles']]}
        else: sources={prefix+f'-{size}':ids for prefix,ids in spec['sources'].items()}
        rows=[]
        for cid,ids in sources.items():
            candidate(cid)
            rows.extend(tile(cid,tid) for tid in ids)
        unique=len({t['rgba_sha256']for t in rows})
        assert unique==spec['distinct'][str(size)] and unique>=spec['minimum']
        variations.append(dict(purpose=purpose,size=size,tile_refs=[dict(collection=t['collection'],id=t['id'])for t in rows],ids=len(rows),distinct_rgba=unique,minimum=spec['minimum'],maximum=spec['maximum'],minimum_status='candidate-present',additional_to_maximum=spec['maximum']-unique))

oldscope=read('assets/tilesets/wall-inventory-r001/scope.json')
read('assets/tilesets/wall-inventory-r001/mask-validation.json')
walls=[]
for region in S['wall_regions']:
    for size in S['sizes']:
        cid=f'{region}-generated-r001-{size}';spec=oldscope['regions'][region][str(size)]
        masks=[]
        for tid in spec['primary_ids']:
            t=tile(cid,tid)
            mask=img(f"assets/tilesets/wall-inventory-r001/masks/{region}-{size}-{t['name']}.png").convert('L')
            masks.append([v>0 for v in mask.getdata()])
        for tid in spec['window_ids']:tile(cid,tid)
        common=sum(all(bits)for bits in zip(*masks))
        expected={'town':{32:572,16:130},'interior':{32:0,16:0},'castle':{32:480,16:120},'dungeon':{32:480,16:120}}[region][size]
        assert common==expected
        walls.append(dict(region=region,size=size,basic_ids=spec['primary_ids'],window_ids=spec['window_ids'],wall_rules=spec['wall_autotiles'],common_editable_pixels=common))

castle=[]
for size in S['sizes']:
    cid=f'castle-generated-r001-{size}'
    core=(4,4,28,24)if size==32 else(2,2,14,12)
    images={tid:img(R/tile(cid,tid)['path'])for tid in [0,1,*range(10,26)]}
    assert len({im.crop(core).tobytes() for tid,im in images.items()if tid>=10})==1
    dc=img(R/tile(f'dungeon-generated-r001-{size}',25)['path']).crop(core)
    assert images[25].crop(core).tobytes()!=dc.tobytes()
    palette=sorted({'#%02x%02x%02x'%p[:3]for tid,im in images.items()if tid>=10 for p in im.getdata()})
    checks=0
    edges=lambda im:[list(im.crop((0,0,size,1)).getdata()),list(im.crop((size-1,0,size,size)).getdata()),list(im.crop((0,size-1,size,size)).getdata()),list(im.crop((0,0,1,size)).getdata())]
    bits=[1,2,4,8]
    for mask in range(16):
        e=edges(images[10+mask])
        for side,bit in enumerate(bits):
            opposite=(side+2)%4
            for other in range(16):
                if bool(mask&bit)==bool(other&bits[opposite]):
                    assert e[side]==edges(images[10+other])[opposite];checks+=size
            if not mask&bit:
                for floor in [0,1]: assert e[side]==edges(images[floor])[opposite];checks+=size
    castle.append(dict(size=size,core=list(core),common_core_equal_across_shapes=True,core_equal_to_dungeon=False,base_palette=palette,checked_edge_pixels=checks,edge_mismatches=0,reused_pngs=[tile(cid,tid)for tid in images]))

registered_styles=[]
for cid,m in manifests.items():
    for rule in m.get('autotiles',[]):
        if 'wall' in rule['id'] and any(s in rule['id'] for s in ['damage','moss']):
            registered_styles.append(dict(collection=cid,rule=rule['id'],members=rule['members']))
assert len(registered_styles)==4
assert all(r['collection'].startswith('dungeon-wall-variation-generated-r001-')for r in registered_styles)
assert index or set(dependencies)==set(pinned), 'Dependency set drift'
report=dict(base_commit=S['base_commit'],passed=True,catalog_collections=len(collections),catalog_manifests_checked=len(manifests),
    autotiles=autotiles,animations=animations,variations=variations,walls=walls,registered_wall_style_rules=registered_styles,
    next_castle_preflight=castle,png_atlas_checks=list(png_checks.values()),source_dependency_count=len(dependencies),
    limits=['snapshot of candidate assets, not gameplay or approval','no new image generation, no catalog/source asset edits','prior wall-mask geometry reused and recomputed; no original art re-decoding','no batch-specific display/export browser rerun: assets/UI unchanged; standard browser CI is reported separately'])
outputs={'inventory.json':report,'source-dependencies.json':dict(base_commit=S['base_commit'],files=dict(sorted(dependencies.items())))}
for name,value in outputs.items():
    if args.check: assert json.loads((B/name).read_text())==value, name
    else: (B/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(dict(passed=True,catalog_collections=len(collections),catalog_manifests=len(manifests),source_dependencies=len(dependencies),png_atlas_checks=len(png_checks),next_castle_edge_pixels=sum(c['checked_edge_pixels']for c in castle),outputs=len(outputs))))
