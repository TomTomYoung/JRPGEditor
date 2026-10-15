"""Check saved deliverables independently of the build, including all atlas pixels."""
from pathlib import Path
import hashlib, json
import numpy as np
from PIL import Image

B=Path(__file__).resolve().parents[1]
C=json.loads((B/'source/conversion.json').read_text())
palette={tuple(bytes.fromhex(c[1:])) for c in C['palette']}
used=set();checks=[];body_checks=[]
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
        bounds=[6,8,26,30] if size==32 else [3,4,13,15]
        assert xx.min()>=bounds[0] and yy.min()>=bounds[1] and xx.max()<bounds[2] and yy.max()==bounds[3]-1
        height=int(yy.max()-yy.min()+1);width=int(xx.max()-xx.min()+1)
        assert height <= (22 if size==32 else 11) and width <= (18 if size==32 else 9)
        for role in ['hero','villager','soldier','merchant','priest','villager-female','elder','mage']:
            adult_path=B.parent/f'{role}-generated-r001'/f'generated-{size}'/'source'/(t['name'].replace('child_',role.replace('-','_')+'_')+'.png')
            adult=np.array(Image.open(adult_path).convert('RGBA'));ay=np.where(adult[:,:,3]>0)[0]
            assert height < int(ay.max()-ay.min()+1) and yy.max()==ay.max(),(size,t['id'],role)
        body_checks.append(dict(size=size,id=t['id'],height=height,width=width,shorter_than_all_eight_adults=True,shared_foot_baseline=True))
        checks.append(dict(size=size,id=t['id'],atlas_pixels_match=True,rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest()))
assert len(used)<=16
result=dict(passed=True,atlas_checks=len(checks),shared_visible_colors=len(used),checks=checks,body_checks=body_checks)
(B/'evidence/atlas-validation.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(dict(passed=True,atlas_checks=len(checks),shared_visible_colors=len(used))))
