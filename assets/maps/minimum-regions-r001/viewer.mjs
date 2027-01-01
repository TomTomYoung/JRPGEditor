import { resolveAnimationFrame } from '../../../src/tileset-animation.mjs';
const root=new URL('../../../',import.meta.url);
const supplement=new URL(location.href).searchParams.get('set')==='terrain-state';
const batch=new URL(supplement?'../terrain-state-r001/':'./',import.meta.url);
if(supplement){document.querySelector('h1').textContent='地形・状態の補足配置';document.title='地形・状態の補足配置 — JRPGEditor';document.querySelector('a[href="doc/minimum-region-maps-r001.md"]').href='doc/terrain-state-maps-r001.md';}
const $=id=>document.getElementById(id), canvas=$('map'),ctx=canvas.getContext('2d');
const names={field:'フィールド',town:'町',interior:'室内',castle:'城内',dungeon:'ダンジョン'};
let active=null, sequence=0, timer=null, loopMs=720, stepMs=180;
async function json(url){const r=await fetch(url);if(!r.ok)throw new Error(`${r.status}: ${url}`);return r.json();}
function stop(){clearInterval(timer);timer=null;$('play').textContent='再生';}
function render(time){
 if(!active)return;
 const {scene,manifests,images}=active,n=scene.tile_size;
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
 function draw(cid,id,x,y,animated=true){
  const animation=manifests[cid].animations.find(a=>a.frames[0]===id);
  const frame=animated&&animation?resolveAnimationFrame(animation,time):id;
  const {atlas,r}=images.get(`${cid}/${frame}`);
  ctx.drawImage(atlas,r.x,r.y,r.w,r.h,x*n,y*n,n,n);
 }
 for(const c of scene.base_cells)draw(scene.base_collection,c.tile_id,c.x,c.y);
 for(const c of scene.state_variants?.[$('state').value]||[])draw(scene.base_collection,c.tile_id,c.x,c.y,false);
 for(const p of scene.placements)draw(p.collection,p.tile_id,p.x,p.y,p.animated);
 $('elapsed').textContent=`${time} ms`;canvas.dataset.time=String(time);canvas.dataset.state=$('state').value||'default';
}
async function select(entry){
 const ticket=++sequence;stop();active=null;document.body.dataset.ready='false';$('play').disabled=true;$('status').textContent='読み込み中…';
 try{
  const scene=await json(new URL(entry.scene,batch)),manifests={},images=new Map();
  await Promise.all(Object.entries(scene.collections).map(async([cid,ref])=>{
   const url=new URL(ref.manifest,root),m=await json(url);manifests[cid]=m;
   const ids=new Set([...scene.base_cells.filter(()=>cid===scene.base_collection).map(c=>c.tile_id),...scene.placements.filter(p=>p.collection===cid).map(p=>p.tile_id),...Object.values(scene.state_variants||{}).flat().filter(()=>cid===scene.base_collection).map(c=>c.tile_id)]);
   for(const a of m.animations)if(ids.has(a.frames[0]))for(const id of a.frames)ids.add(id);
   const atlas=new Image();atlas.src=new URL(m.atlas.image,url);await atlas.decode();
   for(const id of ids){
    const tile=m.tiles.find(t=>t.id===id);
    if(!tile)throw new Error(`Missing tile: ${cid}/${id}`);
    const r=tile.rect;
    if(r.w!==scene.tile_size||r.h!==scene.tile_size)throw new Error('Tile size mismatch');
    images.set(`${cid}/${id}`,{atlas,r});
   }
  }));
  if(ticket!==sequence)return;
  active={scene,manifests,images,entry};
  const states=entry.states||['default'];$('state').replaceChildren(...states.map(state=>{const o=document.createElement('option');o.value=state;o.textContent=state==='closed'?'閉':state==='open'?'開':'固定';return o;}));$('stateLabel').hidden=states.length<2;
  loopMs=entry.loop_ms||720;stepMs=supplement?60:180;$('time').step=String(stepMs);$('time').max=String(loopMs-stepMs);
 canvas.width=scene.width*scene.tile_size;canvas.height=scene.height*scene.tile_size;
  $('time').value='0';render(0);$('source').href=new URL(entry.scene,batch);$('native').href=new URL(entry.native_export,batch);
  $('status').textContent=`${names[scene.region]} / ${scene.tile_size}px / ${scene.width} × ${scene.height}セル / candidate`;
  $('play').disabled=false;document.body.dataset.scene=entry.id;document.body.dataset.ready='true';
 }catch(e){if(ticket===sequence){$('status').textContent=`読み込み失敗: ${e.message}`;document.body.dataset.ready='error';}}
}
$('state').addEventListener('change',()=>{stop();render(Number($('time').value));$('native').href=new URL(active.entry.native_exports[$('state').value],batch);});
$('time').addEventListener('input',()=>{stop();render(Number($('time').value));});
$('play').addEventListener('click',()=>{if(timer){stop();return;}$('play').textContent='停止';timer=setInterval(()=>{const t=(Number($('time').value)+stepMs)%loopMs;$('time').value=String(t);render(t);},stepMs);});
try{
 const index=await json(new URL('index.json',batch));
 for(const entry of index.scenes){const option=document.createElement('option');option.value=entry.id;option.textContent=`${names[entry.region]} ${entry.size}px`;$('scene').append(option);}
 $('scene').addEventListener('change',()=>select(index.scenes.find(e=>e.id===$('scene').value)));
 await select(index.scenes[0]);
}catch(e){$('status').textContent=`読み込み失敗: ${e.message}`;document.body.dataset.ready='error';}
