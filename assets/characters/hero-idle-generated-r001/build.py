"""Rebuild four hero idle sprites from their retained sheet and the original walking palette."""
import argparse
import hashlib
import io
import json
import sys
from pathlib import Path
from PIL import Image, ImageColor, ImageDraw

BATCH = Path(__file__).resolve().parent
sys.path.insert(0, str(BATCH.parent))
from static_sprite import json_bytes, png, quantize

DIRECTIONS = ('down', 'left', 'right', 'up')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def walk_image(walk, size, direction, phase):
    return Image.open(walk/f'generated-{size}/source/hero_{direction}_{phase}.png').convert('RGBA')


def make_reference(walk):
    sheet = Image.new('RGBA', (768, 768))
    for i, direction in enumerate(DIRECTIONS):
        pose = walk_image(walk, 32, direction, 0).resize((384,384), Image.Resampling.NEAREST)
        sheet.alpha_composite(pose, (i % 2 * 384, i // 2 * 384))
    return sheet


def make_pose(raw, definition, recipe, walking, palette, walk):
    direction = definition['direction']
    quadrant = definition['quadrant']
    source_alpha = walking['alpha_source_threshold']
    bounds = raw.crop(quadrant).getchannel('A').point(lambda a: 255 if a >= source_alpha else 0).getbbox()
    assert bounds
    expected = tuple(x + quadrant[i % 2] for i, x in enumerate(bounds))
    assert expected == tuple(definition['crop'])
    crop = raw.crop(expected)
    crop.putalpha(crop.getchannel('A').point(lambda a: 255 if a >= source_alpha else 0))
    h = walking['height32']
    dims = (max(1,round(crop.width*h/crop.height)), h)
    body = quantize(crop.resize(dims, Image.Resampling.BOX), palette, rgb_weights=(1,1,1))
    primary = Image.new('RGBA', (32,32))
    primary.paste(body, ((32-body.width)//2 + definition['offset_x'], walking['baseline32']-h))
    before_lock = primary.copy()
    lock = (0,0,32,recipe['head_lock_rows32'])
    head = walk_image(walk,32,direction,0).crop(lock)
    assert head.tobytes() == walk_image(walk,32,direction,1).crop(lock).tobytes()
    primary.paste(head, (0,0))
    colors = [(*rgb,255) for rgb in palette] + [(0,0,0,0)]
    for edit in definition['corrections']:
        for x,y,before,after in edit['pixels']:
            assert y >= lock[3] and primary.getpixel((x,y)) == colors[before], (direction,x,y)
            primary.putpixel((x,y), colors[after])
    assert primary.crop(lock).tobytes() == head.tobytes()
    secondary = quantize(primary.resize((16,16),Image.Resampling.BOX),palette,rgb_weights=(1,1,1))
    changed_head = sum(a != b for a,b in zip(head.get_flattened_data(), before_lock.crop(lock).get_flattened_data()))
    return {32:primary,16:secondary}, changed_head


def collection_files(size, poses):
    collection = f'{BATCH.name}-{size}'
    source_dir = f'assets/characters/{BATCH.name}/source/'
    atlas = Image.new('RGBA', (size*4,size))
    tiles = []
    outputs = {}
    for idx,direction in enumerate(DIRECTIONS):
        pose = poses[direction]
        name = f'hero_idle_{direction}'
        source_file = f'source/{name}.png'
        atlas.paste(pose,(idx*size,0))
        outputs[source_file] = png(pose)
        tiles.append(dict(id=idx, name=name, note=f'主人公 / {direction} / 待機',
                          tags=['candidate','generated','hero','idle',direction], group=direction,
                          source=dict(kind='generated', path=source_file, derived=size==16, frame=0,
                                      original_repository_path=source_dir+'generated/hero-idle-sheet.png',
                                      conversion_repository_path=source_dir+'conversion.json',
                                      prompts_repository_path=source_dir+'prompts.md'),
                          rect=dict(x=idx*size,y=0,w=size,h=size)))
    for tile in tiles:
        x = tile['rect']['x']
        assert atlas.crop((x,0,x+size,size)).tobytes() == poses[tile['group']].tobytes()
    manifest = dict(format='dq1editor-tileset', version=1, tileset_id=collection,
                    name=f'主人公4方向待機 / {size}px', tile_size=dict(width=size,height=size),
                    atlas=dict(image='atlas.png',width=size*4,height=size,margin=0,spacing=0,packing='row-major'),
                    tiles=tiles, animations=[], autotiles=[], groups=[dict(id=d,name=d) for d in DIRECTIONS],
                    provenance=dict(method='generated-idle-sheet-to-pixels',status='candidate',user_approved=False))
    production = dict(format='dq1editor-content-batch',version=1,batch=BATCH.name,collection_id=collection,
                      role='hero',action='idle',status='candidate',user_approved=False,tile_size=size,derived=size==16,
                      tiles=4,representatives=4,animations=0,autotiles=0,generation_calls_completed=1)
    sample = dict(format='dq1editor-tileset-preview',version=1,width=4,height=1,
                  cells=[dict(x=i,y=0,tile_id=i) for i in range(4)])
    outputs.update({'manifest.json':json_bytes(manifest),'production.json':json_bytes(production),
                    'sample-map.json':json_bytes(sample),'atlas.png':png(atlas)})
    return {f'generated-{size}/{name}':data for name,data in outputs.items()}


def comparison(walk, size, poses):
    sheet = Image.new('RGB',(364,312),'#353e49')
    draw = ImageDraw.Draw(sheet)
    for i,d in enumerate(DIRECTIONS):
        x = 68+72*i
        draw.text((x,6),d,fill='#f4f3e8')
        for j,im in enumerate((walk_image(walk,size,d,0),poses[d],walk_image(walk,size,d,1))):
            y = 26+72*j
            enlarged = im.resize((64,64),Image.Resampling.NEAREST)
            sheet.paste(enlarged,(x,y),enlarged)
            if i==0:
                draw.text((4,y+25),('Walk 0','Idle','Walk 1')[j],fill='#e8dbc4')
        sheet.paste(poses[d],(x+(64-size)//2,253),poses[d])
    draw.text((4,258),f'{size}px idle',fill='#e8dbc4')
    return sheet


def transition(walk,size,poses):
    frames = []
    for step in (0,'idle',1,'idle'):
        row = Image.new('RGB',(size*4,size),'#626975')
        for i,d in enumerate(DIRECTIONS):
            im = poses[d] if step=='idle' else walk_image(walk,size,d,step)
            row.paste(im,(i*size,0),im)
        frames.append(row.resize((256,64),Image.Resampling.NEAREST))
    stream = io.BytesIO()
    frames[0].save(stream,'GIF',save_all=True,append_images=frames[1:],duration=[180,720,180,720],loop=0,disposal=2)
    return stream.getvalue()


def foot_contact(image, direction):
    size = image.width
    sole_y = 15*size//16 - 1
    sole = [x for x in range(size) if image.getpixel((x,sole_y))[3]]
    shin = [x for x in range(size) if image.getpixel((x,3*size//4-1))[3]]
    spans = []
    for x in sole:
        if spans and x == spans[-1][1]:
            spans[-1][1] = x+1
        else:
            spans.append([x,x+1])
    if direction in ('down','up'):
        assert len(spans) == 2, (direction, size, spans)
    elif direction == 'left':
        assert len(spans) == 1 and min(sole) < min(shin)
    else:
        assert len(spans) == 1 and max(sole) > max(shin)
    return spans


def build():
    recipe = json.loads((BATCH/'source/conversion.json').read_text())
    walk = BATCH.parent / recipe['walk_batch']
    walk_recipe = (walk/'source/conversion.json').read_bytes()
    assert digest(walk_recipe) == recipe['walk_recipe_sha256']
    walking = json.loads(walk_recipe)
    palette = [ImageColor.getrgb(color) for color in walking['palette']]
    source = BATCH/'source'/recipe['source']
    assert digest(source.read_bytes()) == recipe['source_sha256']
    raw = Image.open(source).convert('RGBA')
    ref = BATCH/'source'/recipe['reference']
    assert digest(ref.read_bytes()) == recipe['reference_sha256']
    assert make_reference(walk).tobytes() == Image.open(ref).convert('RGBA').tobytes()
    assert [(f['direction'],f['id']) for f in recipe['frames']] == list(zip(DIRECTIONS,range(4)))
    images = {32:{},16:{}}
    report = {32:{},16:{}}
    for f in recipe['frames']:
        d = f['direction']
        poses, locked = make_pose(raw,f,recipe,walking,palette,walk)
        for size,im in poses.items():
            images[size][d] = im
            bbox = im.getchannel('A').getbbox()
            assert bbox and bbox[0]>0 and bbox[2]<size and bbox[1]>0 and bbox[3]==size*15//16
            pixels = im.get_flattened_data()
            assert {p[3] for p in pixels} == {0,255}
            assert all(p[3] or p[:3]==(0,0,0) for p in pixels)
            assert {p[:3] for p in pixels if p[3]}.issubset(set(palette))
            lock = (0,0,size,recipe['head_lock_rows32']*size//32)
            for phase in (0,1):
                stride = walk_image(walk,size,d,phase)
                assert stride.getchannel('A').getbbox()[3] == bbox[3]
                assert im.crop(lock).tobytes() == stride.crop(lock).tobytes()
                assert im.tobytes() != stride.tobytes()
            report[size][d] = dict(bounds=bbox,foot_anchor=[size//2,bbox[3]],head_rows_verified=lock[3],
                                   sole_spans=foot_contact(im,d),
                                   rgba_sha256=digest(im.tobytes()))
            if size == 32:
                report[size][d]['pixels_changed_by_head_lock'] = locked
    outputs = {}
    for size, poses in images.items():
        assert len({im.tobytes() for im in poses.values()})==4
        outputs.update(collection_files(size,poses))
        outputs[f'evidence/walk-idle-{size}.png'] = png(comparison(walk,size,poses))
        outputs[f'evidence/transition-{size}.gif'] = transition(walk,size,poses)
    outputs['evidence/pixels.json'] = json_bytes(report)
    return outputs


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    outputs=build()
    for name,data in outputs.items():
        path=BATCH/name
        if args.check:
            assert path.read_bytes()==data,name
        else:
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(data)
    print(f'{len(outputs)} outputs {"verified" if args.check else "written"} for hero idle')
