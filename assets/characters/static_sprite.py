"""Generate a static NPC's two source sprites, collection files and castle placement samples."""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
from PIL import Image, ImageColor


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def png(image):
    stream = io.BytesIO()
    image.save(stream, 'PNG', optimize=False, compress_level=9)
    return stream.getvalue()


def quantize(source, palette, *, rgb_weights=(3, 4, 2)):
    wr, wg, wb = rgb_weights
    output = Image.new('RGBA', source.size)
    for y in range(source.height):
        for x in range(source.width):
            r, g, b, alpha = source.getpixel((x, y))
            if alpha < 128:
                continue
            rgb = min(palette, key=lambda c: wr*(r-c[0])**2 + wg*(g-c[1])**2 + wb*(b-c[2])**2)
            output.putpixel((x, y), (*rgb, 255))
    return output


def make_sprites(batch, recipe, palette):
    source = batch / 'source' / recipe['source']
    assert hashlib.sha256(source.read_bytes()).hexdigest() == recipe['source_sha256']
    raw = Image.open(source).convert('RGBA')
    bounds = raw.getchannel('A').point(lambda a: 255 if a >= recipe['crop_alpha_min'] else 0).getbbox()
    assert bounds == tuple(recipe['crop'])
    crop = raw.crop(bounds)
    factor = min(24/crop.width, 28/crop.height)
    width, height = (max(1, math.floor(v*factor + 1e-9)) for v in crop.size)
    primary = Image.new('RGBA', (32, 32))
    primary.paste(quantize(crop.resize((width, height), Image.Resampling.BOX), palette), ((32-width)//2, 30-height))
    colors = [(*rgb, 255) for rgb in palette] + [(0, 0, 0, 0)]
    for group in recipe['corrections_32']:
        for x, y, before, after in group['pixels']:
            assert primary.getpixel((x, y)) == colors[before], (x, y)
            primary.putpixel((x, y), colors[after])
    return {32: primary, 16: quantize(primary.resize((16, 16), Image.Resampling.BOX), palette)}


def records(batch, role, label, size):
    collection = f'{batch.name}-{size}'
    tile = f'{role}_down_0'
    source_dir = f'assets/characters/{batch.name}/source/'
    source = dict(kind='generated', path=f'source/{tile}.png', derived=size == 16, frame=0,
                  original_repository_path=source_dir+f'generated/{role}-down.png',
                  conversion_repository_path=source_dir+'conversion.json', prompts_repository_path=source_dir+'prompts.md')
    manifest = dict(format='dq1editor-tileset', version=1, tileset_id=collection, name=f'{label}・正面静止 / {size}px',
                    tile_size=dict(width=size, height=size),
                    atlas=dict(image='atlas.png', width=size, height=size, margin=0, spacing=0, packing='row-major'),
                    tiles=[dict(id=0, name=tile, note=f'{label} / 正面静止 / candidate',
                                tags=['candidate', 'generated', role, 'static', 'down'], group='down',
                                source=source, rect=dict(x=0, y=0, w=size, h=size))],
                    animations=[], autotiles=[], groups=[dict(id='down', name='正面')],
                    provenance=dict(method='generated-sprite-to-pixels', status='candidate', user_approved=False))
    production = dict(format='dq1editor-content-batch', version=1, batch=batch.name, collection_id=collection,
                      status='candidate', user_approved=False, role=role, archetype=role, tile_size=size, derived=size == 16,
                      tiles=1, representatives=1, generation_calls_completed=1, animations=0, autotiles=0)
    sample = dict(format='dq1editor-tileset-preview', version=1, width=1, height=1, cells=[dict(x=0, y=0, tile_id=0)])
    return {'manifest.json': json_bytes(manifest), 'production.json': json_bytes(production), 'sample-map.json': json_bytes(sample)}


def castle_scene(assets, sprite, neighbors, on_carpet):
    size = sprite.width
    scene = Image.new('RGBA', (7*size, 7*size))

    def place(directory, name, x, y):
        path = assets / directory / f'generated-{size}/source/{name}.png'
        with Image.open(path) as source:
            scene.alpha_composite(source.convert('RGBA'), (x*size, y*size))

    castle = 'tilesets/castle-generated-r001'
    for y in range(7):
        for x in range(7):
            place(castle, 'stone_floor', x, y)
    for y in range(3):
        for x in range(3):
            place(castle, f'carpet_floor0_{x}_{y}', x+2, y+(3 if on_carpet else 4))
    for y in range(2):
        for x in range(2):
            place(castle, f'throne_floor0_{x}_{y}', x+3, y+1)
    for directory, name, column in neighbors:
        place('characters/'+directory, name, column, 3)
    scene.alpha_composite(sprite, (3*size, 3*size))
    return scene


def build(batch, role, label, neighbors):
    recipe = json.loads((batch/'source/conversion.json').read_text())
    palette = [ImageColor.getrgb(color) for color in recipe['palette']]
    outputs, report = {}, {}
    for size, sprite in make_sprites(batch, recipe, palette).items():
        stem = f'generated-{size}/'
        bounds = sprite.getchannel('A').getbbox()
        assert bounds and bounds[0] >= size//8 and bounds[2] <= 7*size//8
        assert bounds[1] >= size//16 and bounds[3] == 15*size//16
        pixels = sprite.get_flattened_data() if hasattr(sprite, 'get_flattened_data') else sprite.getdata()
        assert {p[3] for p in pixels} == {0, 255}
        assert all(p[3] or p[:3] == (0, 0, 0) for p in pixels)
        colors = {p[:3] for p in pixels if p[3]}
        assert colors.issubset(set(palette)) and len(colors) <= 16
        bitmap = png(sprite)
        outputs[stem+f'source/{role}_down_0.png'] = outputs[stem+'atlas.png'] = bitmap
        for name, data in records(batch, role, label, size).items():
            outputs[stem+name] = data
        for scene, carpet in [('castle', False), ('carpet', True)]:
            outputs[f'evidence/{scene}-{size}.png'] = png(castle_scene(batch.parents[1], sprite, neighbors, carpet))
        report[size] = dict(bounds=bounds, opaque_colors=len(colors), rgba_sha256=hashlib.sha256(sprite.tobytes()).hexdigest(),
                            png_sha256=hashlib.sha256(bitmap).hexdigest(), foot_anchor=[size//2, 15*size//16])
    outputs['evidence/pixels.json'] = json_bytes(report)
    return outputs


def run(script, role, label, neighbors):
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true', help='compare with committed deliverables')
    check = parser.parse_args().check
    batch = Path(script).resolve().parent
    outputs = build(batch, role, label, neighbors)
    for relative, data in outputs.items():
        path = batch/relative
        if check:
            assert path.read_bytes() == data, path
        else:
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(data)
    print(f'{len(outputs)} outputs {"verified" if check else "written"} for {role}')
