#!/usr/bin/env python3
"""Read-only wall inventory and geometry probes. No production images are generated."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json, hashlib, argparse, tempfile
B = Path(__file__).resolve().parents[1]
R = B.parents[2]
S = json.loads((B / 'scope.json').read_text())
BITS = [1, 2, 4, 8]
def read(p): return json.loads(p.read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def edge(a, side): return [a[0], a[:, -1], a[-1], a[:, 0]][side]
def wall_mask(region, name, size):
    """Conservative decoration masks from the pinned original composition recipes."""
    a = np.zeros((32, 32), bool)
    if region in ['castle', 'dungeon']:
        a[4:24, 4:28] = True
    elif region == 'town':
        a[2:28, 5:27] = True
    elif name == 'wall_fill':
        a[2:30, 2:30] = True
    else:
        part = name.rsplit('_', 1)[1]
        if part == 'n': a[2:28, 2:30] = True
        elif part == 's': a[24:30, 2:30] = True
        elif part == 'w': a[2:30, 2:8] = True
        elif part == 'e': a[2:30, 24:30] = True
        else:
            xx = slice(10, 30) if part[1] == 'w' else slice(2, 22)
            yy = slice(2, 28) if part[0] == 'n' else slice(24, 30)
            a[yy, xx] = True
            if part[1] == 'w': a[2:30, 2:8] = True
            if part[1] == 'e': a[2:30, 24:30] = True
    return a if size == 32 else a.reshape(16, 2, 16, 2).all(axis=(1, 3))

def build(out):
    deps = {}
    for rel, expected in S['dependency_git_blobs'].items():
        p = R / rel
        b = p.read_bytes()
        assert hashlib.sha1(b'blob ' + str(len(b)).encode() + b'\0' + b).hexdigest() == expected, rel
        deps[rel] = dict(git_blob=expected, sha256=sha(p))
    catalog = read(R / 'assets/catalog.json')
    assert len(catalog['collections']) == S['catalog_collections']
    rows, excluded, checks, masks, summaries = [], [], [], [], []
    data, visuals, tiles, metas = {}, {}, {}, {}
    for size in [32, 16]:
        sheet = Image.new('RGB', (1024, 1536), '#15202a')
        draw = ImageDraw.Draw(sheet)
        sy = 0
        for region, scopes in S['regions'].items():
            scope = scopes[str(size)]
            coll = f'{region}-generated-r001-{size}'
            cat = next(c for c in catalog['collections'] if c['id'] == coll)
            mp = R / cat['manifest']
            m = read(mp)
            atlas = Image.open(mp.parent / m['atlas']['image']).convert('RGBA')
            assert m['tile_size'] == dict(width=size, height=size)
            arrays = {}
            for t in m['tiles']:
                r = t['rect']
                arrays[t['id']] = np.array(atlas.crop((r['x'], r['y'], r['x']+size, r['y']+size)))
                role = 'basic-wall' if t['id'] in scope['primary_ids'] else ('window-facade' if t['id'] in scope['window_ids'] else None)
                if not role:
                    excluded.append(dict(collection=coll, id=t['id'], name=t['name'], group=t.get('group'), reason='not basic wall or window facade'))
                    continue
                p = mp.parent / t['source']['path']
                im = Image.open(p).convert('RGBA')
                a = np.array(im)
                assert im.size == (size, size) and np.all(a[:, :, 3] == 255)
                assert np.array_equal(a, arrays[t['id']])
                rows.append(dict(collection=coll, region=region, size=size, id=t['id'], name=t['name'], role=role,
                    png=str(p.relative_to(R)), png_sha256=sha(p), rgba_sha256=hashlib.sha256(a.tobytes()).hexdigest(),
                    opaque=True, atlas_pixel_match=True, source=t['source']))
            tiles[(region, size)] = arrays
            metas[(region, size)] = m
            draw.text((8, sy+4), f'{region} / {size}px / basic walls {len(scope["primary_ids"])} + windows {len(scope["window_ids"])}', fill='white')
            selected = [t for t in m['tiles'] if t['id'] in scope['primary_ids']+scope['window_ids']]
            for j, t in enumerate(selected):
                x, y = (j % 8)*128, sy+24+(j//8)*104
                sheet.paste(Image.fromarray(arrays[t['id']]).resize((80, 80), Image.Resampling.NEAREST), (x+24, y))
                draw.text((x+6, y+81), f'ID{t["id"]} {t["name"].split("_")[-1]}', fill='white')
            sy += 24 + ((len(selected)+7)//8)*104
            primary = [t for t in m['tiles'] if t['id'] in scope['primary_ids']]
            candidate_masks = []
            diagnostics = Image.new('RGB', (1024, ((len(primary)+7)//8)*136+28), '#15202a')
            dd = ImageDraw.Draw(diagnostics)
            dd.text((8, 6), 'MAGENTA = GEOMETRY TEST MASK ONLY, NOT A GENERATED ASSET', fill='white')
            for j, t in enumerate(primary):
                mask = wall_mask(region, t['name'], size)
                a = arrays[t['id']]
                before = a.copy()
                probe = a.copy()
                probe[mask] = [220, 40, 200, 255]
                assert np.array_equal(probe[~mask], before[~mask])
                assert all(np.array_equal(edge(probe, side), edge(a, side)) for side in range(4))
                candidate_masks.append(mask)
                masks.append(dict(collection=coll, id=t['id'], name=t['name'], editable_pixels=int(mask.sum()),
                    protected_pixels=int((~mask).sum()), changed_outside_mask=0, changed_edge_pixels=0))
                maskname = f'masks/{region}-{size}-{t["name"]}.png'
                visuals[maskname] = Image.fromarray((mask*255).astype(np.uint8))
                x, y = (j%8)*128, 28+(j//8)*136
                diagnostics.paste(Image.fromarray(probe).resize((112,112), Image.Resampling.NEAREST), (x+8,y))
                dd.text((x+4,y+114), f'ID{t["id"]}: {int(mask.sum())}px', fill='white')
            visuals[f'evidence/mask-probe-{region}-{size}.png'] = diagnostics
            common = np.logical_and.reduce(candidate_masks)
            if region in ['castle','dungeon']:
                assert int(common.sum()) == (480 if size == 32 else 120)
                first = arrays[scope['primary_ids'][0]]
                assert all(np.array_equal(a[common], first[common]) for i,a in arrays.items() if i in scope['primary_ids'])
            if region == 'interior': assert not common.any()
            summaries.append(dict(region=region,size=size,manifest_tiles=len(m['tiles']),basic_wall_tiles=len(primary),
                window_facade_tiles=len(scope['window_ids']),wall_autotiles=scope['wall_autotiles'],
                exact_rgba_unique=len({hashlib.sha256(arrays[t['id']].tobytes()).hexdigest() for t in primary}),
                common_safe_mask_pixels=int(common.sum()),dedicated_damage_sets=0,dedicated_moss_sets=0))
            visuals[f'masks/common-{region}-{size}.png'] = Image.fromarray((common*255).astype(np.uint8))
        visuals[f'evidence/contact-sheet-{size}.png'] = sheet.crop((0,0,1024,sy))
    def eq(region,size,a,side,b,label,expected=True):
        aa,bb=tiles[(region,size)][a],tiles[(region,size)][b]
        mismatch=int(np.any(edge(aa,side)!=edge(bb,(side+2)%4),axis=1).sum())
        if expected: assert mismatch==0,(region,size,a,side,b,label,mismatch)
        checks.append(dict(region=region,size=size,a=a,side=side,b=b,label=label,pixels=size,mismatches=mismatch,expected_compatible=expected))
    for size in [32,16]:
        for region in ['castle','dungeon']:
            for mask in range(16):
                for side,bit in enumerate(BITS):
                    for other in range(16):
                        if bool(mask&bit)==bool(other&BITS[(side+2)%4]):
                            eq(region,size,10+mask,side,10+other,'matching_wall_ports')
                    if not mask&bit:
                        for floor in [0,1]: eq(region,size,10+mask,side,floor,'exposed_wall_to_floor')
            for floor in [0,1]:
                gallery = Image.new('RGBA',(16*size,16*size))
                for gy in range(16):
                    for gx in range(16): gallery.paste(Image.fromarray(tiles[(region,size)][floor]),(gx*size,gy*size))
                for mask in range(16):
                    cx,cy=(mask%4)*4+1,(mask//4)*4+1
                    gallery.paste(Image.fromarray(tiles[(region,size)][10+mask]),(cx*size,cy*size))
                    for side,(dx,dy) in enumerate([(0,-1),(1,0),(0,1),(-1,0)]):
                        if mask&BITS[side]: gallery.paste(Image.fromarray(tiles[(region,size)][10+BITS[(side+2)%4]]),((cx+dx)*size,(cy+dy)*size))
                visuals[f'evidence/ports-{region}-{size}-floor{floor}.png']=gallery.resize((768,768),Image.Resampling.NEAREST)
            eq(region,size,12,1,10,'invalid_port_pair_example',False)
        for floor,ground in [(0,'wood'),(1,'stone')]:
            ids=dict(zip(['nw','n','ne','w','e','sw','s','se'],range(10+floor*20,18+floor*20)))
            for l,c,r in [('nw','n','ne'),('sw','s','se')]:
                for a,b in [(l,c),(c,c),(c,r)]:eq('interior',size,ids[a],1,ids[b],'manual_horizontal')
            for t,c,b in [('nw','w','sw'),('ne','e','se')]:
                for a,z in [(t,c),(c,c),(c,b)]:eq('interior',size,ids[a],2,ids[z],'manual_vertical')
            for k,side in [('n',2),('s',0),('w',1),('e',3)]:eq('interior',size,ids[k],side,floor,'perimeter_to_floor')
            for k,side in [('nw',0),('n',0),('ne',0),('sw',2),('s',2),('se',2),('nw',3),('w',3),('sw',3),('ne',1),('e',1),('se',1)]:eq('interior',size,ids[k],side,2,'perimeter_to_exterior')
            for width,height in [(3,3),(5,4),(7,5)]:
                grid=np.full((height,width),floor)
                grid[0]=[ids['nw']]+[ids['n']]*(width-2)+[ids['ne']]
                grid[-1]=[ids['sw']]+[ids['s']]*(width-2)+[ids['se']]
                grid[1:-1,0]=ids['w'];grid[1:-1,-1]=ids['e']
                im=Image.new('RGBA',(width*size,height*size))
                for y in range(height):
                    for x in range(width):
                        im.paste(Image.fromarray(tiles[('interior',size)][int(grid[y,x])]),(x*size,y*size))
                        if x+1<width:eq('interior',size,int(grid[y,x]),1,int(grid[y,x+1]),'room_assembly')
                        if y+1<height:eq('interior',size,int(grid[y,x]),2,int(grid[y+1,x]),'room_assembly')
                visuals[f'evidence/room-{ground}-{size}-{width}x{height}.png']=im.resize((width*64,height*64),Image.Resampling.NEAREST)
        eq('interior',size,3,0,3,'wall_fill_repeat')
        eq('interior',size,3,1,3,'wall_fill_repeat')
        for width,height in [(3,2),(5,3),(7,4)]:
            grid=np.empty((height,width),int)
            for y in range(height):
                for x in range(width):
                    rr=0 if y==0 else (2 if y==height-1 else 1)
                    cc=0 if x==0 else (2 if x==width-1 else 1)
                    grid[y,x]=300+rr*3+cc
            im=Image.new('RGBA',(width*size,height*size))
            for y in range(height):
                for x in range(width):
                    im.paste(Image.fromarray(tiles[('town',size)][int(grid[y,x])]),(x*size,y*size))
                    if x+1<width:eq('town',size,int(grid[y,x]),1,int(grid[y,x+1]),'facade_assembly')
                    if y+1<height:eq('town',size,int(grid[y,x]),2,int(grid[y+1,x]),'facade_assembly')
            visuals[f'evidence/facade-{size}-{width}x{height}.png']=im.resize((width*64,height*64),Image.Resampling.NEAREST)
        for template,window in [(301,309),(304,310),(307,311)]:
            for side in range(4):
                a=tiles[('town',size)][template];b=tiles[('town',size)][window]
                assert np.array_equal(edge(a,side),edge(b,side))
                checks.append(dict(region='town',size=size,a=template,side=side,b=window,label='window_preserves_template_edge',pixels=size,mismatches=0,expected_compatible=True))
    assert len(rows)==122 and len(excluded)==586
    basic=[r for r in rows if r['role']=='basic-wall']
    assert len(basic)==116
    duplicate_groups=[]
    for size in [32,16]:
        hashes={}
        for r in basic:
            if r['size']==size:hashes.setdefault(r['rgba_sha256'],[]).append(dict(collection=r['collection'],id=r['id']))
        duplicate_groups.extend(dict(size=size,entries=group)for group in hashes.values()if len(group)>1)
    valid=[c for c in checks if c['expected_compatible']]
    invalid=[c for c in checks if not c['expected_compatible']]
    assert all(c['mismatches']>0 for c in invalid)
    report=dict(format='dq1editor-wall-inventory',version=1,base_commit=S['base_commit'],catalog_collections=70,
        source_files_modified=False,new_assets=0,generation_calls=0,manifest_entries=708,basic_wall_pngs=116,
        separately_audited_windows=6,excluded_other_tiles=586,rows=rows,summaries=summaries,exact_rgba_duplicates=duplicate_groups,
        dedicated_damage_sets=0,dedicated_moss_sets=0,compatible_edge_checks=len(valid),
        compatible_edge_pixels=sum(c['pixels']for c in valid),compatible_edge_mismatches=sum(c['mismatches']for c in valid),
        invalid_pair_examples=invalid,global_same_position_overlay_safe_pixels=0,
        next_batch='dungeon wall: damage + moss, each 16 shapes, protected 32px [4,4,28,24) core; 16px [2,2,14,12)')
    data['inventory.json']=report
    data['excluded-tiles.json']=excluded
    data['edge-validation.json']=dict(passed=True,checks=checks,scope='Matching wall ports, exposed wall/floor, manual room/facade placements; arbitrary pairs are not required to match.')
    data['mask-validation.json']=dict(passed=True,rows=masks,scope='Conservative masks derived from pinned recipes; magenta probes are geometry tests, not image-generation results.',universal_overlay_safe_pixels=0)
    data['original-source-metadata.json']=dict(originals=S['originals'],limitation=S['raw_original_limit'])
    data['source-dependencies.json']=dict(base_commit=S['base_commit'],files=deps)
    for name,im in visuals.items():
        p=out/name;p.parent.mkdir(parents=True,exist_ok=True);im.save(p)
    for name,obj in data.items():
        p=out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
    return list(visuals)+list(data),report
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args()
    if args.check:
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp);files,report=build(out)
            for f in files:
                if f.endswith('.png'):
                    a,b=Image.open(out/f),Image.open(B/f)
                    assert (a.size,a.mode,a.tobytes())==(b.size,b.mode,b.tobytes()),f
                else:assert read(out/f)==read(B/f),f
    else:files,report=build(B)
    print(json.dumps(dict(passed=True,reproducible_files=len(files),basic_wall_pngs=116,window_pngs=6,
        edge_pixels=report['compatible_edge_pixels'],duplicates=len(report['exact_rgba_duplicates']))))
