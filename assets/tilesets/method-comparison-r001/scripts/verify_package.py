#!/usr/bin/env python3
"""Read-only integrity checks for the preserved comparison batch.

Requires Pillow and NumPy. Run from any directory. Native AIPaint command replay
is a separate check in verify_aipaint_jobs.mjs; this script independently decodes
PNG and project pixels, checks derivative pixels and verifies preserved bytes.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import re
import numpy as np
from PIL import Image
from reproduce_generated import verify_preserved_record, NORMALIZED_PROMPT_DESTINATIONS

BATCH = Path(__file__).resolve().parents[1]
COLLECTIONS = ['generated-32', 'generated-16', 'aipaint-32', 'aipaint-16']


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def safe(base, value):
    require(isinstance(value, str) and bool(re.fullmatch(r'[a-zA-Z0-9_./-]+', value))
            and not value.startswith('/') and '..' not in value.split('/'),
            f'Unsafe asset reference: {value!r}')
    target = base / value
    require(target.is_file(), f'Missing asset: {target.relative_to(BATCH)}')
    return target


def rgba(path):
    with Image.open(path) as im:
        return np.asarray(im.convert('RGBA'))


def reduce16(image, palette):
    im = Image.fromarray(image, 'RGBA').convert('RGB').resize((16, 16), Image.Resampling.BOX)
    arr = np.asarray(im, dtype=np.int32)
    distances = ((arr[:, :, None, :] - palette[None, None, :, :]) ** 2).sum(axis=3)
    rgb = palette[distances.argmin(axis=2)].astype(np.uint8)
    return np.concatenate([rgb, np.full((16,16,1),255,np.uint8)], axis=2)


def check(original=None):
    palette = np.array([tuple(bytes.fromhex(c[1:])) for c in read(BATCH/'palette.json')['colors']], dtype=np.int32)
    allowed = set(map(tuple, palette.tolist()))
    summaries = []
    images = {}
    for name in COLLECTIONS:
        base = BATCH/name
        m = read(base/'manifest.json')
        p = read(base/'production.json')
        size = int(name.rsplit('-',1)[1])
        require(m['format']=='dq1editor-tileset' and m['version']==1, f'Bad manifest: {name}')
        require(m['tileset_id']=='method-'+name and len(m['tiles'])==16, f'Identity/count: {name}')
        require(p['status']=='candidate' and p['user_approved'] is False, f'Unexpected approval: {name}')
        require(m['tile_size']=={'width':size,'height':size}, f'Tile size: {name}')
        atlas = rgba(safe(base,m['atlas']['image']))
        require(atlas.shape==(size*4,size*4,4), f'Atlas size: {name}')
        require(np.all(atlas[:,:,3]==255), f'Unexpected transparency: {name}')
        colors = set(map(tuple,atlas[:,:,:3].reshape(-1,3).tolist()))
        require(colors <= allowed, f'Palette mismatch: {name}')
        by_id = {}; by_name = {}
        for t in m['tiles']:
            source = t['source']
            for field in ['path','project','job','original','master_image','extraction','palette','prompt']:
                if field in source:
                    safe(base,source[field])
            im = rgba(base/source['path'])
            require(im.shape==(size,size,4), f'Individual size: {name}/{t["name"]}')
            r = t['rect']; expected = atlas[r['y']:r['y']+r['h'],r['x']:r['x']+r['w']]
            require(np.array_equal(im,expected),f'Atlas/individual pixels differ: {name}/{t["name"]}')
            if name=='aipaint-16':
                require('master32/' in source['project'] and 'master32/' in source['job'] and source.get('derived') is True,
                        f'Missing derived-master disclosure: {t["name"]}')
                project=read(base/source['project'])
                require((project['width'],project['height'])==(32,32), f'Master dimensions: {t["name"]}')
            by_id[t['id']] = im; by_name[t['name']] = im
        images[name] = by_name
        sample = read(base/'sample-map.json')
        require(sample['format']=='dq1editor-tileset-preview', f'Sample format: {name}')
        expected = np.zeros((sample['height']*size,sample['width']*size,4),dtype=np.uint8)
        for c in sample['cells']:
            x,y=c['x']*size,c['y']*size
            expected[y:y+size,x:x+size]=by_id[c['tile_id']]
        require(np.array_equal(expected,rgba(base/'sample-map.png')),f'Sample PNG does not match layout: {name}')
        summaries.append({'collection':name,'tile_size':size,'tiles':len(by_name),'opaque':True,'colors':len(colors),'atlas_matches_individuals':True,'sample_matches_layout':True,'source_references_are_safe_and_exist':True,'status':'candidate'})
    for method in ['generated','aipaint']:
        for name,master in images[method+'-32'].items():
            require(np.array_equal(reduce16(master,palette),images[method+'-16'][name]),f'32→16 derivative differs: {method}/{name}')
    native = []
    for tile in list(images['aipaint-32'])+['atlas']:
        base=BATCH/'aipaint-32/originals'/tile
        project=read(base/'project.paint.json'); manifest=read(base/'manifest.json')
        composite=Image.new('RGBA',(project['width'],project['height']))
        for layer in project['layers']:
            require(layer['opacity']==1, f'Unexpected layer opacity: {tile}')
            pixels=Image.frombytes('RGBA',composite.size,base64.b64decode(layer['pixels'],validate=True))
            if layer['visible']:
                composite=Image.alpha_composite(composite,pixels)
        decoded=rgba(base/'image.png')
        require(np.array_equal(np.asarray(composite),decoded),f'PNG/project pixels differ: {tile}')
        require(digest(decoded.tobytes())==manifest['rgbaSHA256'],f'PNG/replay RGBA digest differs: {tile}')
        if tile!='atlas':
            require(np.array_equal(decoded,images['aipaint-32'][tile]),f'Collection/native pixels differ: {tile}')
        else:
            require(np.array_equal(decoded,rgba(BATCH/'aipaint-32/atlas.png')),'Atlas/native pixels differ')
        native.append(tile)
    ledgers=[BATCH/'evidence/aipaint-and-comparison-preservation.json',BATCH/'source/generated/preservation.json']
    byte_records=0
    total_records=0
    normalized_prompts=set()
    for ledger_path in ledgers:
        ledger=read(ledger_path)
        for r in ledger['records']:
            safe(BATCH,r['destination'])
            mode=verify_preserved_record(r,original)
            if mode=='byte-identical':
                byte_records+=1
            else:
                normalized_prompts.add(r['destination'])
            total_records+=1
    require(normalized_prompts==NORMALIZED_PROMPT_DESTINATIONS,'All three readable prompt copies must be checked')
    return {'format':'dq1editor-comparison-package-validation','version':1,'passed':True,'read_only':True,
            'collections':summaries,'derived16_matches_common_algorithm':True,'native_aipaint_png_projects_checked':len(native),
            'native_png_rgba_matches_replay_manifest':True,'preserved_byte_records_checked':byte_records,
            'normalized_text_records_checked':len(normalized_prompts),'original_text_archives_checked':1,
            'preservation_records_checked':total_records,
            'original_directory_compared':bool(original),'comparison_art_was_redrawn':False}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--original',type=Path,help='Optional original output/dq1-comparison directory for byte comparison')
    args=parser.parse_args()
    print(json.dumps(check(args.original),ensure_ascii=False,indent=2))
