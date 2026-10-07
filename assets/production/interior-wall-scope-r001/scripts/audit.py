#!/usr/bin/env python3
"""Frozen interior-wall design audit. Diagrams are not new game artwork.

--pin INDEX writes dependency hashes and reproducible reports/diagrams.
--check reads pinned inputs and compares without modifying repository files.
"""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw
import argparse, hashlib, json, tempfile
import numpy as np

B = Path(__file__).resolve().parents[1]
R = B.parents[2]
S = json.loads((B/'scope.json').read_text())
N = json.loads((B/'next-batch.json').read_text())
BITS = [1, 2, 4, 8]
SIDE = ['N', 'E', 'S', 'W']
LEGACY = {'nw':6, 'n':10, 'ne':12, 'w':5, 'e':5, 'sw':3, 's':10, 'se':9}
COLORS = ['#29383f', '#3cc4c2', '#cd65ad', '#fff1a8', '#6e82ed']
FILES = {}
INDEX = None
PINNED = None

def data(p):
    p = R/p if isinstance(p, str) else p
    raw = p.read_bytes(); rel = str(p.relative_to(R))
    m = dict(bytes=len(raw), git_blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest(), sha256=hashlib.sha256(raw).hexdigest())
    if INDEX is not None:
        assert INDEX[rel]['sha'] == m['git_blob'], f'Not baseline blob: {rel}'
        assert INDEX[rel]['size'] == len(raw), rel
    else:
        assert PINNED[rel] == m, f'Pinned dependency changed: {rel}'
    FILES[rel] = m
    return raw

def read(p): return json.loads(data(p))
def img(p): return Image.open(BytesIO(data(p))).convert('RGBA')
def edge(a, side): return [a[0], a[:,-1], a[-1], a[:,0]][side]
def write(out, name, value):
    p=out/name; p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')

def shape(size, mask):
    geometry=N['geometry'][str(size)]
    lo,lo_y,hi,hi_y=geometry['core']
    assert (lo,hi)==(lo_y,hi_y)==(size//4,size*3//4)
    def occupied(x,y):
        # Outside the tile, a connected arm continues into the next cell.
        return (lo <= x < hi and lo <= y < hi or
                bool(mask&1) and lo <= x < hi and y < lo or
                bool(mask&2) and x >= hi and lo <= y < hi or
                bool(mask&4) and lo <= x < hi and y >= hi or
                bool(mask&8) and x < lo and lo <= y < hi)
    a=np.zeros((size,size),np.uint8); rim=geometry['side_rim_px']; face=geometry['south_face_px']
    assert rim==geometry['north_rim_px']==size//16 and face==size//8
    for y in range(size):
        for x in range(size):
            if not occupied(x,y): continue
            a[y,x]=1
            if any(not occupied(x,y-d) for d in range(1,rim+1)): a[y,x]=3
            if any(not occupied(x-d,y) or not occupied(x+d,y) for d in range(1,rim+1)): a[y,x]=2
            if any(not occupied(x,y+d) for d in range(1,face+1)): a[y,x]=4
    return a

def symbolic_image(a, scale=1):
    palette=np.array([tuple(bytes.fromhex(c[1:])) for c in COLORS],np.uint8)
    im=Image.fromarray(palette[a])
    return im.resize((im.width*scale,im.height*scale),Image.Resampling.NEAREST)

def build(out):
    catalog=read('assets/catalog.json')
    assert len(catalog['collections'])==74
    assert not any(c['id'].startswith(N['batch']) for c in catalog['collections'])
    origin=R/'assets/tilesets/interior-generated-r001'
    rules=read(origin/'room-layout-rules.json')
    conversion=read(origin/'source/conversion.json')
    palette=read(origin/'palette.json')
    data(origin/'scripts/reproduce.py'); data('doc/interior-generated-r001.md')
    for name in ['tileset-autotile','tileset-validation','tileset-model','tileset-animation']:
        data('src/'+name+'.mjs')
    assert rules['minimum_room_cells']==[3,3]
    assert S['reuse_ids']==[0,1,2,3,*range(10,18),*range(30,38),50,51,52,53]
    assert len(S['reuse_ids'])==24
    assert N['tiles_per_size']==56 and N['new_tiles_per_size']==32
    assert N['reused_tiles_per_size']==24 and N['animations']==0
    assert len(N['autotiles'])==2
    assert [r['members'] for r in N['autotiles']]==[{str(m):start+m for m in range(16)} for start in [100,200]]
    all_ids=S['reuse_ids']+[r['members'][str(m)] for r in N['autotiles'] for m in range(16)]
    assert len(set(all_ids))==56
    rows=[]; ambiguity=[]; old_geometry=[]; floor_checks=[]; geometries=[]; saved_images={}
    comparison_positions=0
    for size in S['sizes']:
        folder=origin/f'generated-{size}'
        manifest=read(folder/'manifest.json'); production=read(folder/'production.json')
        assert len(manifest['tiles'])==72 and manifest['autotiles']==[]
        assert production['status']=='candidate' and not production['user_approved']
        atlas=img(folder/'atlas.png'); tiles={}; images={}
        contact=Image.new('RGB',(800,4*118+30),'#18272f'); draw=ImageDraw.Draw(contact)
        draw.text((8,8),f'EXISTING / {size}px / 24 reused parts / no new artwork',fill='white')
        for pos,tid in enumerate(S['reuse_ids']):
            t=next(t for t in manifest['tiles'] if t['id']==tid)
            im=img(folder/t['source']['path']); a=np.array(im); box=t['rect']
            assert im.size==(size,size) and np.all(a[:,:,3]==255)
            assert im.tobytes()==atlas.crop((box['x'],box['y'],box['x']+size,box['y']+size)).tobytes()
            tiles[tid]=a;images[tid]=im
            rows.append(dict(size=size,id=tid,name=t['name'],source=str((folder/t['source']['path']).relative_to(R)),rgba_sha256=hashlib.sha256(a.tobytes()).hexdigest(),atlas_match=True))
            x=(pos%6)*133; y=30+(pos//6)*118
            contact.paste(im.resize((80,80),Image.Resampling.NEAREST),(x+25,y))
            draw.text((x+3,y+82),f'{tid} {t["name"]}',fill='white')
        contact.save(out/f'evidence/existing-{size}.png')
        saved_images[size]=images
        for floor,rule in rules['floors'].items():
            p=rule['perimeter']
            for first,second,mask in [('n','s',10),('w','e',5)]:
                count=int(np.any(tiles[p[first]]!=tiles[p[second]],axis=2).sum())
                assert count>0
                ambiguity.append(dict(size=size,floor=floor,mask=mask,first_id=p[first],second_id=p[second],different_rgba_pixels=count,reason='same wall-neighbour mask; different interior side'))
            for direction,tid in p.items():
                old_geometry.append(dict(size=size,floor=floor,direction=direction,id=tid,wall_neighbour_mask=LEGACY[direction]))
            for w,h in [(3,3),(5,4),(9,7)]:
                grid=np.full((h+2,w+2),2,int);grid[1:-1,1:-1]=rule['floor']
                grid[1,2:w]=p['n'];grid[h,2:w]=p['s'];grid[2:h,1]=p['w'];grid[2:h,w]=p['e']
                for x,y,name in [(1,1,'nw'),(w,1,'ne'),(1,h,'sw'),(w,h,'se')]:grid[y,x]=p[name]
                for state in ['closed','open']:
                    grid[1,1+w//2]=rule['door_'+state]
                    checks=0
                    for y in range(h+2):
                        for x in range(w+2):
                            for side,xx,yy in [(1,x+1,y),(2,x,y+1)]:
                                if xx<w+2 and yy<h+2:
                                    assert np.array_equal(edge(tiles[int(grid[y,x])],side),edge(tiles[int(grid[yy,xx])],(side+2)%4))
                                    checks+=size
                    floor_checks.append(dict(size=size,floor=floor,room=[w,h],door=state,edge_pixels=checks,mismatches=0))
        for tid in [0,1]:
            assert np.array_equal(edge(tiles[tid],0),edge(tiles[tid],2))
            assert np.array_equal(edge(tiles[tid],1),edge(tiles[tid],3))
        geos=[shape(size,m) for m in range(16)]
        assert len({g.tobytes() for g in geos})==16
        sheet=Image.new('RGB',(768,4*174+54),'#17262e');d=ImageDraw.Draw(sheet)
        d.text((10,8),f'GEOMETRY ONLY / {size}px / NOT GAME ART',fill='white')
        d.text((10,27),'cyan: top  pink: side rim  yellow: north rim  blue: south face',fill='white')
        for m,g in enumerate(geos):
            assert np.sum(g>0)==size*size//4+size*size//8*m.bit_count()
            if size==16:
                parent=shape(32,m)
                assert np.array_equal(parent,np.repeat(np.repeat(g,2,axis=0),2,axis=1))
            profile={side:[int(v) for v in edge(g,i)] for i,side in enumerate(SIDE)}
            geometries.append(dict(size=size,mask=m,wood_id=100+m,stone_id=200+m,wall_pixels=int(np.sum(g>0)),protected_floor_pixels=int(np.sum(g==0)),edge_profiles=profile))
            x=(m%4)*192;y=54+(m//4)*174
            sheet.paste(symbolic_image(g,128//size),(x+32,y));d.text((x+10,y+132),f'{m:02} '+(''.join(s for bit,s in zip(BITS,SIDE) if m&bit) or 'isolated'),fill='white')
            d.text((x+10,y+147),f'wood {100+m} / stone {200+m}',fill='white')
        sheet.save(out/f'evidence/geometry-{size}.png')
        for m,g in enumerate(geos):
            for side,bit in enumerate(BITS):
                for n,h in enumerate(geos):
                    if bool(m&bit)==bool(n&BITS[(side+2)%4]):
                        assert np.array_equal(edge(g,side),edge(h,(side+2)%4))
                        comparison_positions+=size*2 # same contract for two floor-specific rules
                if not m&bit: assert np.all(edge(g,side)==0)
        # A filled 2x2 grid has an intentional floor hole, because diagonals
        # are not represented. This is a line network, not a solid-wall fill.
        block=np.block([[geos[6],geos[12]],[geos[3],geos[9]]])
        lo=3*size//4;hi=5*size//4
        assert np.all(block[lo:hi,lo:hi]==0)
        symbolic_image(block,256//size).save(out/f'evidence/thick-block-limit-{size}.png')
    # A plan fixture combines original outer rooms with symbolic future partitions.
    width,height=50,26;grid=np.full((height,width),2,int);rooms=[];paint=[]
    for floor,ox in [('wood',1),('stone',26)]:
        r=rules['floors'][floor];p=r['perimeter'];x,y,w,h=ox,1,23,24
        grid[y:y+h,x:x+w]=r['floor']
        grid[y,x+1:x+w-1]=p['n'];grid[y+h-1,x+1:x+w-1]=p['s']
        grid[y+1:y+h-1,x]=p['w'];grid[y+1:y+h-1,x+w-1]=p['e']
        for xx,yy,k in [(x,y,'nw'),(x+w-1,y,'ne'),(x,y+h-1,'sw'),(x+w-1,y+h-1,'se')]:grid[yy,xx]=p[k]
        grid[y,x+w//2]=r['door_closed']
        rooms.append(dict(floor=floor,origin=[x,y],width=w,height=h,closed_door=r['door_closed'],open_door=r['door_open']))
        coords={(x+4,y+4)}|{(x+i,y+4)for i in range(8,19)}|{(x+4,y+j)for j in range(8,19)}
        coords|={(x+i,y+j)for i in range(8,19)for j in range(8,19)if i in [8,13,18]or j in [8,13,18]}
        for xx,yy in coords:
            assert all(grid[yy+dy,xx+dx]==r['floor'] for dx in [-1,0,1]for dy in [-1,0,1])
        paint.append(dict(rule='interior-partition-'+floor,floor_id=r['floor'],coordinates=[list(p)for p in sorted(coords,key=lambda p:(p[1],p[0]))]))
    before=grid.copy()
    for group,start in zip(paint,[100,200]):
        occupied={tuple(p)for p in group['coordinates']}
        for x,y in occupied:
            mask=sum(bit for dx,dy,bit in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)] if (x+dx,y+dy)in occupied)
            grid[y,x]=start+mask
    planmap=dict(status='planned-not-produced',width=width,height=height,rooms=rooms,paint=paint,
        before_ids=before.tolist(),expected_ids=grid.tolist(),terrain='floor labels used only for immutability tests; no gameplay settings',
        note='synthetic ID fixture; not an asset-library sample or registered map')
    write(out,'planned-layout.json',planmap)
    canvas=Image.new('RGB',(width*16,height*16+48),'#17262e');d=ImageDraw.Draw(canvas)
    d.text((10,7),'PLANNED PARTITION ZONES / NOT GENERATED ART / existing outer walls and doors',fill='white')
    d.text((10,24),'WOOD FLOOR (left) / STONE FLOOR (right) / isolated, ends, corners, T, cross and loops',fill='white')
    for y in range(height):
        for x in range(width):
            tid=int(grid[y,x])
            if tid<100: im=saved_images[16][tid]
            else:
                floor=0 if tid<200 else 1;mask=tid-(100 if floor==0 else 200);a=shape(16,mask)
                im=saved_images[16][floor].copy(); im.paste(symbolic_image(a),mask=Image.fromarray((a>0).astype(np.uint8)*255))
            canvas.paste(im,(x*16,y*16+48))
    canvas.save(out/'evidence/planned-layout.png')
    assert len(FILES)==len(set(FILES))
    profiles=dict(format='dq1editor-interior-wall-geometry-plan',status='planned-not-produced',new_artwork=False,rows=geometries,meaning='symbolic geometric zones, not produced RGBA assets')
    report=dict(format='dq1editor-interior-wall-scope',base_commit=S['base_commit'],catalog_collections=74,generation_calls=0,new_game_assets=0,source_files_modified=False,
        reused_pngs=rows,legacy_perimeter_masks=old_geometry,ambiguity_counterexamples=ambiguity,
        legacy_supported_masks=sorted(set(LEGACY.values())),legacy_missing_masks=sorted(set(range(16))-set(LEGACY.values())),
        legacy_room_checks=floor_checks,legacy_edge_pixels=sum(c['edge_pixels'] for c in floor_checks),
        symbolic_boundary_positions=comparison_positions,symbolic_mismatches=0,new_artwork_pixels_verified=False,
        planned_layout=dict(width=width,height=height,partition_cells=sum(len(g['coordinates'])for g in paint),all_partition_targets_and8_neighbours_original_floor=True),
        geometry_derivation='32px zones exactly reduce by 2x2 blocks to16px; artwork BOX/palette validation remains next batch',
        thick_block_limit='2x2 painted wall cells retain a central floor hole of16x16px at32px or8x8px at16px; not a solid fill',
        original_wall_metadata=conversion['sources']['wall'],original_wall_bytes_read=False,palette=palette['colors'])
    write(out,'inventory.json',report);write(out,'geometry-contract.json',profiles)
    return report

def main():
    global INDEX,PINNED
    ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--pin',type=Path);g.add_argument('--check',action='store_true');args=ap.parse_args()
    if args.pin: INDEX=json.loads(args.pin.read_text())
    else: PINNED=json.loads((B/'source-dependencies.json').read_text())['files']
    with tempfile.TemporaryDirectory() as temp:
        out=Path(temp);(out/'evidence').mkdir();report=build(out)
        deps=dict(base_commit=S['base_commit'],files=FILES)
        write(out,'source-dependencies.json',deps)
        made=sorted(p for p in out.rglob('*') if p.is_file())
        for p in made:
            dest=B/p.relative_to(out)
            if args.pin:dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(p.read_bytes())
            elif p.suffix=='.png':assert Image.open(p).tobytes()==Image.open(dest).tobytes(),dest
            else:assert json.loads(p.read_text())==json.loads(dest.read_text()),dest
    print(json.dumps(dict(passed=True,reproduced_files=len(made),dependencies=len(FILES),reused_pngs=len(report['reused_pngs']),legacy_edge_pixels=report['legacy_edge_pixels'],symbolic_boundary_positions=report['symbolic_boundary_positions'],new_artwork=False)))

if __name__=='__main__':main()
