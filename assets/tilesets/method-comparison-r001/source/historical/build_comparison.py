#!/usr/bin/env python3
"""Rebuild the DQ1 tileset comparison. Requires Pillow and NumPy.

Image-generation artwork is supplied through --source. AIPaint renders the
other atlas itself; this program only slices, pixel-converts, and lays out
existing images. It does not draw the AIPaint tiles.
"""
from pathlib import Path
import argparse
import json
import shutil
import hashlib
import base64
from PIL import Image, ImageDraw, ImageFont
import numpy as np

ROOT = Path(__file__).resolve().parent
PALETTE_HEX = [
    '#202D36', '#33433F', '#3E5945', '#568447', '#7CA35B', '#A8BC70',
    '#6B604E', '#947B53', '#C6A16A', '#E0C48B', '#455A66', '#66818A',
    '#92A0A0', '#39738B', '#63A7AF', '#E7D9AC',
]
RGB = np.array([tuple(bytes.fromhex(h[1:])) for h in PALETTE_HEX], dtype=np.int32)
IDS = [
    'grass_a', 'grass_b', 'dirt', 'water', 'tree', 'forest', 'rock', 'mountain',
    'path_vertical', 'path_horizontal', 'path_corner_ne', 'path_cross',
    'cottage', 'castle', 'cave', 'bridge_horizontal',
]
JP = ['草地A', '草地B', '土', '水面', '木', '森', '岩', '山',
      '縦道', '横道', '曲がり角', '十字路', '家', '城', '洞窟', '橋']
LABELS = {'generated': 'A  画像生成 → ドット化', 'aipaint': 'B  AIPaintで直接作画'}
FONT_PATH = Path('/root/.local/share/fonts/isekai-preview/NotoSansCJKjp-Regular.otf')


def font(size):
    if FONT_PATH.is_file():
        return ImageFont.truetype(str(FONT_PATH), size)
    return ImageFont.truetype('DejaVuSans.ttf', size)


def quantize(im, size=None):
    im = im.convert('RGB')
    if size is not None:
        im = im.resize(size, Image.Resampling.BOX)
    arr = np.asarray(im, dtype=np.int32)
    distances = ((arr[:, :, None, :] - RGB[None, None, :, :]) ** 2).sum(axis=3)
    return Image.fromarray(RGB[distances.argmin(axis=2)].astype(np.uint8)).convert('RGBA')


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def load_aipaint(path):
    im = Image.open(path).convert('RGBA')
    if im.size != (128, 128):
        raise ValueError(f'AIPaint atlas must be 128x128, got {im.size}')
    colors = set(map(tuple,np.asarray(im.convert('RGB')).reshape(-1,3).tolist()))
    allowed = set(map(tuple, RGB.tolist()))
    if not colors <= allowed:
        raise ValueError(f'AIPaint atlas has {len(colors-allowed)} colors outside the shared palette')
    if not np.all(np.asarray(im.getchannel('A'))==255):
        raise ValueError('Opaque terrain atlas required')
    return [im.crop((c*32, r*32, (c+1)*32, (r+1)*32)) for r in range(4) for c in range(4)]


def load_generated(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    if w != h:
        raise ValueError(f'Generation must be a square 4x4 atlas, got {im.size}')
    # The generated contact sheet contains thin separator lines. Find those
    # within a narrow window around each nominal quarter; remove only the
    # layout separators. The terrain, silhouettes, paths, and shading are
    # otherwise untouched.
    gray = np.asarray(im, dtype=float) @ np.array([.2126,.7152,.0722])
    bounds=[]
    for axis in [0,1]:
        score=np.median(gray,axis=axis)
        n=len(score)
        interior=[]
        for i in [1,2,3]:
            k=round(n*i/4)
            radius=round(n*.018)
            lo=max(0,k-radius);hi=min(n,k+radius+1)
            interior.append(lo+int(np.argmin(score[lo:hi])))
        bounds.append([0,*interior,n])
    xs,ys=bounds
    tiles=[]
    crops=[]
    for r in range(4):
        for c in range(4):
            box=(xs[c]+(2 if c else 0),ys[r]+(2 if r else 0),
                 xs[c+1]-(2 if c<3 else 0),ys[r+1]-(2 if r<3 else 0))
            crops.append({'id':IDS[r*4+c],'box_xyxy':box})
            tiles.append(quantize(im.crop(box),(32,32)))
    save_json(ROOT/'generated'/'extraction.json',{'source_size':[w,h],
        'detected_x':xs,'detected_y':ys,'separator_crop_pixels':2,
        'resize':'BOX area average','quantization':'nearest RGB in shared 16-color palette',
        'dither':False,'manual_art_corrections':False,'crops':crops})
    return tiles


def atlas(tiles):
    s = tiles[0].width
    im = Image.new('RGBA', (s*4, s*4))
    for i,t in enumerate(tiles):
        im.paste(t, ((i%4)*s, (i//4)*s))
    return im


def map_grid():
    # Identical logical tile placement is used for every renderer and size.
    return [
        [0,1,5,5,0,7,7,3,3,0],
        [1,4,0,0,13,0,14,3,3,1],
        [0,0,1,0,8,1,6,3,3,0],
        [5,0,0,4,8,0,1,3,3,4],
        [5,12,1,0,8,0,12,3,3,0],
        [0,10,9,9,11,9,9,15,15,9],
        [1,0,0,0,8,0,1,3,3,0],
        [0,1,0,4,8,1,4,3,3,1],
        [1,2,2,0,8,0,6,3,3,0],
        [0,2,2,1,8,0,7,3,3,0],
    ]


def compose_map(tiles):
    grid = map_grid()
    s = tiles[0].width
    im = Image.new('RGBA', (10*s,10*s))
    for y,row in enumerate(grid):
        for x,i in enumerate(row):
            im.paste(tiles[i], (x*s,y*s))
    return im


def tiled3(im):
    out = Image.new('RGBA',(im.width*3,im.height*3))
    for y in range(3):
        for x in range(3):
            out.paste(im,(x*im.width,y*im.height))
    return out


def base_board(width, height, title, subtitle):
    out = Image.new('RGB',(width,height),'#15212b')
    d=ImageDraw.Draw(out)
    d.text((32,22),title,font=font(30),fill='#f0e4c8')
    d.text((33,65),subtitle,font=font(18),fill='#a9b7bb')
    return out,d


def make_atlas_board(sets, size):
    out,d = base_board(1376,970,'DQ1 マップチップ試作 / 16種類',
        f'1チップ {size}×{size}px ・ 共通16色 ・ 同じ題材と順序 ・ 表示は最近傍拡大')
    for k,side in enumerate(['generated','aipaint']):
        ox=32+k*672
        d.text((ox,110),LABELS[side],font=font(25),fill='#f1ead8')
        for i,t in enumerate(sets[side][size]):
            x=ox+(i%4)*160; y=160+(i//4)*191
            out.paste(t.resize((144,144),Image.Resampling.NEAREST),(x,y))
            d.text((x,y+148),f'{i+1:02}  {JP[i]}',font=font(19),fill='#c6d1d0')
    d.text((32,941),'Aは原画のセル切り出し・縮小・減色のみ。BはAIPaintの描画ジョブから出力。',font=font(17),fill='#a9b7bb')
    return out


def make_map_board(sets, size):
    out,d=base_board(1376,881,'同じ10×10マップへ配置',
        f'1チップ {size}×{size}px ・ マップ原寸 {size*10}×{size*10}px ・ 配置も色数も共通')
    for k,side in enumerate(['generated','aipaint']):
        ox=32+k*672
        d.text((ox,112),LABELS[side],font=font(25),fill='#f1ead8')
        m=compose_map(sets[side][size])
        out.paste(m.resize((640,640),Image.Resampling.NEAREST),(ox,161))
    d.text((32,820),'16種類だけの試作です。地形の境界専用チップ・水際オートタイル・アニメーションは含みません。',font=font(18),fill='#bac7c8')
    d.text((32,848),'16px版は、両方式とも32px版から同じ平均縮小と16色への減色で作っています。',font=font(17),fill='#a9b7bb')
    return out


def make_repeat_board(sets):
    size=32
    out,d=base_board(1376,812,'3×3反復で接続を確認',
        '草地A・水面・縦道・横道をそれぞれ9枚並べています。')
    for k,side in enumerate(['generated','aipaint']):
        ox=32+k*672
        d.text((ox,109),LABELS[side],font=font(25),fill='#f1ead8')
        for p,i in enumerate([0,3,8,9]):
            x=ox+(p%2)*320; y=158+(p//2)*322
            t=tiled3(sets[side][size][i]).resize((288,288),Image.Resampling.NEAREST)
            out.paste(t,(x,y))
            d.text((x,y+291),JP[i],font=font(18),fill='#c6d1d0')
    return out


def write_manifests(sets):
    all_metrics={}
    for side in ['generated','aipaint']:
        all_metrics[side]={}
        for s in [32,16]:
            folder=ROOT/side/f'{s}px'
            folder.mkdir(parents=True,exist_ok=True)
            tiles=sets[side][s]
            tile_entries=[]
            for i,(name,jp,t) in enumerate(zip(IDS,JP,tiles)):
                t.save(folder/f'{name}.png')
                source={'kind':side,'path':f'{name}.png'}
                if side=='aipaint':
                    source.update({'project':f'../{name}/project.paint.json',
                                   'job':f'../jobs/{name}.job.json',
                                   'note':'32px master project; 16px version is a deterministic reduction'})
                else:
                    source['original']='../source-atlas.png'
                tile_entries.append({'id':i,'name':name,'tags':['comparison',side],
                    'group':'trial','note':jp,'source':source,
                    'rect':{'x':(i%4)*s,'y':(i//4)*s,'w':s,'h':s}})
            a=atlas(tiles)
            a.save(folder/'atlas.png')
            compose_map(tiles).save(folder/'sample-map.png')
            manifest={'format':'dq1editor-tileset','version':1,
                'tileset_id':f'comparison-{side}-{s}', 'name':f'{LABELS[side]} / {s}px trial',
                'tile_size':{'width':s,'height':s},
                'atlas':{'image':'atlas.png','width':s*4,'height':s*4,'margin':0,'spacing':0,'packing':'row-major'},
                'tiles':tile_entries, 'animations':[], 'autotiles':[], 'groups':[]}
            save_json(folder/'manifest.json',manifest)
            save_json(folder/'sample-map.json',{'format':'dq1editor-tileset-preview','version':1,
                'width':10,'height':10,'cells':[{'x':x,'y':y,'tile_id':i}
                    for y,row in enumerate(map_grid()) for x,i in enumerate(row)]})
            count=len(np.unique(np.asarray(a.convert('RGB')).reshape(-1,3),axis=0))
            all_metrics[side][str(s)]={'tile_count':16,'atlas_size':list(a.size),
                'color_count':count,'opaque':True,
                'atlas_sha256':hashlib.sha256((folder/'atlas.png').read_bytes()).hexdigest()}
    save_json(ROOT/'validation.json',all_metrics)
    save_json(ROOT/'palette.json',{'colors':PALETTE_HEX,'limit':16})
    save_json(ROOT/'sample-map-layout.json',{'width':10,'height':10,'tiles':IDS,'rows':map_grid()})


def data_uri(im):
    import io
    out=io.BytesIO()
    im.save(out,format='PNG')
    return 'data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()


def write_html(sets):
    payload={side:{str(s):{'atlas':data_uri(atlas(sets[side][s])),
                          'map':data_uri(compose_map(sets[side][s])),
                          'tiles':[data_uri(t) for t in sets[side][s]]}
                    for s in [32,16]} for side in ['generated','aipaint']}
    html='''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DQ1 マップチップ制作比較</title><style>
*{box-sizing:border-box}body{margin:0;background:#15212b;color:#ede4cf;font:16px/1.7 system-ui,sans-serif}main{max-width:1420px;margin:auto;padding:28px}h1{font-size:27px;margin:0}p{color:#b7c5c7}button,select{font:inherit;padding:8px 16px;background:#233540;color:#ede4cf;border:1px solid #728882;border-radius:6px}button[aria-pressed=true]{background:#658150;color:white}nav{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:24px 0}.cols{display:grid;grid-template-columns:1fr 1fr;gap:28px}section{min-width:0}h2{font-size:21px}.viewport{overflow:auto;background:#111b23;padding:12px;min-height:100px}.viewport img{display:block;image-rendering:pixelated;max-width:none}.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.tile img{width:100%;image-rendering:pixelated}.tile p{font-size:14px;margin:4px 0}footer{margin-top:22px;color:#adbdc0;font-size:14px}.modehint{margin:6px 0}@media(max-width:700px){main{padding:16px}.cols{grid-template-columns:1fr}.tiles{gap:7px}}
</style><main><h1>DQ1 マップチップ制作比較</h1><p>16種類・共通16色。Aは画像生成した原画をドット化し、BはAIPaintの描画機能で直接作っています。</p>
<nav><span>チップ寸法</span><button id="s32" aria-pressed="true">32×32</button><button id="s16" aria-pressed="false">16×16</button><span>表示</span><select id="mode"><option value="map">同じ配置のマップ</option><option value="tiles">チップ一覧</option><option value="atlas">アトラス</option><option value="repeat">3×3反復</option></select><span>倍率</span><select id="zoom"><option value="1">1倍</option><option value="2" selected>2倍</option><option value="4">4倍</option><option value="6">6倍</option></select><select id="tile"><option value="0">草地A</option><option value="3">水面</option><option value="8">縦道</option><option value="9">横道</option></select></nav>
<p class="modehint" id="hint"></p><div class="cols"><section><h2>A 画像生成 → ドット化</h2><div id="generated"></div></section><section><h2>B AIPaintで直接作画</h2><div id="aipaint"></div></section></div>
<footer>32px版を基本としています。16px版は両方とも32px版から同じ平均縮小と減色で作った比較用です。水際や地形境界の専用チップ、アニメーションは今回の16種類に含みません。生成側の継ぎ目や道幅には手修正を加えていません。</footer>
<script>const DATA=__DATA__;const NAMES=__NAMES__;let size=32;const $=id=>document.getElementById(id);function render(){const m=$('mode').value,z=+$('zoom').value;$('tile').style.display=m==='repeat'?'':'none';$('hint').textContent=`1チップ ${size}×${size}px / マップ ${size*10}×${size*10}px / 最近傍で${z}倍表示`;for(const side of ['generated','aipaint']){const box=$(side),d=DATA[side][size];box.replaceChildren();if(m==='tiles'){box.className='tiles';d.tiles.forEach((u,i)=>{const e=document.createElement('div');e.className='tile';const im=new Image();im.src=u;const p=document.createElement('p');p.textContent=String(i+1).padStart(2,'0')+' '+NAMES[i];e.append(im,p);box.append(e);});}else{box.className='viewport';if(m==='repeat'){const c=document.createElement('canvas');c.width=c.height=size*3;const cx=c.getContext('2d');cx.imageSmoothingEnabled=false;const im=new Image();im.onload=()=>{for(let y=0;y<3;y++)for(let x=0;x<3;x++)cx.drawImage(im,x*size,y*size);const out=new Image();out.src=c.toDataURL();out.style.width=c.width*z+'px';box.replaceChildren(out);};im.src=d.tiles[+$('tile').value];}else{const im=new Image();im.src=d[m];im.style.width=(m==='map'?size*10:size*4)*z+'px';box.append(im);}}}for(const s of [16,32])$('s'+s).setAttribute('aria-pressed',String(s===size));}for(const s of [16,32])$('s'+s).onclick=()=>{size=s;render();};for(const n of ['mode','zoom','tile'])$(n).onchange=render;render();</script></main>'''
    html=html.replace('__DATA__',json.dumps(payload)).replace('__NAMES__',json.dumps(JP,ensure_ascii=False))
    (ROOT/'DQ1-mapchip-comparison.html').write_text(html,encoding='utf-8')


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--source',required=True,type=Path)
    p.add_argument('--aipaint-atlas',required=True,type=Path)
    args=p.parse_args()
    gd=ROOT/'generated'
    gd.mkdir(parents=True,exist_ok=True)
    dst=gd/'source-atlas.png'
    if args.source.resolve()!=dst.resolve():
        shutil.copy2(args.source,dst)
    sets={'generated':{32:load_generated(dst)},'aipaint':{32:load_aipaint(args.aipaint_atlas)}}
    for side in sets:
        sets[side][16]=[quantize(t,(16,16)) for t in sets[side][32]]
    write_manifests(sets)
    for s in [32,16]:
        make_atlas_board(sets,s).save(ROOT/f'DQ1-tiles-{s}px-comparison.png')
        make_map_board(sets,s).save(ROOT/f'DQ1-map-{s}px-comparison.png')
    make_repeat_board(sets).save(ROOT/'DQ1-repeat-comparison.png')
    write_html(sets)
    print(json.dumps({'output':str(ROOT),'source_size':Image.open(dst).size,
        'files_created':['DQ1-tiles-32px-comparison.png','DQ1-map-32px-comparison.png',
                         'DQ1-tiles-16px-comparison.png','DQ1-map-16px-comparison.png',
                         'DQ1-repeat-comparison.png','DQ1-mapchip-comparison.html'],
        'validation':json.loads((ROOT/'validation.json').read_text())},ensure_ascii=False,indent=2))


if __name__=='__main__':
    main()
