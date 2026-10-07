#!/usr/bin/env python3
"""Check symbolic UI geometry, not generated pixels or application runtime."""
from pathlib import Path
import json,argparse
B=Path(__file__).resolve().parents[1]
G=json.loads((B/'geometry-contract.json').read_text())
ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args()
def labels(width,height,margin,band):
    return [[0 if min(x,y,width-1-x,height-1-y)<margin else 1 if min(x,y,width-1-x,height-1-y)<margin+band else 2 for x in range(width)]for y in range(height)]
checks=[];positions=0
for size in [32,16]:
    spec=G['frame'][str(size)];margin=spec['outside_transparent_margin_px'];band=spec['border_band_px']
    source=labels(3*size,3*size,margin,band)
    patches=[[row[c*size:(c+1)*size]for row in source[r*size:(r+1)*size]]for r in range(3)for c in range(3)]
    for cols,rows in G['frame']['cases_cells']:
        assert cols>=3 and rows>=3
        assembled=[]
        for y in range(rows*size):
            row=[];r=0 if y//size==0 else 2 if y//size==rows-1 else 1
            for x in range(cols*size):
                c=0 if x//size==0 else 2 if x//size==cols-1 else 1
                row.append(patches[G['frame']['patch_ids'][r][c]][y%size][x%size])
            assembled.append(row)
        assert assembled==labels(cols*size,rows*size,margin,band)
        positions+=rows*cols*size*size
        checks.append(dict(size=size,grid=[cols,rows],pixels=[cols*size,rows*size],symbolic_region_mismatches=0))
    for name,symbol in G['symbols'].items():
        rect=symbol[f'bounds{size}'];x0,y0,x1,y1=rect
        assert 0<x0<x1<size and 0<y0<y1<size
        assert [v//2 for v in symbol['bounds32']]==symbol['bounds16']
        assert x0+x1==size and y0+y1==size
        if 'protected_clear_center32' in symbol:
            clear=symbol[f'protected_clear_center{size}']
            assert x0<clear[0]<clear[2]<x1 and y0<clear[1]<clear[3]<y1
            assert [v//2 for v in symbol['protected_clear_center32']]==symbol['protected_clear_center16']
    assert G['symbols']['menu_arrow_up'][f'bounds{size}']==G['symbols']['menu_arrow_down'][f'bounds{size}']
report=dict(passed=True,status='symbolic-layout-preflight-not-produced-art',frame_layouts=len(checks),symbolic_region_positions=positions,cases=checks,symbol_bounds_checks=8,half_scale_bounds_exact=True,ui_images_produced=0,limitations=['no RGBA pixels, palette, contrast or readability evaluated','no game/9slice application consumer implemented','generated images must pass separate final-pixel and browser validation'])
# A dimension/role diagram: this is a schema illustration, not UI art or a PNG asset.
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="840" height="480" viewBox="0 0 840 480">','<rect width="840" height="480" fill="#f7f8fa"/>','<g font-family="sans-serif" fill="#172433"><text x="28" y="35" font-size="20">UI 9-slice contract — diagram only / no produced artwork</text>']
roles=['NW','N','NE','W','C','E','SW','S','SE']
for i,label in enumerate(roles):
    x=28+i%3*90;y=70+i//3*90
    svg.append(f'<rect x="{x}" y="{y}" width="90" height="90" fill="{["#dce7f1","#eef2f6"][i==4]}" stroke="#566a80"/><text x="{x+12}" y="{y+32}" font-size="16">{i}: {label}</text>')
svg+=['<text x="28" y="370" font-size="15">Each patch: 32×32 / 16×16 px</text>','<text x="28" y="398" font-size="15">Source frame: 96×96 / 48×48 px</text>','<text x="340" y="90" font-size="16">Corners stay fixed; edges and center repeat.</text>','<text x="340" y="120" font-size="16">Minimum: 3×3 cells. No fractional scaling.</text>','<text x="340" y="160" font-size="16">Outside clear margin: 2 / 1 px</text>','<text x="340" y="190" font-size="16">Border band: 4 / 2 px; center stays opaque.</text>','<text x="340" y="240" font-size="16">9 frame pieces + 4 symbols = 13 tiles / size</text>','<text x="340" y="270" font-size="16">Cursor / up / down / hollow selection bracket</text>','<text x="340" y="320" font-size="16">32px originals → 16px derivatives</text>','<text x="340" y="350" font-size="16">5 uses; 4 planned generation subjects</text>','<text x="28" y="452" font-size="15">Symbolic preflight ≠ final pixel, alpha, readability or browser acceptance.</text></g></svg>']
outputs={'evidence/geometry-validation.json':json.dumps(report,ensure_ascii=False,indent=2)+'\n','evidence/nine-slice-contract.svg':'\n'.join(svg)+'\n'}
for path,value in outputs.items():
    if args.check:assert (B/path).read_text()==value,path
    else:(B/path).write_text(value)
print(json.dumps({k:report[k]for k in ['passed','frame_layouts','symbolic_region_positions','symbol_bounds_checks','ui_images_produced']}))
