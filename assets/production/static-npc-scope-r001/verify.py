"""Verify the reuse plan against catalog, candidate manifests, source pixels and atlas crops."""
import hashlib
import json
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def blob(path):
    data = path.read_bytes()
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


def main():
    scope = read(HERE / 'scope.json')
    catalog = read(ROOT / 'assets/catalog.json')['collections']
    collections = {c['id']: c for c in catalog}
    assert len(catalog) == len(collections)
    roles = {r['id']: r for r in scope['roles']}
    assert set(roles) == {'king', 'princess', 'innkeeper', 'shopkeeper', 'quest_npc'}
    assert {r['id'] for r in roles.values() if r['mode'] == 'dedicated'} == {'king', 'princess'}
    assert scope['next_batch']['role'] == 'king' and scope['next_batch']['new_source_png'] == 2
    evidence = []
    for role in roles.values():
        assert role['direction'] == 'down' and role['frames'] == 1
        if role['mode'] != 'reuse':
            continue
        assert [ref['size'] for ref in role['references']] == [32, 16]
        for ref in role['references']:
            entry = collections[ref['collection']]
            mp = ROOT / entry['manifest']
            m = read(mp)
            assert m['provenance']['status'] == 'candidate' and m['provenance']['user_approved'] is False
            tiles = [t for t in m['tiles'] if t['id'] == ref['tile_id']]
            assert len(tiles) == 1 and tiles[0]['name'] == ref['tile_name']
            tile = tiles[0]
            assert tile['group'] == 'down' and tile['source']['frame'] == 0
            source, atlas = mp.parent / tile['source']['path'], mp.parent / m['atlas']['image']
            with Image.open(source) as f, Image.open(atlas) as a:
                rgba = f.convert('RGBA')
                size = ref['size']
                assert rgba.size == (size, size) and a.size == (m['atlas']['width'], m['atlas']['height'])
                rect = tile['rect']; x, y = rect['x'], rect['y']
                assert (rect['w'], rect['h']) == rgba.size
                crop = a.convert('RGBA').crop((x, y, x + size, y + size))
                assert crop.tobytes() == rgba.tobytes()
                alpha = rgba.getchannel('A'); bounds = alpha.getbbox()
                assert bounds and set(alpha.tobytes()) == {0, 255}
                evidence.append(dict(role=role['id'], collection=entry['id'], tile=tile['name'], id=tile['id'],
                                     size=size, visible_bounds=bounds, manifest=entry['manifest'], manifest_blob=blob(mp),
                                     source=source.relative_to(ROOT).as_posix(), source_blob=blob(source), atlas_blob=blob(atlas),
                                     rgba_sha256=hashlib.sha256(rgba.tobytes()).hexdigest()))
    assert len(evidence) == 6
    return dict(catalog_size=len(catalog), reused_roles=3, planned_dedicated_roles=2,
                new_production_png_in_this_scope=0, references=evidence)


if __name__ == '__main__':
    print(json.dumps(main(), ensure_ascii=False, indent=2))
