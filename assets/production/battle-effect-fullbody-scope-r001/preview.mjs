import {sampleEffect} from './playback.mjs';
const root=new URL('../../../',import.meta.url),read=async p=>{const r=await fetch(p);if(!r.ok)throw Error(r.status+' '+p);return r.json();},load=async p=>{const im=new Image();im.src=p;await im.decode();return im;};
const [inventory,positions,placements,themes,geometry]=await Promise.all(['source/approved-inventory.json','source/monster-placements.json','placements.json','source/themes.json','source/battle-layout.json'].map(read));
const sprites=new Map(await Promise.all(inventory.approved.map(async m=>[m.id,await load(new URL(m.path,root))]))),backgrounds=new Map(),uis=new Map(),effects=new Map(),manifests=new Map();
for(const width of [320,640]){
 const scale=width/320,size=80*scale,uiSize=16*scale,warpSize=16*scale;
 for(const t of themes)backgrounds.set(`${width}-${t.id}`,await load(new URL(t.paths[width],root)));
 const um=await read(new URL(`assets/ui/ui-basic-generated-r001/generated-${uiSize}/manifest.json`,root));uis.set(width,new Map(await Promise.all(um.tiles.map(async t=>[t.id,await load(new URL(`assets/ui/ui-basic-generated-r001/generated-${uiSize}/${t.source.path}`,root))]))));
 const fm=await read(`fixtures/${size}/manifest.json`);manifests.set(width,fm);
 for(const a of fm.animations){const imgs=await Promise.all(a.frames.map(id=>load(`fixtures/${size}/${fm.tiles.find(t=>t.id===id).source.path}`)));effects.set(`${width}-${a.id}`,{animation:a,images:imgs});}
 for(const [subject,batch] of [['heal','battle-effect-basic-generated-r001'],['buff','battle-effect-status-generated-r001']]){
  const base=new URL(`assets/battle/effects/${batch}/generated-${32*scale}/`,root),m=await read(new URL('manifest.json',base)),a=m.animations.find(a=>a.id===subject);
  effects.set(`${width}-${subject}`,{animation:a,images:await Promise.all(a.frames.map(id=>load(new URL(m.tiles.find(t=>t.id===id).source.path,base))))});
 }
 const wb=new URL(`assets/objects/warp-generated-r001/generated-${warpSize}/`,root),wm=await read(new URL('manifest.json',wb)),wa=wm.animations[0];effects.set(`${width}-map_warp`,{animation:wa,images:await Promise.all(wa.frames.map(id=>load(new URL(wm.tiles.find(t=>t.id===id).source.path,wb))))});
}
export function render(canvas,{width=320,theme='field',monster='moss_blob',effect='warp_fullbody',elapsed=0,mode='once',guides=false,ui=true,showEffect=true}={}){
 const scale=width/320,p=positions.placements.find(p=>p.width===width&&p.id===monster),ep=placements.cases.find(p=>p.width===width&&p.monster===monster&&p.effect===effect),fx=effects.get(`${width}-${effect}`),state=sampleEffect(fx.animation,elapsed,mode);
 canvas.width=width;canvas.height=240*scale;const c=canvas.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;c.drawImage(backgrounds.get(`${width}-${theme}`),0,0);
 const drawEffect=()=>{if(showEffect&&state.visible)c.drawImage(fx.images[state.frame],...ep.origin);};if(effect==='map_warp')drawEffect();const im=sprites.get(monster);c.drawImage(im,...p.draw_origin,im.width*scale,im.height*scale);if(effect!=='map_warp')drawEffect();
 if(ui){const tiles=uis.get(width),size=16*scale;for(const panel of geometry.panels){const [l,t]=panel.rect,[w,h]=panel.cells;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const row=y===0?0:y===h-1?2:1,col=x===0?0:x===w-1?2:1;c.drawImage(tiles.get(row*3+col),l*scale+x*size,t*scale+y*size);}}c.drawImage(tiles.get(9),32*scale,184*scale);}
 if(guides){c.strokeStyle='#fbda96';c.lineWidth=scale;const [l,t,r,b]=ep.cell_rect;c.strokeRect(l+.5*scale,t+.5*scale,r-l-scale,b-t-scale);c.beginPath();c.moveTo(ep.target[0]-3*scale,ep.target[1]);c.lineTo(ep.target[0]+3*scale,ep.target[1]);c.moveTo(ep.target[0],ep.target[1]-3*scale);c.lineTo(ep.target[0],ep.target[1]+3*scale);c.stroke();c.strokeStyle='#c4d8e6';c.beginPath();c.moveTo(16*scale,168*scale);c.lineTo(304*scale,168*scale);c.stroke();}
 return {state,placement:ep,monsterPlacement:p};
}
const $=id=>document.getElementById(id);for(const t of themes){const o=document.createElement('option');o.value=t.id;o.textContent=t.id;$('theme').append(o);}for(const m of inventory.approved){const o=document.createElement('option');o.value=m.id;o.textContent=m.name;$('monster').append(o);}
let elapsed=0,playing=false,started=0,request=0;
function options(){return {width:Number($('size').value),theme:$('theme').value,monster:$('monster').value,effect:$('effect').value,mode:$('mode').value,elapsed,guides:$('guides').checked,ui:$('showUI').checked};}
function redraw(){const result=render($('scene'),options()),zoom=Number($('zoom').value);const fx=effects.get(`${$('size').value}-${$('effect').value}`),strip=$('frames'),cell=fx.images[0].width;strip.width=cell*fx.images.length;strip.height=cell;const fc=strip.getContext('2d');fc.imageSmoothingEnabled=false;fx.images.forEach((im,i)=>fc.drawImage(im,i*cell,0));strip.style.width=cell*fx.images.length+'px';strip.style.height=cell+'px';$('scene').style.width=$('scene').width*zoom+'px';$('scene').style.height=$('scene').height*zoom+'px';$('time').value=Math.floor(elapsed);$('readout').textContent=`t=${Math.floor(elapsed)}ms / frame=${result.state.frame===null?'hidden':result.state.frame} / ${playing?'playing':'paused'} / anchor=(${result.placement.target}) / UI gap=${result.placement.ui_gap}px`;return result;}
function pause(){playing=false;cancelAnimationFrame(request);redraw();}
function tick(now){if(!playing)return;elapsed=now-started;const result=redraw();if(result.state.ended){playing=false;redraw();return;}request=requestAnimationFrame(tick);}
$('play').onclick=()=>{cancelAnimationFrame(request);elapsed=0;started=performance.now();playing=true;redraw();request=requestAnimationFrame(tick);};$('pause').onclick=pause;
for(const id of ['size','theme','monster','effect','mode'])$(id).onchange=()=>{pause();elapsed=0;redraw();};for(const id of ['zoom','guides','showUI'])$(id).onchange=redraw;
$('time').onchange=()=>{const value=Math.max(0,Number($('time').value)||0);pause();elapsed=value;redraw();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.effectScope={render,inventory,positions,placements,themes,geometry,effects,manifests,redraw,getState:()=>({elapsed,playing,...options()})};redraw();document.body.dataset.ready='true';
