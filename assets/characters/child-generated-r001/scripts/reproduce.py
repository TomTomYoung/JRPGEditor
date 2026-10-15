#!/usr/bin/env python3
"""Replay archived generation deterministically. Default verifies; --output needs a new directory.
Requires Python, Pillow 12.3.0 and NumPy 2.3.5. No network or generation calls.
"""
from pathlib import Path
import argparse, hashlib, json, tempfile
import numpy as np
from PIL import Image, ImageDraw

B = Path(__file__).resolve().parents[1]
R = B.parents[2]
def read(p): return json.loads(p.read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
C = read(B/'source/conversion.json')
PAL = np.array([tuple(bytes.fromhex(c[1:])) for c in C['palette']], dtype=np.int32)
DIRS = ['down', 'left', 'right', 'up']
ROSTER = ['hero', 'villager', 'soldier', 'merchant', 'priest', 'villager-female', 'elder', 'mage']

def quant(im, size=None):
    if size: im = im.resize(size, Image.Resampling.BOX)
    a = np.array(im.convert('RGBA'))
    idx = ((a[:, :, None, :3].astype(np.int32)-PAL[None, None, :, :])**2).sum(3).argmin(2)
    z = np.zeros_like(a); z[:, :, :3] = PAL[idx]
    z[:, :, 3] = np.where(a[:, :, 3] >= C['alpha_resized_threshold'], 255, 0)
    z[z[:, :, 3] == 0] = 0
    return Image.fromarray(z)

def build(out):
    images, data, gifs, masters, changes = {}, {}, {}, [], []
    deps = read(B/'source/dependencies.json')
    for p, h in deps['repository'].items():
        original = deps.get('repository_snapshots', {}).get(p)
        assert sha(B/original if original else R/p) == h, p
    for p, h in deps['archived'].items(): assert sha(B/p) == h, p
    for v in C['sources'].values(): assert sha(B/v['path']) == v['sha256']
    sheet = Image.open(B/'source/generated/child-sheet.png').convert('RGBA')
    assert C['common_scale'] == min(22/max(f['crop'][3]-f['crop'][1] for f in C['frames']),
                                    18/max(f['crop'][2]-f['crop'][0] for f in C['frames']))
    stats = dict(passed=True, dependency_files=len(deps['repository'])+len(deps['archived']),
                 generation_calls=C['generation_calls_completed'], common_scale=C['common_scale'], frames=[], temporal=[], crops=[])
    for f in C['frames']:
        cell = np.array(sheet.crop(f['cell'])); mask = cell[:, :, 3] >= C['alpha_source_threshold']
        yy, xx = np.where(mask)
        measured = [int(xx.min())+f['cell'][0], int(yy.min())+f['cell'][1],
                    int(xx.max())+1+f['cell'][0], int(yy.max())+1+f['cell'][1]]
        assert measured == f['crop'], f['name']
        a = np.array(sheet.crop(f['crop'])); a[:, :, 3] = np.where(a[:, :, 3] >= C['alpha_source_threshold'], 255, 0); a[a[:, :, 3] == 0] = 0
        assert int((a[:, :, 3] > 0).sum()) == int(mask.sum())
        images[f"source/masks/{f['name']}.png"] = Image.fromarray(a[:, :, 3])
        dims = tuple(int(n*C['common_scale']) for n in (a.shape[1], a.shape[0]))
        small = quant(Image.fromarray(a), dims)
        canvas = Image.new('RGBA', (32, 32)); offset = [(32-dims[0])//2, 30-dims[1]]
        canvas.paste(small, offset)
        if f.get('mirror_x'):
            before = np.array(canvas)
            canvas.paste(small.transpose(Image.Transpose.FLIP_LEFT_RIGHT), offset)
            after = np.array(canvas); yy, xx = np.where(np.any(before != after, axis=2))
            changes.append(dict(id=f['id'], reason='correct generated left-facing phase by horizontal reflection',
                pixels=[dict(xy=[int(x),int(y)], before=before[y,x].tolist(), after=after[y,x].tolist()) for y,x in zip(yy,xx)]))
        masters.append(canvas)
        images[f"evidence/before-alignment/{f['name']}.png"] = canvas.copy()
        stats['crops'].append(dict(id=f['id'], crop=measured, source_opaque_pixels=int(mask.sum()),
                                   retained_opaque_pixels=int(mask.sum()), resized=list(dims), offset=offset))
    # Preserve the generated head and central upper torso of phase 0 in phase 1.
    # Arms, knee-length hem and legs remain independently generated in both phases.
    for i in range(0, 8, 2):
        before = np.array(masters[i+1]); after = before.copy(); ref = np.array(masters[i])
        after[:18] = ref[:18]; after[18:24, 14:18] = ref[18:24, 14:18]
        yy, xx = np.where(np.any(before != after, axis=2))
        changes.append(dict(id=i+1, reason='phase head and central torso alignment',
                            pixels=[dict(xy=[int(x), int(y)], before=before[y,x].tolist(), after=after[y,x].tolist()) for y,x in zip(yy,xx)]))
        masters[i+1] = Image.fromarray(after)
    # Optional explicit artist pixel corrections, recorded in source, apply before 16px derivation.
    for step in C.get('pixel_edits', []):
        a = np.array(masters[step['id']]); changed = []
        for edit in step['pixels']:
            x, y = edit['xy']; assert a[y,x].tolist() == edit['before']
            a[y,x] = edit['after']; changed.append(edit)
        masters[step['id']] = Image.fromarray(a); changes.append(dict(id=step['id'], reason=step['reason'], pixels=changed))
    mapping = []
    for size in [32,16]:
        frames = [im.copy() if size == 32 else quant(im,(16,16)) for im in masters]
        other = {name:[Image.open(R/f'assets/characters/{name}-generated-r001/generated-{size}/source/{name.replace("-", "_")}_{d}_{f}.png').convert('RGBA') for d in DIRS for f in range(2)] for name in ROSTER}
        folder = f'generated-{size}'; cid = f'{B.name}-{size}'; atlas = Image.new('RGBA',(size*4,size*2)); tiles=[]
        for f, im in zip(C['frames'], frames):
            ident=f['id']; a=np.array(im); yy,xx=np.where(a[:,:,3]>0); allowed=[6,8,26,30] if size==32 else [3,4,13,15]
            assert set(np.unique(a[:,:,3])) == {0,255}; assert np.all(a[a[:,:,3]==0]==0)
            assert set(map(tuple,a[a[:,:,3]>0,:3])).issubset(set(map(tuple,PAL)))
            assert xx.min()>=allowed[0] and yy.min()>=allowed[1] and xx.max()<allowed[2] and yy.max()==allowed[3]-1
            images[f"{folder}/source/{f['name']}.png"]=im; atlas.paste(im,(ident//2*size,ident%2*size))
            stats['frames'].append(dict(id=ident,size=size,bbox=[int(xx.min()),int(yy.min()),int(xx.max())+1,int(yy.max())+1],opaque_pixels=int((a[:,:,3]>0).sum()),colors=len(set(map(tuple,a[a[:,:,3]>0,:3])))))
            for name in ROSTER: assert im.tobytes()!=other[name][ident].tobytes()
            source=dict(kind='generated',path=f"source/{f['name']}.png",derived=size==16,frame=f['phase'],
                        original_repository_path=f'assets/characters/{B.name}/source/generated/child-sheet.png',
                        conversion_repository_path=f'assets/characters/{B.name}/source/conversion.json',prompts_repository_path=f'assets/characters/{B.name}/source/prompts.md')
            tiles.append(dict(id=ident,name=f['name'],note=f"子供 / {f['direction']} / f{f['phase']} / candidate",tags=['candidate','generated','child','walk',f['direction']],group=f['direction'],source=source,rect=dict(x=ident//2*size,y=ident%2*size,w=size,h=size)))
            mapping.append(dict(id=ident,size=size,name=f['name'],crop=f['crop'],rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest()))
        for i,d in enumerate(DIRS):
            a,z=map(np.array,frames[i*2:i*2+2]);delta=np.any(a!=z,axis=2); legs=delta[int(size*.6):]
            assert legs.sum()>2,(size,d); assert np.array_equal(a[:(18 if size==32 else 9)],z[:(18 if size==32 else 9)])
            core=(slice(18,24),slice(14,18)) if size==32 else (slice(9,12),slice(7,9))
            assert np.array_equal(a[core],z[core]),(size,d,'torso')
            if d in ['down','up']:
                for phase,arr in enumerate([a,z]):
                    mask=arr[:,:,3]>0
                    left=int(np.where(mask[:,:size//2])[0].max());right=int(np.where(mask[:,size//2:])[0].max())
                    assert (left>right if phase==0 else right>left),(size,d,phase,left,right)
            stats['temporal'].append(dict(size=size,direction=d,changed_pixels=int(delta.sum()),lower_body_changed_pixels=int(legs.sum()),head_changed_pixels=0))
        images[f'{folder}/atlas.png']=atlas;images[f'evidence/atlas-{size}-preview.png']=atlas.resize((768,384),Image.Resampling.NEAREST)
        anim=[dict(id='child-'+d,frames=[i*2,i*2+1],durations_ms=[180,180],loop=True) for i,d in enumerate(DIRS)]
        data[f'{folder}/manifest.json']=dict(format='dq1editor-tileset',version=1,tileset_id=cid,name=f'子供4方向歩行 / {size}px / candidate',tile_size=dict(width=size,height=size),atlas=dict(image='atlas.png',width=size*4,height=size*2,margin=0,spacing=0,packing='row-major'),tiles=tiles,animations=anim,autotiles=[],groups=[dict(id=d,name=d) for d in DIRS],provenance=dict(method='generated-sheet-to-pixels',status='candidate',user_approved=False))
        data[f'{folder}/production.json']=dict(format='dq1editor-content-batch',version=1,batch=B.name,collection_id=cid,status='candidate',user_approved=False,role='child',archetype='child',tile_size=size,derived=size==16,tiles=8,representatives=4,generation_calls_completed=C['generation_calls_completed'],animations=4,autotiles=0,limitations=['表示用歩行候補。AI・会話・サービス・衝突・遮蔽・ゲーム適用は別工程。','4方向各2コマ・180ms固定。正式採用前。'])
        data[f'{folder}/sample-map.json']=dict(format='dq1editor-tileset-preview',version=1,width=4,height=2,cells=[dict(x=x,y=y,tile_id=x*2+y) for y in range(2) for x in range(4)])
        walk,roster=[],[]
        for phase in range(2):
            sm=Image.new('RGBA',(size*4,size*2))
            for y in range(2):
                for x in range(4): sm.paste(frames[x*2+(phase if y==0 else 1)],(x*size,y*size))
            images[f'evidence/sample-map-{size}-f{phase}.png']=sm
            strip=Image.new('RGB',(size*4,size),(205,205,205)); compare=Image.new('RGB',(size*4,size*9),(205,205,205))
            for x in range(4):
                im=frames[x*2+phase];strip.paste(im,(x*size,0),im)
                for y,name in enumerate(ROSTER):
                    im=other[name][x*2+phase];compare.paste(im,(x*size,y*size),im)
                im=frames[x*2+phase];compare.paste(im,(x*size,8*size),im)
            walk.append(strip.resize((size*24,size*6),Image.Resampling.NEAREST))
            images[f'evidence/roster-{size}-f{phase}-native.png']=compare
            big=compare.resize((512,1152),Image.Resampling.NEAREST);images[f'evidence/roster-{size}-f{phase}.png']=big;roster.append(big)
        gifs[f'evidence/walk-{size}.gif']=walk;gifs[f'evidence/roster-{size}.gif']=roster
        for context in C['contexts']:
            q=R/f"assets/tilesets/{context['batch']}/generated-{size}";m=read(q/'manifest.json')
            ids=[context['floor'],context.get('wall'),context.get('door')]+context.get('stairs',[])
            tile={t['id']:Image.open(q/t['source']['path']).convert('RGBA') for t in m['tiles'] if t['id'] in ids}
            bg=Image.new('RGBA',(size*38,size*6))
            for y in range(6):
                for x in range(38): bg.paste(tile[context['floor']],(x*size,y*size))
            if 'wall' in context:
                for x in range(38): bg.paste(tile[context['wall']],(x*size,size))
                bg.paste(tile[context['door']],(4*size,size))
            if 'stairs' in context:
                for j,t in enumerate(context['stairs']): bg.paste(tile[t],((34+j%2)*size,(2+j//2)*size))
            images[f"evidence/context-{context['key']}-{size}-background.png"]=bg;scene=[]
            for phase in range(2):
                sc=bg.copy()
                for d in range(4):
                    for x,name in enumerate(ROSTER): sc.alpha_composite(other[name][d*2+phase],((1+d*9+x)*size,4*size))
                    sc.alpha_composite(frames[d*2+phase],((9+d*9)*size,4*size))
                if 'door' in context: sc.alpha_composite(frames[6+phase],(4*size,size))
                if 'stairs' in context: sc.alpha_composite(frames[6+phase],(34*size,2*size))
                images[f"evidence/context-{context['key']}-{size}-f{phase}.png"]=sc
                scene.append(sc.convert('RGB').resize((size*38*2,size*6*2),Image.Resampling.NEAREST))
            gifs[f"evidence/context-{context['key']}-{size}.gif"]=scene
    data['id-mapping.json']=dict(version=1,frames=mapping)
    data['palette.json']=dict(opaque_colors=C['palette'],transparency='binary alpha, transparent RGB zero',dither=False)
    data['evidence/pixel-corrections.json']=dict(steps=changes,changed_pixels=sum(len(s['pixels']) for s in changes))
    data['evidence/pixel-validation.json']=stats
    data['placement-rules.json']=dict(version=1,anchor32=[16,30],anchor16=[8,15],visible_bounds32=[6,8,26,30],visible_bounds16=[3,4,13,15],head_lock_rows32=[0,18],central_torso_lock32=[14,18,18,24],directions=DIRS,duration_ms=180,cycle_ms=360,gameplay_applied=False,contexts=C['contexts'])
    for p,im in images.items(): q=out/p;q.parent.mkdir(parents=True,exist_ok=True);im.save(q)
    for p,ims in gifs.items(): q=out/p;q.parent.mkdir(parents=True,exist_ok=True);ims[0].save(q,save_all=True,append_images=ims[1:],duration=180,loop=0,disposal=2)
    for p,v in data.items(): q=out/p;q.parent.mkdir(parents=True,exist_ok=True);q.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
    return list(images)+list(gifs)+list(data),stats

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path);args=ap.parse_args()
    if args.output:
        out=args.output.resolve();assert not out.exists() and B not in out.parents;out.mkdir(parents=True);files,stats=build(out)
    else:
        with tempfile.TemporaryDirectory(prefix='child-replay-') as temp:
            out=Path(temp);files,stats=build(out)
            for name in files: assert (out/name).read_bytes()==(B/name).read_bytes(),name
    print(json.dumps(dict(passed=True,files=len(files),byte_identical=not bool(args.output),dependencies=stats['dependency_files'],temporal=stats['temporal'])))
