#!/usr/bin/env python3
"""Audit real inputs and planned geometry. This does not generate status-icon art."""
from pathlib import Path
from PIL import Image
import argparse, hashlib, json, re

B=Path(__file__).resolve().parents[1]
R=B.parents[2]
def read(p):return json.loads(p.read_text())
def digest(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def overlap(a,b):return max(a[0],b[0])<min(a[2],b[2]) and max(a[1],b[1])<min(a[3],b[3])
def contains(a,b):return a[0]<=b[0]<b[2]<=a[2] and a[1]<=b[1]<b[3]<=a[3]
baseline=read(B/'source/baseline.json');scope=read(B/'scope.json');g=read(B/'geometry-contract.json');n=read(B/'next-batch.json');p=read(B/'palette-plan.json');contract=read(B/'consumer-contract.json')
snapshots={'doc/asset-production-plan.md':'asset-production-plan.md','doc/asset-missing-list.md':'asset-missing-list.md','assets/battle/effects/battle-effect-fullbody-generated-r001/next-batch.json':'previous-next-batch.json'}
deps=[];pngs=[]
for e in baseline['entries']:
    path=e['path'];f=B/'source'/snapshots[path] if path in snapshots else R/path
    b=f.read_bytes();assert blob(b)==e['git_blob'],f'changed input: {path}'
    deps.append(dict(path=path,read_from=str(f.relative_to(R)),bytes=len(b),git_blob=blob(b),sha256=digest(b)))
    if f.suffix=='.png':
        im=Image.open(f).convert('RGBA');im.load();pngs.append(dict(path=path,size=list(im.size),rgba_sha256=digest(im.tobytes())))
catalog=read(R/'assets/catalog.json');assert catalog==read(B/'source/catalog.json');assert len(catalog['collections'])==90
assert baseline['tree_existing_status_paths']==[]
assert not (R/n['path']).exists(), 'Planned production batch already exists; scope status must be revisited'
assert not any(c['id'].startswith(n['batch']) for c in catalog['collections'])
assert len(scope['subjects'])==6 and [x['id'] for x in scope['subjects']]==list(range(6))
assert n['subjects']==scope['subjects'] and n['sizes']==[32,16]
assert n['total_png_tiles']==12 and n['catalog_after']==92
assert len(p['colors'])==16 and len({tuple(x['rgb']) for x in p['colors']})==16
old_palette=read(R/'assets/ui/ui-basic-generated-r001/source/palette.json')['colors']
for color in p['colors']:
    if color['name'] in p['locked_common_colors']:assert color['rgb'] in old_palette
runtime=[];matches=[]
for path in baseline['runtime_files']:
    text=(R/path).read_text();runtime.append(dict(path=path,sha256=digest(text.encode())))
    for line_no,line in enumerate(text.splitlines(),1):
        if any(term in line for term in contract['terms']):matches.append(dict(path=path,line=line_no,text=line.strip()))
assert len(runtime)==36 and matches==[]
anchors=[]
for e in contract['evidence']:
    text=(R/e['path']).read_text();assert e['contains'] in text,e
    anchors.append(dict(**e,lines=[i for i,line in enumerate(text.splitlines(),1) if e['contains'] in line]))
ui=[];effects=[];backgrounds=[];atlas_checks=0
for c in catalog['collections']:
    if c['kind']!='tileset':continue
    m=read(R/c['manifest']);parent=(R/c['manifest']).parent
    if '/ui/' in c['manifest']:
        assert len(m['tiles'])==13 and not m['animations'] and not m['autotiles']
        atlas=Image.open(parent/m['atlas']['image']).convert('RGBA')
        for tile in m['tiles']:
            src=Image.open(parent/tile['source']['path']).convert('RGBA');rect=tile['rect'];box=[rect['x'],rect['y'],rect['x']+rect['w'],rect['y']+rect['h']]
            assert src.tobytes()==atlas.crop(box).tobytes();atlas_checks+=1
        ui.append(dict(collection=c['id'],tiles=13,uses=5))
    if '/battle/effects/' in c['manifest']:
        effects.append(dict(collection=c['id'],tiles=len(m['tiles']),uses=[a['id'] for a in m['animations']]))
    if '/battle/backgrounds/' in c['manifest']:backgrounds.append(dict(collection=c['id'],tiles=len(m['tiles'])))
assert len(ui)==2 and atlas_checks==26
assert len(effects)==8 and sum(e['tiles'] for e in effects)==88
assert len(set(x for e in effects for x in e['uses']))==10
assert len(backgrounds)==4 and sum(x['tiles'] for x in backgrounds)==14
cases=[]
for size in g['sizes']:
    factor=size//16;bounds=g['allowed_visible_bounds'][str(size)];pad=g['minimum_transparent_padding'][str(size)]
    assert bounds==[2*factor,2*factor,14*factor,14*factor]
    assert g['anchor'][str(size)]==[size//2,size//2]
    assert min(bounds[0],bounds[1],size-bounds[2],size-bounds[3])>=pad
    for layout in g['layouts']:
        width,height=[v*size for v in layout['panel_cells']];inset=g['content_inset'][str(size)]
        content=[inset,inset,width-inset,height-inset]
        slots=[[v*factor for v in a] for a in layout['slots16']];labels=[[v*factor for v in a] for a in layout['labels16']];title=[v*factor for v in layout['title_rect16']]
        assert len(slots)==len(labels)==6
        regions=[title]+slots+labels
        for rect in regions:assert contains(content,rect),(layout['id'],rect)
        for i,a in enumerate(regions):
            for b in regions[i+1:]:assert not overlap(a,b),(a,b)
        for s in slots:assert [s[2]-s[0],s[3]-s[1]]==[size,size]
        cases.append(dict(size=size,layout=layout['id'],panel=[width,height],slots=slots,labels=labels,title=title,content_bounds=content,regions=13,overlap_pairs_checked=78,overlaps=0))
geometry=dict(passed=True,status='geometry-only-not-art-acceptance',layouts=len(cases),slots_checked=24,region_pairs_checked=312,cases=cases,half_scale_exact=True,limitations=['No new icon RGBA, features, legibility or font metrics have been accepted','All6 slots establish worst-case layout geometry; runtime ordering/removal are not implemented','Actual generated12 PNGs and native download/export checks are next-step gates'])
inventory=dict(base_commit=baseline['base_commit'],catalog_collections=90,new_status_originals=0,new_production_pngs=0,new_collections=0,ui=ui,battle_effects=effects,battle_backgrounds=backgrounds,battle_effect_uses=10,battle_effect_pngs=88,ui_atlas_tile_matches=26,decoded_existing_pngs=len(pngs),pngs=pngs)
consumer=dict(base_commit=baseline['base_commit'],runtime_files_scanned=36,runtime_files=runtime,status_key_matches=matches,anchors=anchors,existing_ui_file_count=len(baseline['tree_ui_files']),existing_status_file_paths=baseline['tree_existing_status_paths'],runtime_support=False,limits=contract['decisions'])
# SVG dimension drawing. Rectangles are placement envelopes, not status artwork.
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="920" height="690" viewBox="0 0 920 690">','<rect width="920" height="690" fill="#f4f5f7"/>','<g font-family="sans-serif" fill="#172433">','<text x="24" y="34" font-size="23">追加状態アイコン — 寸法・配置図</text>','<text x="24" y="57" font-size="14">設計枠のみ。状態アイコンの原画・完成画素は未制作です。</text>']
ui_names=['window_nw','window_n','window_ne','window_w','window_center','window_e','window_sw','window_s','window_se']
for layout,ox in zip(g['layouts'],[24,440]):
    oy=94;cols,rows=layout['panel_cells'];scale=2
    svg.append(f'<text x="{ox}" y="83" font-size="16">{layout["id"]}: {cols*16}×{rows*16}px / 2倍表示</text>')
    for y in range(rows):
        for x in range(cols):
            ix=(0 if y==0 else 2 if y==rows-1 else 1)*3+(0 if x==0 else 2 if x==cols-1 else 1)
            svg.append(f'<image href="../../../ui/ui-basic-generated-r001/generated-16/source/{ui_names[ix]}.png" x="{ox+x*32}" y="{oy+y*32}" width="32" height="32" style="image-rendering:pixelated"/>')
    svg.append(f'<text x="{ox+24}" y="{oy+38}" fill="#f8f0de" font-size="18">状態（配置例）</text>')
    for subject,slot,label in zip(scope['subjects'],layout['slots16'],layout['labels16']):
        x,y,x1,y1=slot;lx,ly,lx1,ly1=label
        svg.append(f'<rect x="{ox+x*2}" y="{oy+y*2}" width="32" height="32" fill="none" stroke="#a8bad5" stroke-dasharray="3 2"/><rect x="{ox+(x+2)*2}" y="{oy+(y+2)*2}" width="24" height="24" fill="#41516b"/><text x="{ox+(x+8)*2}" y="{oy+(y+11)*2}" text-anchor="middle" fill="#f8f0de" font-size="17">{subject["id"]}</text><text x="{ox+(lx+8)*2}" y="{oy+(ly+8)*2}" text-anchor="middle" fill="#f8f0de" font-size="16">{subject["label_ja"]}</text>')
svg.extend(['<text x="24" y="352" font-size="17">16pxセルと共通基準点（10倍の寸法図）</text>','<rect x="24" y="370" width="160" height="160" fill="#dbe2eb" stroke="#50657d"/>','<rect x="44" y="390" width="120" height="120" fill="#a9bcd3" stroke="#50657d" stroke-dasharray="4 3"/>','<path d="M94 450 H114 M104 440 V460" stroke="#a42d49" stroke-width="2"/>','<text x="220" y="395" font-size="16">原稿32×32 → 完成原稿から16×16へBOX派生</text>','<text x="220" y="423" font-size="16">基準点 (16,16) / (8,8)、透明余白4px / 2px以上</text>','<text x="220" y="451" font-size="16">可視範囲 [4,4,28,28) / [2,2,14,14) に収める</text>','<text x="220" y="479" font-size="16">6原画題材・各寸法6枚・計12PNG、アニメーション0</text>','<text x="220" y="507" font-size="16">状態名は別の文字描画。配色だけで用途を分けない。</text>','<text x="24" y="563" font-size="17">共通16色の開始案（左4色は既存UIと共通）</text>'])
for i,color in enumerate(p['colors']):
    x=24+i*54
    svg.append(f'<rect x="{x}" y="578" width="42" height="30" fill="{color["hex"]}" stroke="#64748b"/><text x="{x}" y="625" font-size="10">{color["hex"]}</text>')
svg.append('<text x="24" y="665" font-size="14">図の枠は既存UIの参照表示。記号の見分けやすさ・線の残り方は原画制作後に確認します。</text></g></svg>')
outputs={'source-dependencies.json':dict(base_commit=baseline['base_commit'],files=deps),'consumer-inventory.json':consumer,'inventory.json':inventory,'evidence/geometry-validation.json':geometry,'evidence/layout.svg':'\n'.join(svg)+'\n'}
ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args()
for name,value in outputs.items():
    data=value if isinstance(value,str) else json.dumps(value,ensure_ascii=False,indent=2)+'\n'
    if args.check:assert (B/name).read_text()==data,f'output mismatch: {name}'
    else:(B/name).write_text(data)
print(json.dumps(dict(passed=True,dependencies=len(deps),decoded_existing_pngs=len(pngs),existing_ui_atlas_matches=26,runtime_files=36,layouts=4,slots=24,region_pairs=312,new_production_pngs=0,reproducible_outputs=len(outputs))))
