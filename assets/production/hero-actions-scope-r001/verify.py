"""Audit the existing images referenced by the hero action production plan (Pillow)."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def verified_tile(tile, atlas, directory, size):
    rect = tile['rect']
    assert (rect['w'], rect['h']) == (size, size)
    box = (rect['x'], rect['y'], rect['x'] + size, rect['y'] + size)
    assert 0 <= box[0] < box[2] <= atlas.width and 0 <= box[1] < box[3] <= atlas.height
    with Image.open(directory / tile['source']['path']) as source:
        rgba = source.convert('RGBA')
    assert rgba.size == (size, size)
    assert rgba.tobytes() == atlas.crop(box).tobytes(), tile['name']
    assert rgba.getchannel('A').getbbox(), tile['name']
    return rgba


def collection(catalog, collection_id):
    entry = catalog[collection_id]
    path = ROOT / entry['manifest']
    manifest = read(path)
    assert manifest['tileset_id'] == collection_id
    production = read(ROOT / entry['production'])
    assert production['status'] == 'candidate' and production['user_approved'] is False
    with Image.open(path.parent / manifest['atlas']['image']) as image:
        atlas = image.convert('RGBA')
    return manifest, path.parent, atlas


def audit():
    plan = read(HERE / 'scope.json')
    entries = read(ROOT / 'assets/catalog.json')['collections']
    catalog = {c['id']: c for c in entries}
    assert len(catalog) == len(entries)
    walk = plan['walk']
    poses, walk_records = {}, []
    for size_text, name in walk['collections'].items():
        size = int(size_text)
        manifest, directory, atlas = collection(catalog, name)
        assert len(manifest['tiles']) == 8
        tiles = {t['id']: t for t in manifest['tiles']}
        animations = {a['id']: a for a in manifest['animations']}
        for direction, pair in walk['directions'].items():
            animation = animations[f'hero-{direction}']
            assert animation['frames'] == pair and animation['durations_ms'] == walk['durations_ms'] and animation['loop'] is True
            frames = []
            for phase, tile_id in enumerate(pair):
                tile = tiles[tile_id]
                assert tile['name'] == f'hero_{direction}_{phase}'
                image = verified_tile(tile, atlas, directory, size)
                assert image.getchannel('A').getbbox()[3] == size * 15 // 16
                frames.append(image)
            # Compare all RGBA channels. Alpha alone would miss a color-only change.
            left = memoryview(frames[0].tobytes()).cast("I")
            right = memoryview(frames[1].tobytes()).cast("I")
            changed = sum(a != b for a, b in zip(left, right))
            assert changed > 0
            poses[size, direction] = frames
            walk_records.append(dict(size=size, direction=direction, ids=pair, changed_pixels=changed,
                                     rgba_sha256=[hashlib.sha256(im.tobytes()).hexdigest() for im in frames]))
    effects = plan['effects']
    layout = read(ROOT / effects['layout'])
    assert layout['runtime_support'] is False
    effect_records = []
    for size_text, name in effects['collections'].items():
        size = int(size_text)
        manifest, directory, atlas = collection(catalog, name)
        tiles = {t['id']: t for t in manifest['tiles']}
        animations = {a['id']: a for a in manifest['animations']}
        for effect, ref in effects['selected'].items():
            animation = animations[effect]
            assert animation['frames'] == ref['frames'] and animation['loop'] is False
            assert animation['durations_ms'] == ref['durations_ms'] == layout['durations_ms'][effect]
            anchor = layout[f'anchors{size}'][effect]
            expected_y = size//2 if ref['anchor'] == 'target_center' else 3*size//4
            assert anchor == [size//2, expected_y]
            hashes = []
            for phase, tile_id in enumerate(ref['frames']):
                assert tiles[tile_id]['name'] == f'{effect}_f{phase}'
                image = verified_tile(tiles[tile_id], atlas, directory, size)
                hashes.append(hashlib.sha256(image.tobytes()).hexdigest())
            effect_records.append(dict(size=size, effect=effect, ids=ref['frames'], anchor=anchor,
                                       total_ms=sum(animation['durations_ms']), rgba_sha256=hashes))
    batch = plan['next_batch']
    assert set(batch['directions']) == set(walk['directions'])
    assert batch['new_png_count'] == len(batch['directions']) * len(batch['sizes']) * batch['new_poses_per_direction']
    assert {a['id'] for a in plan['actions']} == {'idle','attack','item_use','hurt'}
    return dict(baseline=plan['base_commit'], catalog_count=len(entries), hero=walk_records, effects=effect_records), poses


def comparison(poses):
    # One column per direction; show the two existing phases side by side at the same magnification per row.
    out = Image.new('RGB', (560, 195), '#293441')
    draw = ImageDraw.Draw(out)
    for index, direction in enumerate(('down','left','right','up')):
        x = 8 + index * 140
        draw.text((x,4), f'{direction}  f0 / f1', fill='white')
        for row, size in enumerate((32,16)):
            y = 22 + 85*row
            for phase, sprite in enumerate(poses[size, direction]):
                sprite = sprite.resize((64,64), Image.Resampling.NEAREST)
                out.paste(sprite, (x+phase*64, y), sprite)
            draw.text((x,y+65), f'{size}px', fill='#bdccda')
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--write', action='store_true', help='regenerate the report and walk reference sheet')
    args = parser.parse_args()
    report, poses = audit()
    record, sheet = HERE/'verification.json', HERE/'walk-reference.png'
    if args.write:
        record.write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
        comparison(poses).save(sheet)
    else:
        # Later catalogs may grow; the audited reference files must still match the recorded pixels.
        recorded = read(record)
        assert report['catalog_count'] >= recorded['catalog_count']
        for key in ('baseline','hero','effects'):
            assert report[key] == recorded[key], key
        with Image.open(sheet) as saved:
            assert comparison(poses).tobytes() == saved.convert('RGB').tobytes()
    print('Verified 16 hero frames and 16 battle effect frames against their atlases.')
