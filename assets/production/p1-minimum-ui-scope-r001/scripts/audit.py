#!/usr/bin/env python3
"""Frozen P1 minimum inventory and UI production-scope audit. No image generation.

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
    raw = ((B/'source'/(p.name+'.txt')).read_bytes() if rel in ['doc/asset-production-plan.md','doc/asset-missing-list.md'] else p.read_bytes())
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
        autotiles.append(dict(purpose=purpose,collection=cid,rules=rules,minimum_status='candidate-present'))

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

# Original perimeter and doors are still manual; partition collection copies them byte-for-byte.
legacy=[]
for size in S['sizes']:
    cid=f'interior-generated-r001-{size}'
    pcid=f'interior-wall-autotile-generated-r001-{size}'
    assert manifests[cid]['autotiles']==[]
    ids=[0,1,2,3,*range(10,18),*range(30,38),50,51,52,53]
    for tid in ids:
        old,new=tile(cid,tid),tile(pcid,tid)
        assert data(old['path'])==data(new['path'])
    legacy.append(dict(size=size,manual_wall_ids=[3,*range(10,18),*range(30,38)],reused_ids=ids,byte_equal=True))
styles=[]
for cid,m in manifests.items():
    for rule in m.get('autotiles',[]):
        if 'wall' in rule['id'] and any(s in rule['id'] for s in ['damage','moss']):
            styles.append(dict(collection=cid,rule=rule['id'],members=rule['members']))
assert len(styles)==8
assert {v['collection'].split('-wall-')[0]for v in styles}=={'castle','dungeon'}
# Previously executed browser/pixel checks are supporting history, not rerun results.
prior=[]
for prefix in ['castle-wall-variation-generated-r001','interior-wall-autotile-generated-r001']:
    for name in ['pixel-validation','manifest-validation','reproduction-validation','browser-validation']:
        path=f'assets/tilesets/{prefix}/evidence/{name}.json'
        v=read(path);assert v['passed'] is True
        prior.append(dict(path=path,passed=True,executed_this_batch=False))

scan=json.loads((B/'source/repository-scan.json').read_text())
assert scan['base_commit']==S['base_commit'] and not scan['tree_was_truncated']
assert scan['ui_asset_paths']==[]
contract=json.loads((B/'consumer-contract.json').read_text())
code={p:data(p).decode('utf-8')for p in scan['runtime_files']}
assert len(code)==36
for term in contract['absence_terms']:
    assert not any(term.lower() in source.lower()for source in code.values()),term
for finding in contract['findings']:
    for evidence in finding['evidence']:
        assert evidence['contains'] in code[evidence['path']],evidence
data('doc/asset-production-plan.md')
data('doc/asset-missing-list.md');data('doc/gui-inventory.md')
assert not any(c['id'].startswith('ui-') or c['manifest'].startswith('assets/ui/')for c in catalog['collections'])
ui_inventory=dict(base_commit=S['base_commit'],runtime_files=list(code),runtime_files_scanned=len(code),existing_ui_asset_paths=scan['ui_asset_paths'],terms_absent=contract['absence_terms'],consumer_findings=contract['findings'],existing_game_ui_image_loader_found=False,catalog_collections_unchanged=76,new_ui_assets=0,new_generations=0,limits=contract['limits'])

assert index or set(dependencies)==set(pinned),'Dependency set drift'
report=dict(base_commit=S['base_commit'],passed=True,catalog_collections=len(collections),catalog_manifests_checked=len(manifests),
    autotiles=autotiles,animations=animations,variations=variations,legacy_interior=legacy,registered_wall_style_rules=styles,
    png_atlas_checks=list(png_checks.values()),source_dependency_count=len(dependencies),prior_batch_evidence=prior,
    decision=dict(p1_minimum_candidate_coverage='satisfied-with-declared-placement-scope',ui_basic_purposes_missing=5,next='ui-basic-generated-r001',gameplay_apply=False,user_approval=False),
    deferred=['legacy room perimeter automation','thick walls and diagonal inside/outside inference','cross-rule automatic connection','town/interior damage/moss and new door/window combinations','maximum variation counts beyond the minima','extra NPC/actions/decorations','gameplay apply and approval'],
    limits=['pixel and Manifest inventory, not rerun animation/display/export tests','interior16 states mean same-floor partitions, not automatic legacy exterior','all36 repository runtime source files scanned; external apps are outside scope','UI dimensions are a proposed production contract, not existing game viewport dimensions'])
outputs={'inventory.json':report,'consumer-inventory.json':ui_inventory,'source-dependencies.json':dict(base_commit=S['base_commit'],snapshots={'doc/asset-production-plan.md':'source/asset-production-plan.md.txt','doc/asset-missing-list.md':'source/asset-missing-list.md.txt'},files=dict(sorted(dependencies.items())))}
for name,value in outputs.items():
    if args.check: assert json.loads((B/name).read_text())==value,name
    else:(B/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(dict(passed=True,catalog_collections=len(collections),catalog_manifests=len(manifests),source_dependencies=len(dependencies),png_atlas_checks=len(png_checks),registered_style_rules=len(styles),runtime_files_scanned=len(code),outputs=len(outputs))))
