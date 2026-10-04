#!/usr/bin/env python3
"""Rebuild the candidate from archived originals; default is read-only validation.

Python 3.10+, Pillow and NumPy. --output must be a new directory outside this
archive. Reproduction compares decoded RGBA, not PNG encoder bytes.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import PIL
from PIL import Image, ImageDraw, ImageFont

BATCH = Path(__file__).resolve().parents[1]
NAMES = ['desert', 'swamp', 'bridge_vertical', 'barrier']
LABELS = ['砂漠', '沼', '縦橋・中間部', '結界']
PALETTE_DATA = json.loads((BATCH / 'palette.json').read_text())
PALETTE = np.array([tuple(bytes.fromhex(c[1:])) for c in PALETTE_DATA['colors']], dtype=np.int32)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def closest(array):
    distance = ((array.astype(np.int32)[..., None, :] - PALETTE) ** 2).sum(axis=-1)
    return PALETTE[distance.argmin(axis=-1)].astype(np.uint8)


def quantize(image, size):
    small = image.convert('RGB').resize((size, size), Image.Resampling.BOX)
    return Image.fromarray(closest(np.asarray(small))).convert('RGBA')


def join_edges(image, name):
    """Mirror-pair two boundary pixels; preserve the generated interior.

    Pair averaging uses integer floor and first palette entry in RGB ties.
    Applying horizontal then vertical pairing also keeps the corners equal.
    Two pixels survive as one identical edge in the BOX-derived 16px image.
    """
    a = np.array(image.convert('RGB'))
    for offset in range(2):
        pair = (a[:, offset].astype(np.int32) + a[:, -1-offset]) // 2
        a[:, offset] = a[:, -1-offset] = closest(pair)
    for offset in range(2):
        pair = (a[offset].astype(np.int32) + a[-1-offset]) // 2
        a[offset] = a[-1-offset] = closest(pair)
    if name == 'bridge_vertical':
        a[:, :2] = a[:, -2:] = tuple(bytes.fromhex('39738B'))
    return Image.fromarray(a).convert('RGBA')


def json_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')


def rebuild(out):
    config = json.loads((BATCH / 'source/extraction.json').read_text())
    tiles = {32: {}, 16: {}}
    report = {'format': 'dq1editor-generated-validation', 'version': 1,
              'runtime': {'pillow': PIL.__version__, 'numpy': np.__version__},
              'palette': PALETTE_DATA, 'images': [], 'edge_adjustments': [],
              'checks': [], 'scope': 'candidate visual assets only; no gameplay apply'}
    for name in NAMES:
        source = BATCH / 'source/generated' / (name + '.png')
        record = config['images'][name]
        assert digest(source) == record['sha256'], name + ': original hash changed'
        with Image.open(source) as original:
            assert list(original.size) == record['size']
            raw = quantize(original.crop(record['crop_xyxy']), 32)
        master = join_edges(raw, name)
        tiles[32][name] = master
        tiles[16][name] = quantize(master, 16)
        before, after = np.array(raw), np.array(master)
        coords = np.argwhere(np.any(before != after, axis=2))
        changes = [{'x': int(x), 'y': int(y), 'before': before[y,x].tolist(),
                    'after': after[y,x].tolist()} for y,x in coords]
        report['edge_adjustments'].append({'name': name, 'changed_pixels': len(changes),
                                            'pixels': changes})
        if out:
            p = out / 'evidence/pre-edge-32' / (name + '.png')
            p.parent.mkdir(parents=True, exist_ok=True)
            raw.save(p)
    for size in [32, 16]:
        folder = f'generated-{size}'
        collection = f'overworld-generated-r001-{size}'
        atlas = Image.new('RGBA', (size * 4, size))
        entries = []
        for index, name in enumerate(NAMES):
            image = tiles[size][name]
            a = np.array(image)
            colors = {tuple(c) for c in a[:, :, :3].reshape(-1, 3)}
            allowed = {tuple(c) for c in PALETTE.tolist()}
            checks = {'dimensions': image.size == (size, size),
                      'opaque': bool(np.all(a[:, :, 3] == 255)),
                      'palette_subset': colors <= allowed,
                      'north_south_equal': bool(np.array_equal(a[0], a[-1])),
                      'east_west_equal': bool(np.array_equal(a[:, 0], a[:, -1]))}
            if name == 'bridge_vertical':
                water = np.array([57, 115, 139, 255])
                checks['side_edges_match_existing_water'] = bool(np.all(a[:,0] == water) and np.all(a[:,-1] == water))
                # The generated center deck and both rail columns must continue at both ends.
                x0, x1 = (9, 23) if size == 32 else (5, 12)
                rail_columns = [7, 24] if size == 32 else [3, 12]
                checks['deck_center_continues'] = bool(np.all(a[0, x0:x1, 0] > a[0, x0:x1, 2]))
                checks['rails_continue'] = bool(np.array_equal(a[0, rail_columns], a[-1, rail_columns]))
            assert all(checks.values()), (name, size, checks)
            report['checks'].append({'name': name, 'size': size, **checks})
            report['images'].append({'path': f'{folder}/source/{name}.png',
                                     'size': [size, size], 'colors': len(colors),
                                     'rgba_sha256': hashlib.sha256(image.tobytes()).hexdigest()})
            atlas.paste(image, (index * size, 0))
            source_meta = {'kind': 'generated', 'path': f'source/{name}.png',
                           'original_repository_path': f'assets/tilesets/overworld-generated-r001/source/generated/{name}.png',
                           'prompt_repository_path': f'assets/tilesets/overworld-generated-r001/source/prompts/{name}.en.txt',
                           'prompt_ja_repository_path': f'assets/tilesets/overworld-generated-r001/source/prompts/{name}.ja.txt',
                           'derived': size == 16, 'edge_adjustment': 'opposite-pair-2px-v1',
                           'manual_art_corrections': False}
            if size == 16:
                source_meta['derived_from'] = {'tileset_id': 'overworld-generated-r001-32',
                                               'tile_id': index, 'size': {'width': 32, 'height': 32}}
            entries.append({'id': index, 'name': name, 'note': LABELS[index],
                            'group': 'overworld', 'tags': ['candidate', 'generated', name],
                            'source': source_meta,
                            'rect': {'x': index*size, 'y': 0, 'w': size, 'h': size}})
        manifest = {'format': 'dq1editor-tileset', 'version': 1,
                    'tileset_id': collection, 'name': f'生成フィールド補完 / {size}px / candidate',
                    'tile_size': {'width': size, 'height': size},
                    'atlas': {'image': 'atlas.png', 'width': 4*size, 'height': size,
                              'margin': 0, 'spacing': 0, 'packing': 'row-major'},
                    'tiles': entries, 'groups': [{'id': 'overworld', 'name': 'フィールド補完'}],
                    'animations': [], 'autotiles': [],
                    'provenance': {'method': 'image-generation-to-pixels', 'status': 'candidate',
                                   'user_approved': False, 'derived': size == 16,
                                   'master_tileset_id': 'overworld-generated-r001-32',
                                   'batch': 'overworld-generated-r001'}}
        cells = [{'x': x, 'y': y, 'tile_id': (y//4)*2 + x//4} for y in range(8) for x in range(8)]
        sample = {'format': 'dq1editor-tileset-preview', 'version': 1,
                  'width': 8, 'height': 8, 'cells': cells,
                  'note': '各4×4の反復検査用。地形境界やgameplayを表すマップではありません。'}
        sample_image = Image.new('RGBA', (8*size, 8*size))
        for c in cells:
            sample_image.paste(tiles[size][NAMES[c['tile_id']]], (c['x']*size, c['y']*size))
        production = {'format': 'dq1editor-content-batch', 'version': 1,
                      'batch': 'overworld-generated-r001', 'collection_id': collection,
                      'status': 'candidate', 'user_approved': False, 'tiles': 4, 'tile_size': size,
                      'method': 'image-generation-to-pixels', 'derived': size == 16,
                      'master_collection_id': 'overworld-generated-r001-32',
                      'producer': {'name': 'Built-in image_gen + deterministic Pillow/NumPy conversion'},
                      'pipeline': ['full-image recorded crop', 'BOX32', 'nearest RGB shared16 palette',
                                   'opposite edge pair normalization, outer 2px', 'bridge side edge water match']
                                  + (['BOX16 from adjusted32', 'same nearest RGB shared16 palette'] if size == 16 else []),
                      'palette_limit': 16, 'dither': False, 'manual_art_corrections': False,
                      'deterministic_edge_adjustments': True,
                      'source_repository_path': 'assets/tilesets/overworld-generated-r001/source',
                      'limitations': ['candidate。既存マップへ自動適用しません。',
                                      '同種反復と縦橋中間部の接続が対象です。',
                                      '橋端部・岸・道路との直接接続、沼アニメーションは未制作です。',
                                      '異種地形境界、全方向オートタイルは今回の対象外です。']}
        if out:
            target = out / folder
            (target / 'source').mkdir(parents=True, exist_ok=True)
            for name, image in tiles[size].items():
                image.save(target / 'source' / (name+'.png'))
            atlas.save(target/'atlas.png')
            sample_image.save(target/'sample-map.png')
            json_write(target/'manifest.json', manifest)
            json_write(target/'production.json', production)
            json_write(target/'sample-map.json', sample)
        else:
            for name, image in tiles[size].items():
                with Image.open(BATCH/folder/'source'/(name+'.png')) as saved:
                    assert saved.convert('RGBA').tobytes() == image.tobytes(), name
            for name, image in [('atlas.png', atlas), ('sample-map.png', sample_image)]:
                with Image.open(BATCH/folder/name) as saved:
                    assert saved.convert('RGBA').tobytes() == image.tobytes(), name
            for name, data in [('manifest.json', manifest), ('production.json', production), ('sample-map.json', sample)]:
                assert json.loads((BATCH/folder/name).read_text()) == data, name
    # Native pixels and nearest-neighbor views, including existing palette context.
    if out:
        evidence = out/'evidence'
        evidence.mkdir(exist_ok=True)
        font = ImageFont.load_default(size=17)
        board = Image.new('RGB', (1080, 930), '#142022')
        draw = ImageDraw.Draw(board)
        draw.text((20, 12), 'Generated overworld r001 / candidate / same 16-color palette', font=font, fill='#E7D9AC')
        for i, name in enumerate(NAMES):
            x = 20 + i*265
            draw.text((x, 45), name, font=font, fill='#E7D9AC')
            for size, y in [(32, 76), (16, 318)]:
                board.paste(tiles[size][name].resize((208,208), Image.Resampling.NEAREST), (x,y))
                board.paste(tiles[size][name], (x+217,y))
                draw.text((x,y+211), f'{size}px / native at right', font=font, fill='#92A0A0')
            repeated = Image.new('RGBA',(48,48))
            for yy in range(3):
                for xx in range(3): repeated.paste(tiles[16][name],(xx*16,yy*16))
            repeated.save(evidence/(name+'-repeat-16.png'))
            board.paste(repeated.resize((240,240),Image.Resampling.NEAREST),(x,588))
            draw.text((x,837),'16px / 3x3 repeat',font=font,fill='#92A0A0')
        board.save(evidence/'contact-sheet.png')
        context = Image.new('RGBA',(128,80))
        old = BATCH.parent/'method-comparison-r001/generated-16/source'
        palette_context = {n: Image.open(old/(n+'.png')).convert('RGBA') for n in ['grass_a','dirt','water','bridge_horizontal']}
        # Five-row uninterrupted vertical bridge over the archived comparison water.
        for y in range(5):
            for x in range(5): context.paste(tiles[16]['bridge_vertical'] if x==2 else palette_context['water'],(x*16,y*16))
        for y, (left, right) in enumerate([('desert','dirt'),('swamp','water'),('swamp','grass_a'),('barrier','grass_a'),('bridge_vertical','bridge_horizontal')]):
            context.paste(tiles[16][left],(96,y*16));context.paste(palette_context[right],(112,y*16))
        context.save(evidence/'existing-context-16.png')
        context.resize((768,480),Image.Resampling.NEAREST).save(evidence/'existing-context-preview.png')
        json_write(evidence/'pixel-validation.json', report)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    out = args.output.resolve() if args.output else None
    if out:
        if out == BATCH or BATCH in out.parents or out.exists():
            parser.error('--output must be a NEW directory outside the archived batch')
        out.mkdir(parents=True)
    report = rebuild(out)
    print(json.dumps({'passed': True, 'images': len(report['images']),
                      'edge_checks': len(report['checks']),
                      'output': str(out) if out else None}))


if __name__ == '__main__':
    main()
