"""Rebuild the two static king collections and their visual checks from the retained original."""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
from PIL import Image, ImageColor

BATCH = Path(__file__).resolve().parent
ROOT = BATCH.parents[2]
RECIPE = json.loads((BATCH / 'source/conversion.json').read_text())
PALETTE = [ImageColor.getrgb(color) for color in RECIPE['palette']]
RESAMPLING = Image.Resampling.BOX
ROLE = 'king_down_0'


def dump(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def png(image):
    stream = io.BytesIO()
    image.save(stream, 'PNG', optimize=False, compress_level=9)
    return stream.getvalue()


def quantize(source, threshold=128):
    dest = Image.new('RGBA', source.size)
    for y in range(source.height):
        for x in range(source.width):
            r, g, b, a = source.getpixel((x, y))
            if a >= threshold:
                rgb = min(PALETTE, key=lambda c: 3*(r-c[0])**2 + 4*(g-c[1])**2 + 2*(b-c[2])**2)
                dest.putpixel((x, y), (*rgb, 255))
    return dest


def make_sprites():
    source = BATCH / 'source/generated/king-down.png'
    assert hashlib.sha256(source.read_bytes()).hexdigest() == RECIPE['source_sha256']
    raw = Image.open(source).convert('RGBA')
    box = raw.getchannel('A').point(lambda a: 255 if a >= 200 else 0).getbbox()
    assert box == tuple(RECIPE['crop'])
    cropped = raw.crop(box)
    factor = min(24/cropped.width, 28/cropped.height)
    width = max(1, math.floor(cropped.width*factor + 1e-9))
    height = max(1, math.floor(cropped.height*factor + 1e-9))
    main = Image.new('RGBA', (32, 32))
    main.paste(quantize(cropped.resize((width, height), RESAMPLING)), ((32-width)//2, 30-height))
    rgba = [(*rgb, 255) for rgb in PALETTE] + [(0, 0, 0, 0)]
    for group in RECIPE['corrections_32']:
        for x, y, before, after in group['pixels']:
            assert main.getpixel((x,y)) == rgba[before], (x,y)
            main.putpixel((x,y), rgba[after])
    small = quantize(main.resize((16, 16), RESAMPLING))
    return {32: main, 16: small}


def records(size):
    collection = f'king-generated-r001-{size}'
    paths = 'assets/characters/king-generated-r001/source/'
    manifest = dict(format='dq1editor-tileset', version=1, tileset_id=collection,
                    name=f'王・正面静止 / {size}px', tile_size=dict(width=size, height=size),
                    atlas=dict(image='atlas.png', width=size, height=size, margin=0, spacing=0, packing='row-major'),
                    tiles=[dict(id=0, name=ROLE, note='王 / 正面静止 / candidate', tags=['candidate','generated','king','static','down'],
                                group='down', source=dict(kind='generated', path=f'source/{ROLE}.png', derived=size==16, frame=0,
                                    original_repository_path=paths+'generated/king-down.png', conversion_repository_path=paths+'conversion.json',
                                    prompts_repository_path=paths+'prompts.md'), rect=dict(x=0, y=0, w=size, h=size))],
                    animations=[], autotiles=[], groups=[dict(id='down', name='正面')],
                    provenance=dict(method='generated-sprite-to-pixels', status='candidate', user_approved=False))
    production = dict(format='dq1editor-content-batch', version=1, batch=BATCH.name, collection_id=collection,
                      status='candidate', user_approved=False, role='king', archetype='king', tile_size=size, derived=size==16,
                      tiles=1, representatives=1, generation_calls_completed=1, animations=0, autotiles=0)
    sample = dict(format='dq1editor-tileset-preview', version=1, width=1, height=1, cells=[dict(x=0,y=0,tile_id=0)])
    return {'manifest.json': dump(manifest), 'production.json': dump(production), 'sample-map.json': dump(sample)}


def reference(size, directory, filename):
    return Image.open(ROOT / 'assets' / directory / f'generated-{size}/source' / filename).convert('RGBA')


def castle_scene(sprite, on_carpet=False):
    size = sprite.width
    scene = Image.new('RGBA', (7*size, 7*size))
    def tile(name, x, y):
        source = reference(size, 'tilesets/castle-generated-r001', name+'.png')
        scene.alpha_composite(source, (x*size,y*size))
    for y in range(7):
        for x in range(7):
            tile('stone_floor', x, y)
    for y in range(3):
        for x in range(3):
            tile(f'carpet_floor0_{x}_{y}', x+2, y+(3 if on_carpet else 4))
    for y in range(2):
        for x in range(2):
            tile(f'throne_floor0_{x}_{y}', x+3, y+1)
    for role, column in [('soldier', 1), ('elder', 5)]:
        scene.alpha_composite(reference(size, f'characters/{role}-generated-r001', f'{role}_down_0.png'), (column*size,3*size))
    scene.alpha_composite(sprite, (3*size,3*size))
    return scene


def build():
    sprites = make_sprites()
    files, report = {}, {}
    for size, sprite in sprites.items():
        stem = f'generated-{size}/'
        bounds = sprite.getchannel('A').getbbox()
        assert bounds and bounds[0]>=size//8 and bounds[2]<=7*size//8 and bounds[1]>=size//16 and bounds[3]==15*size//16
        rgba = list(sprite.getdata()) if not hasattr(sprite,'get_flattened_data') else list(sprite.get_flattened_data())
        assert {p[3] for p in rgba} == {0,255}
        assert all(p[3] or p[:3] == (0,0,0) for p in rgba)
        colors = {p[:3] for p in rgba if p[3]}
        assert colors.issubset(set(PALETTE)) and len(colors)<=16
        bitmap = png(sprite)
        files[stem+f'source/{ROLE}.png'] = bitmap
        files[stem+'atlas.png'] = bitmap
        for name, content in records(size).items():
            files[stem+name] = content
        scene = castle_scene(sprite)
        files[f'evidence/castle-{size}.png'] = png(scene)
        files[f'evidence/carpet-{size}.png'] = png(castle_scene(sprite, on_carpet=True))
        report[size] = dict(bounds=bounds, opaque_colors=len(colors), rgba_sha256=hashlib.sha256(sprite.tobytes()).hexdigest(),
                            png_sha256=hashlib.sha256(bitmap).hexdigest(), foot_anchor=[size//2,15*size//16])
    files['evidence/pixels.json'] = dump(report)
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true', help='compare with committed deliverables')
    args = parser.parse_args()
    outputs = build()
    for relative, data in outputs.items():
        path = BATCH / relative
        if args.check:
            assert path.read_bytes() == data, path
        else:
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(data)
    print(f'{len(outputs)} outputs {"verified" if args.check else "written"}')
