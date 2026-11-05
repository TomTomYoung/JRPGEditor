"""Pack directional hero poses into the asset library’s two static collections."""
from PIL import Image
from static_sprite import json_bytes, png


DIRECTIONS = ('down', 'left', 'right', 'up')


def collection_files(batch, action, label, size, poses):
    slug = action.replace('_', '-')
    collection = f'{batch.name}-{size}'
    source_dir = f'assets/characters/{batch.name}/source/'
    atlas = Image.new('RGBA', (size*4,size))
    tiles = []
    outputs = {}
    for idx,direction in enumerate(DIRECTIONS):
        pose = poses[direction]
        name = f'hero_{action}_{direction}'
        source_file = f'source/{name}.png'
        atlas.paste(pose,(idx*size,0))
        outputs[source_file] = png(pose)
        tiles.append(dict(id=idx, name=name, note=f'主人公 / {direction} / {label}',
                          tags=['candidate','generated','hero',slug,direction], group=direction,
                          source=dict(kind='generated', path=source_file, derived=size==16, frame=0,
                                      original_repository_path=source_dir+f'generated/hero-{slug}-sheet.png',
                                      conversion_repository_path=source_dir+'conversion.json',
                                      prompts_repository_path=source_dir+'prompts.md'),
                          rect=dict(x=idx*size,y=0,w=size,h=size)))
    for tile in tiles:
        x = tile['rect']['x']
        assert atlas.crop((x,0,x+size,size)).tobytes() == poses[tile['group']].tobytes()
    manifest = dict(format='dq1editor-tileset', version=1, tileset_id=collection,
                    name=f'主人公4方向{label} / {size}px', tile_size=dict(width=size,height=size),
                    atlas=dict(image='atlas.png',width=size*4,height=size,margin=0,spacing=0,packing='row-major'),
                    tiles=tiles, animations=[], autotiles=[], groups=[dict(id=d,name=d) for d in DIRECTIONS],
                    provenance=dict(method=f'generated-{slug}-sheet-to-pixels',status='candidate',user_approved=False))
    production = dict(format='dq1editor-content-batch',version=1,batch=batch.name,collection_id=collection,
                      role='hero',action=action,status='candidate',user_approved=False,tile_size=size,derived=size==16,
                      tiles=4,representatives=4,animations=0,autotiles=0,generation_calls_completed=1)
    sample = dict(format='dq1editor-tileset-preview',version=1,width=4,height=1,
                  cells=[dict(x=i,y=0,tile_id=i) for i in range(4)])
    outputs.update({'manifest.json':json_bytes(manifest),'production.json':json_bytes(production),
                    'sample-map.json':json_bytes(sample),'atlas.png':png(atlas)})
    return {f'generated-{size}/{name}':data for name,data in outputs.items()}
