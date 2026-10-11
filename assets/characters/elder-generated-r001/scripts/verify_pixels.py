"""Check saved deliverables independently of the build, including all atlas pixels."""
from pathlib import Path
import hashlib, json
import numpy as np
from PIL import Image

B=Path(__file__).resolve().parents[1]
C=json.loads((B/'source/conversion.json').read_text())
palette={tuple(bytes.fromhex(c[1:])) for c in C['palette']}
used=set();checks=[]
for size in [32,16]:
    root=B/f'generated-{size}'
    manifest=json.loads((root/'manifest.json').read_text())
    atlas=Image.open(root/'atlas.png').convert('RGBA')
    assert atlas.size==(size*4,size*2)
    for t in manifest['tiles']:
        im=Image.open(root/t['source']['path']).convert('RGBA');a=np.array(im)
        assert im.size==(size,size)
        r=t['rect'];assert atlas.crop((r['x'],r['y'],r['x']+size,r['y']+size)).tobytes()==im.tobytes()
        assert set(np.unique(a[:,:,3]))=={0,255};assert np.all(a[a[:,:,3]==0]==0)
        colors=set(map(tuple,a[a[:,:,3]>0,:3]));assert colors<=palette;used|=colors
        yy,xx=np.where(a[:,:,3]>0)
        bounds=[4,4,28,30] if size==32 else [2,2,14,15]
        assert xx.min()>=bounds[0] and yy.min()>=bounds[1] and xx.max()<bounds[2] and yy.max()==bounds[3]-1
        # Front/profile hair and short beard must survive the 16px reduction.
        if size==16 and t['id']<6:
            hair=a[4:6,:,:3];beard=a[7:8,:,:3]
            whites=[tuple(bytes.fromhex(v[1:])) for v in C['palette'][3:6]]
            assert any(tuple(p) in whites for p in hair.reshape(-1,3)),t['name']
            assert any(tuple(p) in whites for p in beard.reshape(-1,3)),t['name']
        checks.append(dict(size=size,id=t['id'],atlas_pixels_match=True,rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest()))
assert len(used)<=16
result=dict(passed=True,atlas_checks=len(checks),shared_visible_colors=len(used),checks=checks)
(B/'evidence/atlas-validation.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(dict(passed=True,atlas_checks=len(checks),shared_visible_colors=len(used))))
