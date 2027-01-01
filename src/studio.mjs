import { partyDemo } from './studio-party-demo.mjs';
import { individual,growthBook,needsRecovery,skillKinds,validateGrowth,unitName,teamUnits,unitStats } from './studio-growth.mjs';
import { groupLoss } from './studio-turns.mjs';
import { editGrowth } from './studio-growth-editor.mjs';
import { unitPanel } from './studio-unit-panel.mjs';
import { setupWorkspace,applyWorkspaceMap } from './studio-workspace.mjs';
import { setupWorkbench,studioIcon,setDock } from './studio-interface.mjs';
import { goodsKinds,goodsEffects,goodsIcon,goodsCount,goodsById,goodsName,goodsSummary,goodsRef,blockedGoods,newGoods,stockedGoods,canReceive } from './studio-goods.mjs';
import { eventAt,eventPosition,eventOrigin,takeScenes,placeId } from './studio-stage.mjs';
import { playSequence } from './studio-director.mjs';
import { editRecords } from './studio-records.mjs';
import { memberArt,partyMembers,activeParty,swapParty } from './studio-party.mjs';
import { harbor,harborSky } from './studio-harbor.mjs';
import { storyGoal,storyEnd,storyGate,moveStoryEvent,storyPoint,storyIssues } from './studio-story.mjs';
import { editScenario } from './studio-scenario-ui.mjs';
import { storyDirection } from './studio-play.mjs';
import { checkTree,answers,choose } from './studio-logic.mjs';
import { studioTileImage,materials,eventNames,facingNames,types,portal,idOf,byId,indexAt,spawn,cost,openCell,maxCells,fileCap,passItem,setGround,newMap,project,note,putEvent,pair,target,checkMap,readProject,writeProject,route,audit,building } from './studio-world.mjs';
import { valley, journeyChallenge } from './studio-demo.mjs';
import { hasPass,maxHP,tileLoss,forecast,begin,act,step,travel } from './studio-play.mjs';
import { species,slots,arts,maxMP,basicId,bestiary,monster,power,blows,spellHit,learn,equip,buy,validateBattle } from './studio-combat.mjs';
import { adventureCatalog, adventureWork, replayAdventure, goalKinds, adventureConfig } from './studio-adventure.mjs';
import { compareRoutes } from './studio-analysis.mjs';
import { painter,hero } from './studio-art.mjs';
import { registerRoster,artKey,motionKey,skyKey,missingArtwork } from './studio-library.mjs';
import { makeGallery,browseArt } from './studio-gallery.mjs';
import { postmark,mailState } from './studio-post.mjs';
import { gameSlots } from './studio-saves.mjs';
import { bundleParts,pack,seedGame,installArt,readStudioFile } from './studio-pack.mjs';

const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
const field=$('map'),ctx=field.getContext('2d'),vp=$('viewport');
const offline=!document.querySelector('script[src]'),embedded=JSON.parse($('seed').textContent);
const gallery=makeGallery($('artData'),()=>{schedule();if(playing?.battle)showEncounter();if($('foePreview'))previewBook?.()});
let sceneBusy=false,shot=null,guidance=-1;
let pose='',poseTimer,previewBook,walking=false,artBrush=null;
// A game export contains no auxiliary tools or their catalogues.
const workData=$('workData').textContent;
$('workData').textContent='';
const template=offline&&!embedded?'<!doctype html>\n'+document.documentElement.outerHTML:null;
// Keep the Studio 7 autosave across /, index.html and old studio.html bookmarks.
const storageKey='dq1editor-studio:1:'+(offline?location.pathname:new URL('studio.html',location.href).pathname);
let world=valley(),map=world.maps[0],selected=spawn(map),tool='select',brush='bridge',tab='route';
let playing=null,resumable=null,linkFrom=null,pickRoute=null,zoom=0,stroke=null,preview=null;
let cachedRoute=[],saved='',serial='',loading=false,requestNo=0,formChanged=false;
const undo=[],redo=[],rewind=[],textures=new Map();
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const coord=c=>'('+c.x+', '+c.y+')';
const opts=(values,value)=>Object.entries(values).map(([k,v])=>'<option value="'+escapeHtml(k)+'" '+(k===value?'selected':'')+'>'+escapeHtml(v)+'</option>').join('');
const btn=(id,label,style='')=>'<button type="button" class="full '+style+'" id="'+id+'">'+escapeHtml(label)+'</button>';
const input=(id,label,v,type='text',extra='')=>'<label>'+escapeHtml(label)+'<input id="'+id+'" type="'+type+'" value="'+escapeHtml(v)+'" '+extra+'></label>';
const num=(id,label,v,max=999999,min=0)=>input(id,label,v,'number','min="'+min+'" max="'+max+'" step="1" required');
const select=(id,label,items,v)=>'<label>'+label+'<select id="'+id+'">'+opts(items,v)+'</select></label>';
const check=(id,label,v)=>'<label class="check"><input id="'+id+'" type="checkbox" '+(v?'checked':'')+'>'+label+'</label>';
const row=(a,b)=>'<div class="pair">'+a+b+'</div>';
function message(s,error=false){
  const notice=$('notice');
  notice.className=error?'error':'';
  const spoken=playing&&!error&&typeof s==='string'&&s.match(/^([^「」。\n]{1,18})(「[\s\S]*)$/);
  if(spoken){
    const speaker=document.createElement('strong');
    speaker.className='speaker';speaker.textContent=spoken[1];
    notice.replaceChildren(speaker,spoken[2]);
  }else notice.textContent=s;
}
const warn=e=>message(e.message||String(e),true);
const value=id=>$(id).value.trim();
function number(id){
  const el=$(id);
  if(!el.reportValidity()||!Number.isSafeInteger(el.valueAsNumber))throw Error('整数を入力してください。');
  return el.valueAsNumber;
}
function on(id,fn){
  $(id).onclick=()=>{try{fn()}catch(e){warn(e)}};
}
function noDraft(){
  if(!formChanged)return true;
  message('右側の入力を「反映」または「取消」してから操作してください。',true);
  $('apply')?.scrollIntoView({block:'nearest'});return false;
}
function persist(){
  if(embedded)return;
  try{localStorage.setItem(storageKey,serial);$('saved').textContent=serial===saved?'ファイル書出済み':'端末に自動保存'}
  catch{$('saved').textContent='自動保存不可・ファイル保存推奨'}
}
function checkpoint(){return {serial,id:idOf(map),selected}}
function keep(stack,s){
  stack.push(s);let size=0;
  for(let i=stack.length-1;i>=0;i--){
    size+=stack[i].serial.length;
    if(i<stack.length-1&&(size>16000000||stack.length-i>60)){stack.splice(0,i+1);break}
  }
}
function restore(s){
  world=JSON.parse(s.serial);serial=s.serial;map=byId(world,s.id)||world.maps[0];
  selected=map.cells[s.selected]?s.selected:spawn(map);linkFrom=pickRoute=null;formChanged=false;resumable=null;
}
function commit(old,feedback){
  try{
    const next=writeProject(world);
    if(old.serial!==next){
      keep(undo,old);redo.length=0;serial=next;persist();
      // A paused player can survive edits to the world, but never a blocked location.
      if(resumable){
        rewind.length=0;
        const place=byId(world,resumable.map);
        if(!place||!openCell(place.cells[resumable.i],hasPass(resumable)))resumable=null;
      }
    }
    formChanged=false;refresh();if(feedback)message(feedback);
  }catch(e){restore(old);refresh();warn(e)}
}
function change(fn,feedback){
  const old=checkpoint();
  try{fn();commit(old,feedback)}catch(e){restore(old);refresh();warn(e)}
}
function historyMove(src,dest){
  if(playing||stroke||!src.length||!noDraft())return;
  keep(dest,checkpoint());restore(src.pop());persist();refresh();message('編集履歴を移動しました。');
}
on('undo',()=>historyMove(undo,redo));on('redo',()=>historyMove(redo,undo));
function switchMap(m,i=spawn(m),nextTab=tab){
  if(!noDraft()||playing)return;
  if(m!==map){if(tool==='moveEvent')tool='select';zoom=0;pickRoute=null;if(tool==='route')tool='select'}
  map=m;selected=i;tab=nextTab;
  if(tab==='cell'){setDock('inspector');$('right').scrollTop=0}
  refresh();centerOn(i);
}
function setTool(t){
  if(!noDraft()||playing)return;
  artBrush=null;tool=t;if(t!=='link')linkFrom=null;if(t!=='route')pickRoute=null;
  const tips={moveEvent:'移動先の空きマスを選んでください。会話・素材・物語の参照も移動します。Esc で中止。',zone:'囲んだ範囲に出現表と遭遇率を設定します。地形や仕掛けは変わりません。',build:'ドラッグで３×３以上の範囲を囲みます。壁と床だけの部屋か、室内地図つきの家を選べます。',select:'マスを選ぶと、通行・仕掛けの設定が開きます。右クリックで選択に戻ります。',paint:'ドラッグで塗ります。既存の仕掛けは残します。',fill:'同じ地形のつながった範囲を塗ります。',rect:'左上から右下へドラッグして一括で塗ります。',start:'開始位置にしたいマスを選んでください。',link:'入口を選び、地図を切り替えて出口を選びます。既存の仕掛けは保護します。',route:'検査する道の出発点と目的地を順に選んでください。',pick:'地図から地形を選びます。'};
  if(['paint','rect','fill'].includes(t))setDock('brush');
  if(t==='link')setDock('project');
  message(tips[t]);toolbar();draw();
}
function toolbar(){
  for(const b of all('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===tool);
  for(const b of all('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab);
  for(const b of all('[data-brush]'))b.setAttribute('aria-pressed',b.dataset.brush===brush);
  $('link').setAttribute('aria-pressed',tool==='link');$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  $('play').textContent=embedded?'最初から':playing?'■ 編集に戻る':'▶ 試し歩き';
  $('title').textContent=world.title;$('mapTitle').textContent=map.metadata.name;
  $('size').textContent=map.size.width+' × '+map.size.height;
  $('xy').textContent=coord(map.cells[selected]);
  $('gallery').innerHTML=studioIcon('image')+(artBrush&&tool==='paint'?'使用中':'素材を使う');
}
function mapsList(){
  $('mapCount').textContent=world.maps.length;
  $('maps').replaceChildren();
  for(const m of world.maps){
    const b=document.createElement('button');b.setAttribute('aria-pressed',m===map);
    b.innerHTML='<span>'+(idOf(m)===world.entry?'⚑ ':'')+escapeHtml(m.metadata.name)+'</span><small>'+types[m.metadata.type]+'</small>';
    const preview=document.createElement('canvas');
    preview.width=48;preview.height=34;
    const g=preview.getContext('2d'),{width:w,height:h}=m.size;
    const colors={grass:'#81ac62',forest:'#285f50',mountain:'#8c756c',water:'#4798d5',desert:'#ebc272',swamp:'#79529b',wall:'#5b5361',floor:'#d5b58b',bridge:'#a7663d'};
    const markers={npc:'#fffadc',boss:'#961744',chest:'#ef7123',warp:'#106695',door:'#543526',healer:'#247254'};
    for(let y=0;y<34;y++)for(let x=0;x<48;x++){
      const cell=m.cells[Math.floor(y*h/34)*w+Math.floor(x*w/48)];
      g.fillStyle=markers[cell.event?.type]||colors[cell.terrain]||'#ce8c42';
      g.fillRect(x,y,1,1);
    }
    b.prepend(preview);
    b.onclick=()=>switchMap(m,spawn(m),tool==='link'?'list':'route');$('maps').append(b);
  }
}
function palette(){
  $('palette').replaceChildren();
  for(const [k,[name,,,code]] of Object.entries(materials)){
    const b=document.createElement('button'),a=document.createElement('canvas');b.dataset.brush=k;
    a.width=a.height=24;
    painter(a.getContext('2d'),map).ground(0,code,true);
    b.append(a,name);b.onclick=()=>{
      if(!noDraft())return;
      brush=k;setTool(['fill','rect'].includes(tool)?tool:'paint');
      if(innerWidth<861&&vp.getBoundingClientRect().top<0)$('center').scrollIntoView({block:'start'});
    };$('palette').append(b);
  }
}
function centerOn(i){
  const c=map.cells[i];if(!c)return;
  vp.scrollLeft=(c.x+.5)*scale+14-vp.clientWidth/2;vp.scrollTop=(c.y+.5)*scale+14-vp.clientHeight/2;
}
let scale=24,baseX=0,baseY=0,renderId=0;
function layout(){
  if(vp.hidden||!$('workspace').hidden)return;
  const {width:w,height:h}=map.size;
  scale=zoom||Math.max(3,Math.min(88,Math.floor(Math.min((vp.clientWidth-30)/w,(vp.clientHeight-30)/h))));
  $('fit').textContent=zoom?Math.round(100*scale/24)+'%':'全体';
  const box=$('space');box.style.width=w*scale+28+'px';box.style.height=h*scale+28+'px';
  draw();
}
function getPicture(png){
  if(!png)return null;
  if(!textures.has(png)){
    if(textures.size>1024)textures.clear();
    const im=new Image();im.onload=schedule;im.src=png;textures.set(png,im);
  }
  return textures.get(png);
}
function imageAt(i){
  const terrain=map.cells[i].terrain;
  return world.images.find(a=>!a.all&&a.i===i&&a.map===idOf(map))?.png||
    world.images.find(a=>a.all&&a.terrain===terrain)?.png||map.visual.cells[i]?.baked?.data;
}
function schedule(){
  if(!renderId)renderId=requestAnimationFrame(()=>{renderId=0;draw()});
}
let animatingMap,animationEpoch=0;
function drawGround(g,m,i,pen,frame){
  const id=m.studioTiles?.cells[i];
  let detail;
  if(id!=null&&id===m.cells[i].tile_id){
    if(frame&&!frame.images.has(id))frame.images.set(id,getPicture(studioTileImage(m,i,frame.elapsed)));
    detail=frame?frame.images.get(id):getPicture(studioTileImage(m,i));
  }
  if(detail?.naturalWidth)g.drawImage(detail,0,0,24,24);
  else if(isPost()&&idOf(m)==='platform'&&m.cells[i].y===12&&m.cells[i].terrain==='wall'&&!m.studioArt?.ground?.[i]&&!m.studioArt?.terrain?.wall)stationTrack(g,24);
  else gallery.base(g,m,i,()=>pen.ground(i),performance.now());
}
function studioBackdrop(m){
  const canvas=document.createElement('canvas'),{width,height}=m.size;
  const step=Math.min(24,Math.floor(4096/Math.max(width,height)));
  if(!step)return null;
  canvas.width=width*step;canvas.height=height*step;
  const g=canvas.getContext('2d'),pen=painter(g,m);
  g.imageSmoothingEnabled=false;
  m.cells.forEach((c,i)=>{
    g.save();g.translate(c.x*step,c.y*step);g.scale(step/24,step/24);
    drawGround(g,m,i,pen);g.restore();
  });
  return canvas;
}
function draw(){
  if(vp.hidden||!$('workspace').hidden)return;
  const now=performance.now();
  if(map!==animatingMap){animatingMap=map;animationEpoch=now}
  const elapsed=now-animationEpoch;
  const tileFrame=map.studioTiles?{elapsed,images:new Map()}:null;
  if(tileFrame&&!$('dialog').open&&!playing?.battle){
    if(Object.values(map.studioTiles.animations).some(a=>a.loop||elapsed<a.durations_ms.reduce((s,n)=>s+n,0)))schedule();
  }
  const w=map.size.width,h=map.size.height;
  // The canvas covers only the viewport. A large, empty spacer owns the scroll range.
  const fullW=w*scale,fullH=h*scale;
  baseX=Math.max(0,Math.floor((vp.scrollLeft-14)/scale));baseY=Math.max(0,Math.floor((vp.scrollTop-14)/scale));
  const nx=Math.min(w-baseX,Math.ceil(vp.clientWidth/scale)+1),ny=Math.min(h-baseY,Math.ceil(vp.clientHeight/scale)+1);
  const canvasW=nx*scale,canvasH=ny*scale;
  const ratio=Math.min(2,window.devicePixelRatio||1,4096/canvasW,4096/canvasH,Math.sqrt(6000000/(canvasW*canvasH)));
  field.width=Math.max(1,Math.floor(canvasW*ratio));field.height=Math.max(1,Math.floor(canvasH*ratio));
  Object.assign(field.style,{width:canvasW+'px',height:canvasH+'px',position:'absolute',
    left:Math.max(14,Math.floor((vp.clientWidth-fullW)/2))+baseX*scale+'px',top:Math.max(14,Math.floor((vp.clientHeight-fullH)/2))+baseY*scale+'px'});
  ctx.scale(field.width/canvasW,field.height/canvasH);ctx.imageSmoothingEnabled=false;
  const pen=painter(ctx,map),visible=[],lossCache=new Map();
  const loc=i=>[(i%w-baseX)*scale,(Math.floor(i/w)-baseY)*scale];
  function tile(i,fn){
    ctx.save();ctx.translate(...loc(i));ctx.scale(scale/24,scale/24);fn();ctx.restore();
  }
  for(let y=baseY;y<baseY+ny;y++)for(let x=baseX;x<baseX+nx;x++){
    const i=y*w+x,c=map.cells[i];visible.push(i);
    tile(i,()=>{
      drawGround(ctx,map,i,pen,tileFrame);
      const img=getPicture(imageAt(i));
      if(img?.naturalWidth)ctx.drawImage(img,0,0,24,24);
      gallery.ornament(ctx,map,i,performance.now());
      if(!playing&&$('wall').checked&&!c.passable){ctx.fillStyle='#a72c4c99';ctx.fillRect(0,0,24,24)}
      if(!playing&&$('risk').checked){
        const loss=tileLoss(world,map,i,world.level,world.combat,lossCache);
        ctx.fillStyle='rgba(180,16,49,'+Math.min(.82,loss/4)+')';ctx.fillRect(0,0,24,24);
      }
    });
    if(!playing&&$('grid').checked){ctx.strokeStyle='#16283f55';ctx.lineWidth=1;ctx.strokeRect(...loc(i),scale,scale)}
  }
  if(!playing&&$('path').checked&&cachedRoute.length){
    ctx.save();ctx.beginPath();ctx.lineJoin='round';
    cachedRoute.forEach((i,j)=>{const [x,y]=loc(i);ctx[j?'lineTo':'moveTo'](x+scale/2,y+scale/2)});
    ctx.lineWidth=Math.max(3,scale*.21);ctx.strokeStyle=routeBad?'#883421':'#125953';ctx.stroke();
    ctx.lineWidth=Math.max(1.5,scale*.1);ctx.strokeStyle=routeBad?'#ffb776':'#fff4b3';ctx.setLineDash([scale/5,scale/6]);ctx.stroke();ctx.restore();
  }
  const view=shot?{...playing,...shot.view}:playing;
  const cue=shot?.current;
  function drawActor(i,key,fn){
    const moving=cue?.kind==='move'&&cue.key===key;
    const fraction=moving&&!matchMedia('(prefers-reduced-motion: reduce)').matches?shot.progress:0;
    tile(i,()=>{
      if(moving){
        const a=map.cells[cue.from],b=map.cells[cue.i];
        ctx.translate((b.x-a.x)*24*fraction,(b.y-a.y)*24*fraction);
      }
      fn(moving?Number(shot.progress>.3&&shot.progress<.82):0,moving);
    });
    if(cue?.kind==='emote'&&cue.key===key){
      const [x,y]=loc(i),r=Math.max(12,Math.min(22,scale*.42));
      ctx.save();ctx.translate(x+scale/2,Math.max(r+1,y-r));ctx.fillStyle='#fff4cd';
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#241b2f';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='#862c36';ctx.font='bold '+Math.round(1.45*r)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(cue.icon,0,0);ctx.restore();
    }
  }
  for(const i of visible){
    const source=eventOrigin(view,i),e=map.cells[source]?.event;
    if(!e)continue;
    const a=view?.actors?.find(a=>a.map===view.map&&a.source===source);
    drawActor(i,placeId(idOf(map),source),frame=>{
      if(view?.i===i&&e.type==='npc'&&world.scenario)ctx.translate(-5,0);
      if(!gallery.actor(ctx,world,map,source,view,performance.now(),a?.dir,frame))pen.event(source,view,$('citizen'));
    });
  }
  if(view){
    const team=activeParty(world,view);
    for(let n=team.length-1;n>=0;n--){
      const key='ally/'+team[n].id,t=view.trail?.[n]||(cue?.key===key?{i:view.i,dir:'S'}:null);
      if(!t||cue?.key!==key&&(t.i===view.i||view.trail.slice(0,n).some(a=>a.i===t.i)))continue;
      drawActor(t.i,key,(frame,moving)=>gallery.draw(ctx,memberArt(team[n].look,t.dir,moving?frame:pose==='walk'?view.steps%2:0),-3,-6,30,30));
    }
    drawActor(view.i,'hero',(frame,moving)=>{
      if(eventAt(map,view,view.i)?.type==='npc'&&world.scenario)ctx.translate(9,5);
      const actor=moving?{...view,steps:frame}:view;
      if(!gallery.heroSprite(ctx,world,map,actor,moving?'walk':pose))hero(ctx,actor,$('actor'));
    });
  }
  function frame(i,color,fill=false){
    if(i==null||i<0)return;
    const [x,y]=loc(i);ctx.strokeStyle='#162636';ctx.lineWidth=4;ctx.strokeRect(x+2,y+2,scale-4,scale-4);
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(x+2,y+2,scale-4,scale-4);
    if(fill){ctx.fillStyle=color+'55';ctx.fillRect(x,y,scale,scale)}
  }
  if(!playing){
    if(world.scenario){
      const spots=new Set(world.scenario.rules.filter(r=>['use','touch','choice','win'].includes(r.trigger)).map(r=>r.at));
      for(const i of visible)if(spots.has(storyPoint(map,i))){
        const [x,y]=loc(i),size=Math.min(9,scale*.36);
        ctx.fillStyle='#0b282b';ctx.fillRect(x+2,y+2,size+2,size+2);
        ctx.fillStyle='#60ffcf';ctx.fillRect(x+3,y+3,size,size);
      }
    }
    frame(spawn(map),'#80ceff');frame(selected,'#ffe697');
    if(preview)for(const i of preview)frame(i,'#98ffdc',true);
    if(linkFrom?.m===map)frame(linkFrom.i,'#98ffdc',true);
    if(pickRoute!=null)frame(pickRoute,'#98ffdc',true);
  }else if(!sceneBusy){
    if(scale<14)frame(playing.i,'#fff1a3');
    else {
      const [x,y]=loc(playing.i),share=eventAt(map,playing,playing.i)?.type==='npc'&&world.scenario;
      const r=Math.min(9,Math.max(5,scale*.23)),flip=y<scale*.45+r;
      const mid=x+(share ? .87 : .5)*scale,top=flip?y+scale+2:y-scale*.4;
      ctx.beginPath();ctx.moveTo(mid,top);ctx.lineTo(mid-r,top+(flip?r:-r));
      ctx.lineTo(mid+r,top+(flip?r:-r));ctx.closePath();
      ctx.strokeStyle='#322437';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#ffdc61';ctx.fill();
    }
  }
  if(!sceneBusy&&scale>=13&&(playing?$('placeLabels').getAttribute('aria-pressed')==='true':$('labels').checked)){
    const used=[];ctx.font='650 '+(scale<22?12:scale<36?13:14)+'px system-ui,sans-serif';ctx.textBaseline='middle';
    // Reserve the characters' silhouettes, then place each label above or below.
    const protectedAreas=[];
    const reserve=(i,extra=0)=>{
      const [x,y]=loc(i);
      protectedAreas.push({x:x-scale*extra,y:y-scale*(.3+extra),w:scale*(1+2*extra),h:scale*(1.3+2*extra)});
    };
    if(playing){
      reserve(playing.i,.45);
      for(const t of playing.trail.slice(0,Math.min(3,playing.party.length)))reserve(t.i);
    }
    const labels=visible.filter(i=>eventAt(map,playing,i)).slice(0,100);
    for(const i of labels)if(eventAt(map,playing,i)?.type==='npc')reserve(i);
    if(playing&&labels.includes(guidance))labels.unshift(...labels.splice(labels.indexOf(guidance),1));
    for(const i of labels){
      const e=eventAt(map,playing,i);
      if(playing&&(i===playing.i||(e.type==='boss'&&playing.won.includes(JSON.stringify([playing.map,i])))))continue;
      const text=eventTitle(e).slice(0,11),len=ctx.measureText(text).width+12;
      const [left,top]=loc(i),x=Math.max(0,Math.min(canvasW-len,left+scale/2-len/2));
      const y=[top-23-(e.type==='npc'?Math.ceil(scale*.3):0),top+scale+3].find(y=>y>=0&&y+20<=canvasH&&
        !protectedAreas.some(a=>x<a.x+a.w&&x+len>a.x&&y<a.y+a.h&&y+20>a.y)&&
        !used.some(a=>Math.abs(a.y-y)<22&&x<a.x+a.len+2&&x+len+2>a.x));
      if(y===undefined)continue;
      const destination=playing&&guidance===i;
      used.push({x,y,len});ctx.fillStyle=destination?'#ffdf96':'#13192bf5';ctx.beginPath();ctx.roundRect(x,y,len,20,4);ctx.fill();
      ctx.fillStyle=destination?'#212036':portal(e)?'#ffe5a6':'#fff';ctx.fillText(text,x+6,y+10);
    }
  }
}
function eventTitle(e){
  if(portal(e))return '↗ '+(byId(world,e.to_map)?.metadata.name||e.to_map);
  return e.npc_id||e.battle_id||e.shop_id||e.caption||eventNames[e.type];
}
function point(e){
  const r=field.getBoundingClientRect();
  return indexAt(map,baseX+Math.floor((e.clientX-r.left)/scale),baseY+Math.floor((e.clientY-r.top)/scale));
}
function rectangle(a,b){
  const list=[];
  for(let y=Math.min(a.y,b.y);y<=Math.max(a.y,b.y);y++)for(let x=Math.min(a.x,b.x);x<=Math.max(a.x,b.x);x++)list.push(indexAt(map,x,y));
  return list;
}
function paint(i){
  const c=map.cells[i];if(!c)return;
  if(map.studioTiles&&(!artBrush||artBrush.layer==='ground'))delete map.studioTiles.cells[i];
  if(artBrush&&tool==='paint'){
    map.studioArt??={};(map.studioArt[artBrush.layer]??={})[i]=artBrush.key;return;
  }
  if($('sync').checked)setGround(c,brush);
  else{c.tile_id=materials[brush][1];c.terrain=brush}
}
function flood(i){
  const terrain=map.cells[i].terrain,set=new Set([i]);
  for(const j of set){
    const c=map.cells[j];paint(j);
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const k=indexAt(map,c.x+x,c.y+y);if(map.cells[k]?.terrain===terrain)set.add(k);
    }
  }
}
function activate(i){
  if(i<0||!noDraft())return;
  const c=map.cells[i];
  if(playing?.dialog)return;
  if(playing){walkTo(i);return}
  if(tool==='moveEvent'){
    change(()=>{moveStoryEvent(world,map,selected,i);selected=i;tool='select';resumable=null},'仕掛けと参照先を移動しました。');return;
  }
  if(tool==='link'){
    if(!c.passable||c.event){message('歩行可能で、仕掛けのないマスを選んでください。',true);return}
    if(!linkFrom){linkFrom={m:map,i};message('出口を選んでください。左の地図一覧で別の地図へ移れます。');draw();return}
    const a=linkFrom;linkFrom=null;tool='select';
    change(()=>pair(world,a.m,a.i,map,i),'双方向の出入口を作りました。');return;
  }
  if(tool==='route'){
    if(pickRoute===null){pickRoute=i;message('次は目的地を選択します。');draw();return}
    const from=pickRoute;pickRoute=null;tool='select';
    change(()=>{world.routes=world.routes.filter(r=>r.map!==idOf(map));world.routes.push({map:idOf(map),i:from,goal:i,gate:false})},'検査区間を設定しました。');return;
  }
  if(tool==='zone'){paintZone([i]);return}
  if(tool==='build'){message('ドラッグで縦横３マス以上を囲んでください。');return}
  if(tool==='pick'){brush=c.terrain;setTool('paint');return}
  if(tool==='start'){
    if(!openCell(c,false)){message('通行可能なマスを選んでください。',true);return}
    change(()=>{selected=i;Object.assign(map.gameplay.start_position,{x:c.x,y:c.y})},'開始位置を変更しました。向きは設定で変更できます。');return;
  }
  if(tool==='select'){if(document.body.classList.contains('focusMap'))$('expandMap').click();selected=i;tab='cell';setDock('inspector');$('right').scrollTop=0;refresh();message(materials[c.terrain][0]+' '+coord(c)+' ・ 仕掛けと通行を編集できます。');return}
  if(tool==='fill')change(()=>flood(i),'同じ地形をまとめて塗りました。');
  else change(()=>paint(i),'地形を変更しました。');
}
field.oncontextmenu=e=>{e.preventDefault();if(!playing&&!stroke){setTool('select');activate(point(e))}};
field.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||stroke||!noDraft())return;
  const i=point(e);if(i<0)return;
  if(playing||!['paint','rect','build','zone'].includes(tool)){activate(i);return}
  field.setPointerCapture(e.pointerId);stroke={old:checkpoint(),from:i,last:i,mode:tool};
  if(tool==='paint')paint(i);else preview=[i];schedule();
};
field.onpointermove=e=>{
  const i=point(e);if(i<0||!e.isPrimary)return;
  const c=map.cells[i];$('xy').textContent=materials[c.terrain][0]+' '+coord(c);
  if(!stroke||stroke.last===i)return;
  if(stroke.mode==='paint'){
    const a=map.cells[stroke.last],dx=c.x-a.x,dy=c.y-a.y,n=Math.max(Math.abs(dx),Math.abs(dy));
    for(let j=1;j<=n;j++)paint(indexAt(map,a.x+Math.round(dx*j/n),a.y+Math.round(dy*j/n)));
  }else preview=rectangle(map.cells[stroke.from],c);
  stroke.last=i;schedule();
};
function finish(cancel=false){
  if(!stroke)return;
  const current=stroke;stroke=null;
  if(!cancel&&current.mode==='zone'){const area=preview;preview=null;draw();paintZone(area);return}
  if(!cancel&&current.mode==='build'){
    preview=null;draw();
    const a=map.cells[current.from],b=map.cells[current.last];
    if(Math.abs(a.x-b.x)<2||Math.abs(a.y-b.y)<2){message('建築は縦横３マス以上で囲んでください。',true);return}
    modal('建物を配置 ・ '+(Math.abs(a.x-b.x)+1)+' × '+(Math.abs(a.y-b.y)+1),
      '<p>下辺中央が入口です。範囲内の地形を書き換えます。開始地点や仕掛けがある場所は保護します。</p>'+
      btn('openRoom','壁と床を作る')+btn('house','室内地図つきの家を作る','main'));
    for(const id of ['openRoom','house'])on(id,()=>{
      closeModal();change(()=>{
        selected=building(world,map,current.from,current.last,id==='house');
        tool='select';tab='cell';
      },id==='house'?'家と室内を接続しました。「移動先を見る」で室内を編集できます。':'壁と床を配置しました。');
    });
    return;
  }
  if(!cancel&&preview)preview.forEach(paint);
  preview=null;
  if(cancel){restore(current.old);refresh()}else{selected=current.last;commit(current.old,artBrush?'素材を配置しました。ドラッグ１回をまとめて元に戻せます。':'地形を変更しました。ドラッグ１回をまとめて元に戻せます。')}
}
field.onpointerup=()=>finish();field.onpointercancel=()=>finish(true);field.onlostpointercapture=()=>finish();
for(const b of all('[data-tool]'))b.onclick=()=>setTool(b.dataset.tool);
for(const b of all('[data-tab]'))b.onclick=()=>{if(noDraft()){tab=b.dataset.tab;setTool('select');$('right').scrollTop=0;refresh()}};
on('link',()=>setTool(tool==='link'?'select':'link'));
for(const k of ['grid','risk','wall','labels','path'])$(k).onchange=draw;
vp.onscroll=schedule;
field.ondblclick=e=>{
  if(!playing&&tool==='select'&&point(e)===selected&&noDraft())$('pixels').click();
};
new ResizeObserver(layout).observe(vp);
$('actor').onload=$('citizen').onload=schedule;
function magnify(n){zoom=n?Math.min(112,Math.max(3,Math.round(scale*n))):0;layout();centerOn(playing?.i??selected)}
on('placeLabels',()=>{const b=$('placeLabels');b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');draw()});
on('fit',()=>magnify(0));on('plus',()=>magnify(1.4));on('minus',()=>magnify(.72));

let routeBad=false,paths=null;
function updatePaths(){
  const r=world.routes.find(r=>r.map===idOf(map));
  paths=r?{r,free:route(map,r.i,r.goal,false),paid:route(map,r.i,r.goal,true)}:null;
  routeBad=!!(r?.gate&&paths.free.length);
  cachedRoute=paths?(paths.free.length?paths.free:paths.paid):[];
}
function refresh(){
  toolbar();
  const battle=!!playing?.battle&&!!playing.hp;
  document.body.classList.toggle('combatMode',battle);
  document.body.classList.toggle('talking',!!playing?.dialog);
  vp.hidden=$('bar').hidden=$('pad').hidden=battle;$('battleStage').hidden=!battle;
  gallery.frame($('notice'),playing?world.frameSize:null);
  if(playing){guidance=-1;showGame();if(world.scenario)showStory();layout();return}
  $('growthMode').textContent=individual(world)?'個別':'共有';
  const issues=storyIssues(world);
  $('storyEditor').innerHTML=studioIcon('book')+'物語・イベント'+(issues.length?' ! '+issues.length:'');
  $('storyEditor').classList.toggle('warn',!!issues.length);
  updatePaths();mapsList();palette();toolbar();layout();
  const panel=$('panel');panel.replaceChildren();panel.oninput=()=>{formChanged=true};
  if(tab==='route')routePanel();
  if(tab==='cell')cellPanel();
  if(tab==='list')eventList();
  if(tab==='settings')settingsPanel();
}
function stat(a,b){return '<div class="stat"><span>'+escapeHtml(a)+'</span><strong>'+escapeHtml(b)+'</strong></div>'}
function routePanel(){
  const panel=$('panel'),issues=audit(world);
  const count=p=>p.length?p.length-1+' 歩':'到達不可';
  let html='<div class="journeyStart"><h3>冒険全体の攻略検証</h3><small>開始地点から地図をまたいで、依頼の達成や帰還までを試します。</small>'+
    btn('adventure','攻略手順を探す','main')+'</div><h3>この地図の経路</h3>';
  if(paths){
    const {r,free,paid}=paths,from=map.cells[r.i],to=map.cells[r.goal];
    const loc=c=>portal(c.event)?eventTitle(c.event).slice(2):coord(c);
    html+='<p>'+escapeHtml(loc(from)+' → '+loc(to))+'</p>'+
      check('gateCheck','通行証を必須にする',r.gate)+
      '<p class="'+(routeBad||!paid.length?'warn':'good')+'">'+(!paid.length?'！道が途切れています':routeBad?'！関所を迂回できます':'✓ 条件を満たしています')+'</p>'+
      stat('通行証なし',count(free))+stat('通行証あり',count(paid));
    if(cachedRoute.length){
      const f=forecast(world,map,cachedRoute);
      html+='<small>表示経路 ／ '+(free.length?'通行証なし':'通行証あり')+'</small>'+stat(individual(world)?'地形ダメージ（1人）':'地形ダメージ',f.damage+' HP')+stat('予想遭遇数',f.battles.toFixed(1)+' 回')+stat(individual(world)?'前衛の予想HP消費':'予想HP消費',f.expected.toFixed(1))+'<small>初期装備・通常攻撃での目安です。強敵を含み、回復と成長は計算から除きます。</small>';
    }
  }else html+='<p class="muted">地図上で２地点を選ぶと、通行証の有無で最短経路を比較できます。</p>';
  const slot=indexAt(map,11,9),south=map.cells[slot];
  const quick=idOf(map)==='valley'&&map.size.width===23&&map.size.height===15&&['water','bridge'].includes(south?.terrain)&&(!south.event||south.event.type==='door');
  if(quick)html+=btn('south',south.event?'南の関所と橋を撤去':south.terrain==='bridge'?'南の橋にも関所を置く':'南に橋を架ける','main');
  if(paths)html+=btn('compare','戦闘込みで経路比較');
  if(idOf(map)==='valley'&&map.size.width===23&&map.size.height===15)html+=btn('swamp','毒沼で比較 ・ 100回');
  html+=btn('trace','検査区間を地図で指定')+btn('localPlay','この地図の開始位置から試す');
  if(paths)html+=btn('clearRoute','検査区間を解除');
  html+='<hr><h3>全地図の点検 ・ '+issues.length+'件</h3><small>開始地点・接続先・帰り道・仕掛けの到達性・依頼品を点検。HPと戦闘は考慮しません。</small>';
  if(!issues.length)html+='<p class="good">✓ 問題は見つかりません</p>';
  html+=issues.slice(0,40).map(({m,i,text},j)=>btn('issue'+j,m.metadata.name+' '+coord(m.cells[i])+' '+text)).join('');
  if(issues.length>40)html+='<small>先頭40件を表示中</small>';
  panel.innerHTML=html;
  on('adventure',adventureDialog);
  if(paths){
    $('gateCheck').oninput=e=>{e.stopPropagation();change(()=>paths.r.gate=e.target.checked,'通行条件を再検査しました。')};
    on('clearRoute',()=>change(()=>world.routes=world.routes.filter(r=>r.map!==idOf(map)),'区間を解除しました。'));
  }
  if(paths)on('compare',()=>compareDialog(paths.r,!paths.free.length));
  if($('swamp'))on('swamp',()=>compareDialog({i:174,goal:178},false));
  if(quick)on('south',()=>change(()=>{
    if(south.event){putEvent(world,map,slot,null);setGround(south,'water')}
    else if(south.terrain==='bridge')putEvent(world,map,slot,{type:'door',requires_item:'magic_key'});
    else setGround(south,'bridge');
    selected=slot;$('path').checked=true;
  },'南の渡り場を変更し、通行証の有無で道を調べ直しました。'));
  on('trace',()=>{setTool('route');$('path').checked=true});
  on('localPlay',()=>startPlay(map,spawn(map)));
  issues.slice(0,40).forEach(({m,i},j)=>on('issue'+j,()=>switchMap(m,i,'cell')));
}
function actions(fn){
  $('panel').insertAdjacentHTML('beforeend','<div class="row applyBar"><button id="apply" class="main">反映</button><button id="cancel">取消</button></div>');
  on('apply',()=>{if(!all('#panel input[type=number]').every(el=>el.reportValidity()))return;fn()});
  on('cancel',()=>{formChanged=false;refresh();message('入力を取り消しました。')});
}
function cellPanel(){
  const c=map.cells[selected],e=c.event||{},n=note(world,map,selected)||{},panel=$('panel');
  panel.innerHTML='<h3>'+materials[c.terrain][0]+' '+coord(c)+'</h3>'+btn('atPlay','ここから試し歩き')+
    row(btn('storyHere','イベント編集'),e.type?btn('moveEvent','仕掛けを移動'):'')+
    check('passable','このマスを歩ける',c.passable)+row(num('damage','１歩のダメージ',cost(c)),input('encounter','遭遇率 0〜255',c.encounter_rate??'','number','min="0" max="255" step="1"'))+
    '<small>空欄は地図の遭遇率を使います。</small>'+select('cellZone','出現地域',zoneChoices(c),c.encounter_zone||'')+
    (map.gameplay.encounter_enabled?'':'<small>この地図の通常戦は設定でオフになっています。</small>')+'<hr>'+select('event','仕掛け',{'':'なし',...eventNames},e.type||'')+
    '<div id="fields"></div><hr>';
  on('atPlay',()=>startPlay(map,selected));
  on('storyHere',()=>openScenario(true));
  if(e.type)on('moveEvent',()=>setTool('moveEvent'));
  const itemField=(id,label,v)=>input(id,label,goodsName(world,v),'text','list="goodsList"');
  panel.insertAdjacentHTML('beforeend','<datalist id="goodsList">'+(world.goods||[]).map(r=>'<option value="'+escapeHtml(r.name)+'"></option>').join('')+'</datalist>');
  const drafts={};
  let lastKind=e.type||'';
  function fields(t){
    const old=t===e.type?e:{},a=t===e.type?n:{};
    const text=(k,label,v)=>'<label>'+label+'<textarea id="'+k+'">'+escapeHtml(v||'')+'</textarea></label>';
    let h='';
    if(t==='npc')h=input('who','名前',old.npc_id||'村人')+text('speech','会話',a.text||old.dialog_id)+
      itemField('give','渡す品',a.give)+check('exchange','依頼達成時にだけ渡す',a.exchange)+itemField('need','依頼品（受け取る品）',a.need)+num('reward','達成時の報酬 G',a.reward||0)+text('after','達成後の会話',a.after);
    if(t==='chest')h=itemField('item','中身',old.item_id)+num('gold','お金 G',old.gold||0)+select('chestGear','装備品',{'':'なし',...names(world.combat.gear)},a.gear||'');
    if(t==='door')h='<p>「通行証」または magic_key を持つ人だけが通れます。</p>';
    if(t==='sign')h=input('caption','地図上の表示名',old.caption||'')+text('speech','看板の文章',a.text||old.text_id);
    if(['inn','healer'].includes(t))h=num('price','回復料金 G',old.price??5);
    if(['boss','shop'].includes(t))h=input('name','名前',old.battle_id||old.shop_id||(t==='boss'?'番獣':'薬草屋'))+(t==='boss'?select('bossFoe','強さ・姿',names(bestiary(world)),a.foe||basicId):'<small>アイテムで「全ての道具屋で販売」を選んだ品と、登録装備を扱います。</small>');
    if(t==='quest_flag')h=input('flag','フラグ名',old.flag_id||'flag')+check('flagValue','有効にする',old.value!==false);
    if(['warp','stairs'].includes(t)){
      const list=Object.fromEntries(world.maps.map(m=>[idOf(m),m.metadata.name]));
      if(old.to_map&&!Object.hasOwn(list,old.to_map))Object.defineProperty(list,old.to_map,{value:'未接続 '+old.to_map,enumerable:true});
      h=select('to','移動先',list,old.to_map||idOf(map))+row(num('x','横 X',old.to_x??0,255),num('y','縦 Y',old.to_y??0,255))+'<small>左上は 0, 0。ここで設定するのは片道です。</small>';
      if(target(world,old))h+=btn('follow','移動先を見る');
    }
    $('fields').innerHTML=h;
    for(const el of all('#fields input,#fields textarea,#fields select')){
      const prev=drafts[t]?.[el.id];if(prev!==undefined)el[el.type==='checkbox'?'checked':'value']=prev;
    }
    if($('follow'))on('follow',()=>{const dest=target(world,old);switchMap(dest.m,dest.i,'cell')});
  }
  fields(lastKind);
  if(e.type==='npc'){
    $('fields').insertAdjacentHTML('afterend',btn('treeEdit','会話の分岐を編集 ・ '+(n.tree?.length||0)+' 場面'));
    on('treeEdit',conversation);
  }
  $('event').onchange=()=>{
    drafts[lastKind]=Object.fromEntries(all('#fields input,#fields textarea,#fields select').map(el=>[el.id,el.type==='checkbox'?el.checked:el.value]));
    lastKind=value('event');fields(lastKind);formChanged=true;
  };
  actions(()=>{
    const t=value('event'),data=t===e.type?{...n}:{},ev=t===e.type?{...e}:{type:t};
    if(t==='npc'){
      if($('exchange').checked&&(!value('give')||!value('need')))throw Error('交換には渡す品と依頼品が必要です。');
      if($('exchange').checked)data.exchange=true;else delete data.exchange;
      ev.npc_id=value('who')||'村人';Object.assign(data,{text:value('speech'),after:value('after'),give:goodsRef(world,value('give')),need:goodsRef(world,value('need')),reward:number('reward')});
    }
    if(t==='chest'){ev.item_id=goodsRef(world,value('item'));ev.gold=number('gold');data.gear=value('chestGear')}
    if(t==='sign'){ev.caption=value('caption');ev.text_id=ev.text_id||'sign_'+selected;data.text=value('speech')}
    if(t==='door')ev.requires_item='magic_key';
    if(t==='shop')ev.shop_id=value('name')||'薬草屋';
    if(t==='boss'){data.foe=value('bossFoe');ev.battle_id=value('name')||monster(world,data.foe).name}
    if(['inn','healer'].includes(t))ev.price=number('price');
    if(t==='quest_flag'){ev.flag_id=value('flag');ev.value=$('flagValue').checked}
    if(portal(ev)){
      Object.assign(ev,{to_map:value('to'),to_x:number('x'),to_y:number('y')});
      if(!target(world,ev))throw Error('移動先が地図の外か、歩けません。');
    }
    const damage=number('damage'),enc=value('encounter')?number('encounter'):null;
    change(()=>{
      c.passable=$('passable').checked;c.damage_per_step=damage;
      if(value('cellZone'))c.encounter_zone=value('cellZone');else delete c.encounter_zone;
      if(enc===null)delete c.encounter_rate;else c.encounter_rate=enc;
      putEvent(world,map,selected,t?ev:null,data);
    },'マスを反映しました。ほかの種類の途中入力は終了しました。');
  });
}
function eventList(){
  const events=map.cells.map((c,i)=>[c,i]).filter(([c])=>c.event);
  $('panel').innerHTML='<h3>仕掛け ・ '+events.length+' 件</h3>'+input('searchEvents','名前・種類・座標で探す','')+'<div id="results"></div>';
  $('panel').oninput=null;
  function list(){
    const filter=value('searchEvents').toLowerCase(),r=$('results');r.replaceChildren();
    let count=0;
    for(const [c,i] of events){
      const title=eventTitle(c.event)+' '+coord(c);
      if(!(eventNames[c.event.type]+title).toLowerCase().includes(filter))continue;
      const b=document.createElement('button');b.className='full';b.textContent=title;
      b.onclick=()=>{setTool('select');switchMap(map,i,'cell')};r.append(b);
      if(++count===100){r.append('先頭100件。さらに絞り込めます。');break}
    }
  }
  $('searchEvents').oninput=list;list();
}
function settingsPanel(){
  const g=map.gameplay,a=g.start_position,e=world.enemy;
  $('panel').innerHTML='<h3>地図と開始位置</h3>'+input('mapName','地図名',map.metadata.name)+
    check('entry','この地図からゲーム開始',world.entry===idOf(map))+
    row(num('sx','開始 X',a.x,map.size.width-1),num('sy','開始 Y',a.y,map.size.height-1))+
    select('direction','主人公の向き',facingNames,a.facing)+btn('seeStart','開始マスを表示')+
    '<hr><h3>戦闘の調整</h3>'+check('enc','この地図で通常戦を有効にする',g.encounter_enabled)+num('baseRate','１歩の遭遇率（255で必ず）',g.default_encounter_rate??0,255)+
    input('enemyName','基本の敵',e.name)+row(num('enemyHp','HP',e.hp,99999,1),num('level','初期レベル',world.level,30,1))+
    row(num('attack','攻撃力',e.attack,99999),num('defense','守備力',e.defense,99999))+row(num('exp','経験値',e.exp,99999),num('gold','獲得 G',e.gold,99999))+
    select('windowSize','会話枠',{'':'標準','16':'素材の枠 16 px','32':'素材の枠 32 px'},String(world.frameSize||''))+
    '<small>出現表の指定がない場合は基本の敵が出ます。敵の追加と初期装備は「戦闘データ」で設定します。</small><hr>';
  if(individual(world)){
    $('level').disabled=true;$('level').value=world.growth.hero.level;
    $('level').parentElement.firstChild.textContent='主人公Lv（成長で設定）';
    $('panel').querySelector('small:last-of-type').textContent='敵の追加は「戦闘」、人物のレベル、装備、敵編成は「成長・戦闘方式」で設定します。';
  }
  if(world.entry===idOf(map))$('entry').disabled=true;
  on('seeStart',()=>{if(noDraft()){selected=spawn(map);centerOn(selected);draw();message('開始位置 '+coord(map.cells[selected])+' ・ '+facingNames[a.facing]+'向き')}});
  actions(()=>{
    const x=number('sx'),y=number('sy');
    if(!openCell(map.cells[indexAt(map,x,y)],false))throw Error('開始位置を歩けるマスにしてください。');
    change(()=>{
      if(value('windowSize'))world.frameSize=Number(value('windowSize'));else delete world.frameSize;
      map.metadata.name=value('mapName')||idOf(map);if($('entry').checked)world.entry=idOf(map);
      g.start_position={x,y,facing:value('direction')};g.encounter_enabled=$('enc').checked;g.default_encounter_rate=number('baseRate');
      if(!individual(world))world.level=number('level');
      e.name=value('enemyName')||'霧の獣';e.hp=number('enemyHp');
      for(const k of ['attack','defense','exp','gold'])e[k]=number(k);
    },'開始位置・戦闘設定を反映しました。');
  });
}

let editView=null;
function showEncounter(){
  gallery.battle($('battleScene'),map,playing.battle,map.cells[playing.i]);
}
function openBag(shop=false){
  const s=playing;if(!s||s.dialog||walking||sceneBusy)return;
  const ids=new Set(s.items);
  if(shop)for(const a of stockedGoods(world))if(a.sold)ids.add(a.id);
  const list=[...ids].map(id=>goodsById(world,id)||newGoods(id,id));
  modal(shop?'道具屋　'+s.gold+' G':'持ち物',list.map((a,j)=>{
    const n=goodsCount(s.items,a.id),action=shop?
      (a.sold?btn('purchase'+j,'買う　'+a.buy+' G'):'')+(a.kind!=='key'&&a.sell&&n?btn('resell'+j,'売る　'+a.sell+' G'):''):
      a.effect==='none'?'':btn('consume'+j,blockedGoods(s,a,maxHP(s.level),maxMP(s.level))||'使う','main');
    return '<div class="bagRow"><canvas width="42" height="42" id="goodsIcon'+j+'"></canvas><div><strong>'+escapeHtml(a.name)+' ×'+n+'</strong><small>'+goodsKinds[a.kind]+
      (a.effect==='none'?'':' ・ '+goodsEffects[a.effect]+(a.effect==='flag'?'':' '+a.amount))+'</small><small>'+escapeHtml(a.description)+'</small></div><div>'+action+'</div></div>';
  }).join('')||'<p>持ち物はありません。</p>');
  list.forEach((a,j)=>{
    const img=$('goodsIcon'+j),key=goodsIcon(a.icon);
    const show=()=>gallery.draw(img.getContext('2d'),key,0,0,42,42);
    if(!show())gallery.imageOf(key)?.addEventListener('load',show,{once:true});
    const run=action=>{closeModal();playAction(()=>act(world,s,action+a.id))};
    if($('consume'+j)){
      $('consume'+j).disabled=!!blockedGoods(s,a,maxHP(s.level),maxMP(s.level));
      on('consume'+j,()=>run('item:'));
    }
    if($('purchase'+j)){
      $('purchase'+j).disabled=s.gold<a.buy||!canReceive(world,s.items,a.id);
      on('purchase'+j,()=>run('buyItem:'));
    }
    if($('resell'+j))on('resell'+j,()=>run('sellItem:'));
  });
}
let journalOpen=false;
function showGame(){
  const s=playing,e=eventAt(map,s,s.i);
  const stats=s.units?null:power(world,s.level,s),herb=goodsById(world,'薬草');
  const acting=!!(s.dialog||s.battle||!s.hp);
  const meter=(name,value,max)=>'<div class="meter"><b>'+name+'</b><progress aria-label="'+name+'" max="'+max+'" value="'+value+'"></progress><span>'+value+' / '+max+'</span></div>';
  const status=s.units?'<div id="unitPanel"></div>':'<section class="traveller"><div class="statusHead"><canvas id="badge" width="36" height="36"></canvas><strong>Lv. '+s.level+'</strong>'+
    '<span class="coins">'+s.gold+' G</span></div>'+meter('HP',s.hp,maxHP(s.level))+meter('MP',s.mp,maxMP(s.level))+'</section>';
  const log='<details id="journal"><summary>旅の記録</summary>'+(s.units?'':stat('攻撃 '+stats.attack,'守備 '+stats.defense)+stat('経験値',s.xp+' / '+s.level*12))+
    stat('歩数',s.steps)+stat('達成した依頼',s.paid.length)+'<p>'+escapeHtml(goodsSummary(world,s.items)||'持ち物なし')+'</p></details>';
  let h=status;
  if(!s.hp)h+='<h3 class="warn">力尽きました</h3>'+btn('again','最初からやり直す');
  else if(s.dialog){
    h+='<h3>会話</h3>'+answers(s).map((a,i)=>btn('answer'+i,a.label,'main')).join('')+btn('stopTalk','話を終える');
  }
  else if(s.units&&s.battle)showEncounter();
  else if(s.battle){
    const f=s.battle,{hit,hurt}=blows(world,s.level,f,s);
    $('foeTitle').innerHTML=stat('第 '+f.turn+' 手　'+f.name,'HP '+f.hp+' / '+f.max)+'<progress max="'+f.max+'" value="'+f.hp+'"></progress>';
    $('foeInfo').textContent='攻撃 '+f.attack+'　守備 '+f.defense+'　魔法耐性 '+f.resist+'%　反撃 '+hurt;
    showEncounter();
    h+='<h3>どう戦う？</h3><div class="combatCommands">'+btn('fight','攻撃　'+hit+' ダメージ','main')+spellButtons(s);
  }else{
    if(!s.units)h+='<div class="partyTools">'+btn('bagOpen','持ち物　'+s.items.length+' 個')+
      (s.party.length?btn('formation','隊列変更　'+s.party.length+' 人'):'')+'</div>';
    h+=log;
    if(e)h+=btn('useHere',portal(e)?eventTitle(e)+' に移動':e.type==='shop'?'道具を売買する ・ '+s.gold+' G':['inn','healer'].includes(e.type)?'回復 ・ '+e.price+' G':eventTitle(e)+'を調べる');
    if(e?.type==='shop')h+='<h4>買って装備</h4>'+world.combat.gear.map(g=>btn('buy_'+g.id,g.name+'　'+slots[g.slot]+' +'+g.power+'　'+(s.owned.includes(g.id)?'購入済み':g.price+' G'))).join('');
    const list=map.cells.map((c,i)=>[c.event,eventPosition(s,i)]).filter(([event,i])=>event&&i!==s.i);
    if(list.length)h+='<h4 class="placesTitle">行き先</h4><div class="places">'+list.slice(0,36).map(([event,i])=>
      '<button id="go'+i+'"><span>'+escapeHtml(eventTitle(event))+'</span><small>'+coord(map.cells[i])+'</small></button>').join('')+'</div>';
    if(!s.units)h+='<h4>装備・魔法</h4>'+gearFields(world.combat,s,'wear',s.owned)+spellButtons(s);
  }
  if(!s.units&&s.battle&&s.hp){
    for(const a of activeParty(world,s))if(a.strength){
      const spent=s.battle.support?.includes(a.id);
      h+=btn('support_'+a.id,a.name+' ・ '+a.command+'　'+(spent?'使用済み':(a.skill==='mend'?'HP +':'与ダメージ ')+a.strength));
    }
    h+=btn('bagOpen','持ち物　'+s.items.length+' 個')+(s.battle.boss?'':btn('escape','逃げる'));
  }
  if(!s.units&&!s.dialog&&s.hp)h+=btn('heal',herb.name+'を使う');
  if(!s.units&&s.battle&&s.hp)h+='</div>';
  if(acting)h+=log;
  h+=btn('backStep','ひとつ前の操作に戻る');
  if(!embedded&&s.flags.length)h+='<small>フラグ　'+escapeHtml(s.flags.join(' / '))+'</small>';
  if(!embedded&&world.scenario){
    const counters=(s.counters||[]).map(([k,v])=>k+' = '+v).join(' ／ ');
    h+='<details id="storyWatch" open><summary>イベント確認</summary>'+
      '<small>直前の実行　'+escapeHtml(s.storyTrace?.join(' → ')||'なし')+'</small>'+
      '<small>変数　'+escapeHtml(counters||'なし')+'</small>'+
      '<small>実行済み　'+escapeHtml(world.scenario.rules.filter(r=>s.completed?.includes(r.id)).map(r=>r.name).join('、')||'なし')+'</small></details>';
  }
  $('game').innerHTML=h;
  $('battleScene').onclick=null;$('battleScene').style.cursor='';
  if(s.units)unitPanel(world,s,{gallery,modal,close:closeModal,execute:(cmd,fx)=>playAction(()=>act(world,s,cmd),fx,cmd.target),change:playAction});
  if($('journal')){$('journal').open=journalOpen;$('journal').ontoggle=e=>{if(e.target.isConnected)journalOpen=e.target.open}}
  if($('formation'))on('formation',()=>openFormation());
  for(const a of activeParty(world,s)){
    const b=$('support_'+a.id);if(!b)continue;
    b.disabled=s.battle.support?.includes(a.id)||(a.skill==='mend'&&s.hp>=maxHP(s.level));
    b.onclick=()=>playAction(()=>act(world,s,'assist:'+a.id),motionKey(a.skill==='mend'?'heal':'physical_hit'));
  }
  for(const [id,icon] of [['bagOpen','bag'],['formation','party'],['backStep','undo']]){
    if($(id))$(id).insertAdjacentHTML('afterbegin',studioIcon(icon));
  }
  const mark=$('badge'),key=world.badge&&!world.badge.endsWith(':cursor_right')?world.badge:world.heroArt||memberArt('hero'),img=gallery.imageOf(key);
  const stamp=()=>gallery.draw(mark.getContext('2d'),key,0,0,36,36);
  if(mark){if(img?.naturalWidth)stamp();else img?.addEventListener('load',stamp,{once:true})}
  if(s.battle||s.dialog||!s.hp)$('right').scrollTop=0;
  for(const a of learn(world,s)){
    const b=$('cast_'+a.id);if(!b)continue;
    b.disabled=s.mp<a.mp||(a.kind==='mend'&&s.hp===maxHP(s.level));
    b.onclick=()=>playAction(()=>act(world,s,'spell:'+a.id),a.art||motionKey(a.kind==='mend'?'heal':'fire'));
  }
  for(const slot of Object.keys(slots)){
    const el=$('wear'+slot);
    if(el)el.onchange=()=>playAction(()=>equip(world,s,el.value,slot));
  }
  for(const g of world.combat.gear){
    const b=$('buy_'+g.id);if(!b)continue;
    b.disabled=s.owned.includes(g.id)||s.gold<g.price;
    b.onclick=()=>playAction(()=>buy(world,s,g.id));
  }
  if(s.dialog){
    answers(s).forEach((a,i)=>on('answer'+i,()=>playAction(()=>choose(playing,i,world))));
    on('stopTalk',()=>playAction(()=>choose(playing,-1,world)));
  }
  if($('bagOpen'))on('bagOpen',()=>openBag());
  if($('heal')){
    $('heal').hidden=!herb||herb.effect!=='hp';
    $('heal').disabled=!!blockedGoods(s,herb,maxHP(s.level),maxMP(s.level));
  }
  $('backStep').disabled=!rewind.length;
  $('inspect').disabled=!!s.dialog||!!s.battle||!s.hp;
  for(const b of all('[data-dir]'))b.disabled=!!s.dialog||!!s.battle||!s.hp;
  for(const [id,action] of [['fight','attack'],['escape','escape'],['heal','heal'],['useHere','inspect']])if($(id))on(id,()=>playAction(()=>act(world,playing,action),action==='attack'?motionKey('physical_hit'):action==='heal'?motionKey('heal'):''));
  if(e?.type==='shop'&&$('useHere'))on('useHere',()=>openBag(true));
  for(const b of all('#game [id^="go"]'))b.onclick=()=>walkTo(Number(b.id.slice(2)));
  if($('again'))on('again',()=>startPlay());
  on('backStep',()=>{if(rewind.length){playing=rewind.pop();renderPlay()}});
  message(s.hp?s.message:'力尽きました。操作を戻すか、最初からやり直してください。',!s.hp);
}
function renderPlay(){
  const next=byId(world,playing.map);
  if(map!==next)zoom=0;
  map=next;selected=playing.i;
  const plans=takeScenes(playing);
  if(plans.some(v=>v.time>0)){
    sceneBusy=true;document.body.classList.add('directing');
    $('playerPad').hidden=true;$('sceneTransport').hidden=false;
    $('pad').hidden=$('bar').hidden=vp.hidden=false;$('battleStage').hidden=true;
    $('right').inert=true;document.querySelector('header').inert=true;
    $('game').innerHTML='<small>イベント進行中</small><h3></h3>';
    $('game').querySelector('h3').textContent=playing.storyTrace?.join(' ・ ')||world.title;
    toolbar();layout();let focus=-1,line=null;
    playSequence(world,plans,{root:$('sceneTransport'),frame:v=>{
      shot=v;
      const action=v.current,at=action?.kind==='move'?action.from:action?.kind==='emote'?action.i:focus<0?v.view.i:focus;
      if(at!==focus){centerOn(at);focus=at}
      const caption=action?.kind==='caption'?action.key:'　';
      if(line!==caption){line=caption;message(line)}
      draw();
    },finish:()=>{
      shot=null;sceneBusy=false;document.body.classList.remove('directing');
      $('right').inert=false;document.querySelector('header').inert=false;
      $('sceneTransport').hidden=true;$('playerPad').hidden=false;
      renderPlay();
    }});
    return;
  }
  refresh();centerOn(selected);
}
function playAction(fn,fx='',targetId){
  if(!playing||walking||sceneBusy)return;
  const old=playing;
  rewind.push(structuredClone(playing));if(rewind.length>80)rewind.shift();
  fn();
  const prev=rewind.at(-1);
  if(!fx&&!old.units&&prev?.battle&&prev.battle.turn!==old.battle?.turn)fx=motionKey('physical_hit');
  if(old.flags.length!==prev.flags.length&&isPost()&&old.map==='post'){
    const mark=old.flags.at(-1);
    old.flags=old.flags.filter(v=>v===mark||!['汽車の消印','つばめの消印'].includes(v));
  }
  if(!old.battle&&prev.map!==old.map)fx='';
  const impactOnTarget=canvas=>{
    const index=prev.battle?.foes?.findIndex(t=>t.id===targetId);
    if(!canvas||index==null||index<0)return;
    const box=$('battleScene').getBoundingClientRect(),host=canvas.parentElement.getBoundingClientRect();
    const width=Math.min(host.width,box.width||host.width,2*(box.height||host.height));
    canvas.style.left=host.width/2+width*((index+.5)/prev.battle.foes.length-.5)+'px';
    canvas.style.width=Math.min(260,width/prev.battle.foes.length)+'px';
  };
  const finishing=fx&&prev.battle&&!old.battle&&(old.units?targetId?.startsWith('#'):old.xp!==prev.xp)&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(finishing){
    const still=$('battleScene'),host=$('center');
    const rect=still.getBoundingClientRect(),bounds=host.getBoundingClientRect();
    const impact=document.createElement('div'),copy=document.createElement('canvas');
    copy.width=still.width;copy.height=still.height;copy.getContext('2d').drawImage(still,0,0);
    impact.append(copy);impact.className='lastImpact';
    Object.assign(impact.style,{top:rect.top-bounds.top+'px',left:rect.left-bounds.left+'px',width:rect.width+'px',height:rect.height+'px'});
    host.append(impact);impactOnTarget(gallery.effect(fx,impact));setTimeout(()=>impact.remove(),420);
  }
  if(!old.battle&&old.level>prev.level)fx=motionKey('level_up');
  if(old.items.length!==prev.items.length)poseFor('item',500);
  else if(old.steps!==prev.steps)poseFor('walk',220);
  renderPlay();
  if(fx&&(old.battle||fx===motionKey('heal')||old.level>prev.level)){
    if(finishing)setTimeout(()=>{if(playing===old&&!old.battle)playEffect(fx)},430);
    else{
      const ally=old.units&&targetId&&all('#unitPanel .unitCard').find(el=>el.dataset.unit===targetId);
      if(ally)gallery.effect(fx,ally);
      else impactOnTarget(playEffect(fx));
    }
  }
}
function startPlay(m=byId(world,world.entry),i=spawn(m),resume=false,snapshot=null){
  if(!noDraft())return;
  if(document.body.classList.contains('focusMap'))$('expandMap').click();
  const state=snapshot?structuredClone(snapshot):resume?resumable:begin(world,m,i);
  document.body.classList.toggle('postal',!!world.scenario);
  if(innerWidth<=860)window.scrollTo(0,0);
  if(!playing)journalOpen=false;
  if(!playing)editView={map,selected,tab,zoom,left:vp.scrollLeft,top:vp.scrollTop};
  playing=state;resumable=null;if(!resume)rewind.length=0;
  document.body.classList.add('playing');linkFrom=pickRoute=null;tool='select';
  zoom=0;renderPlay();
}
function leavePlay(){
  if(embedded){if(!world.scenario||confirm('最初からやり直しますか？')){startPlay();if(world.scenario?.cover)cover()}return}
  resumable=storyEnd(world,playing)?null:playing;playing=null;
  ({map,selected,tab,zoom}=editView);
  document.body.classList.remove('playing','postal');refresh();vp.scrollLeft=editView.left;vp.scrollTop=editView.top;
  message('編集に戻りました。現在位置が通れる限り、変更後も続きから再開できます。');
}
on('play',()=>{
  if(walking||sceneBusy)return;
  if(playing)return leavePlay();
  if(resumable){
    modal('試し歩き',btn('resume','続きから','main')+btn('restart','最初から'));
    on('resume',()=>{closeModal();startPlay(undefined,undefined,true)});
    on('restart',()=>{closeModal();startPlay()});
  }else startPlay();
});
function inspectFoot(){
  if(playing.units&&playing.battle){$('attackUnit')?.click();return}
  if(eventAt(map,playing,playing.i)?.type==='shop'&&!playing.battle)openBag(true);
  else playAction(()=>act(world,playing,playing.battle?'attack':'inspect'));
}
on('inspect',inspectFoot);
function direction(dir){
  const c=map.cells[playing?.i??selected],offset={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}[dir];
  const i=indexAt(map,c.x+offset[0],c.y+offset[1]);
  if(playing?.dialog||playing?.battle||walking||sceneBusy)return;
  if(playing)playAction(()=>step(world,playing,i));
  else if(i!==-1&&noDraft()){selected=i;refresh();centerOn(i)}
}
for(const b of all('[data-dir]'))b.onclick=()=>direction(b.dataset.dir);
document.addEventListener('keydown',e=>{
  if(!$('workspace').hidden)return;
  if(sceneBusy){if(e.key==='Escape')$('sceneSkip').click();return}
  if(walking||$('dialog').open||e.target.matches('textarea,input,select'))return;
  const dir=({ArrowUp:'N',ArrowDown:'S',ArrowLeft:'W',ArrowRight:'E'})[e.key];
  if(e.key==='Escape'){
    if(stroke)finish(true);else if(document.body.classList.contains('focusMap'))$('expandMap').click();else if(playing){if(!embedded)leavePlay()}else setTool('select');return;
  }
  if(stroke||playing?.dialog)return;
  if(dir&&(playing||e.target===field)){e.preventDefault();direction(dir);return}
  if(e.key==='Enter'&&(!e.target.matches('button,a')||e.target===field)){
    e.preventDefault();if(playing)inspectFoot();else activate(selected);return;
  }
  if(!playing&&(e.ctrlKey||e.metaKey)){
    const id=({s:'save',z:e.shiftKey?'redo':'undo',y:'redo'})[e.key.toLowerCase()];
    if(id){e.preventDefault();$(id).click()}
  }
});
function modal(title,body){
  $('dialog').classList.remove('wide','journey');
  $('dialogBody').innerHTML='<h2>'+escapeHtml(title)+'</h2>'+body+'<p id="dialogError" role="alert" class="warn"></p>'+btn('close','閉じる');
  if(!$('dialog').open)$('dialog').showModal();on('close',closeModal);
}
function closeModal(){$('dialog').close()}
function dialogAction(id,fn){
  $(id).onclick=()=>{try{fn()}catch(e){$('dialogError').textContent=e.message}};
}
function blankDialog(replace){
  if(!noDraft())return;
  modal(replace?'新しい作品':'地図を追加',input('newName',replace?'作品名・最初の地図名':'地図名','無題の地図')+
    select('mapType','種類',types,'overworld')+row(num('width','幅',23,256,1),num('height','高さ',15,256,1))+btn('create','作成','main'));
  if(replace){
    $('create').insertAdjacentHTML('afterend','<hr>'+btn('harborKit','分岐つきのひな形で作成')+'<small>「ふたつの灯」　港の地図と会話、変数、2つの結末入り。入力した作品名を使います。地図は19×13固定です。</small>');
    dialogAction('harborKit',()=>replaceProject(harbor(value('newName')==='無題の地図'?'':value('newName'))));
  }
  dialogAction('create',()=>{
    const name=value('newName')||'無題の地図';let n=1;
    while(byId(world,'map'+n))n++;
    const m=newMap('map'+n,name,value('mapType'),number('width'),number('height'));
    m.studioArt={theme:true};
    if(replace){const fresh=project(m);fresh.growth=growthBook(fresh);replaceProject(fresh);return}
    if(world.maps.length>=64||world.maps.reduce((s,t)=>s+t.cells.length,m.cells.length)>maxCells)throw Error('64地図・合計131072マスまでです。');
    closeModal();change(()=>{world.maps.push(m);map=m;zoom=0;selected=spawn(m);tab='settings';tool='select';linkFrom=pickRoute=null},'地図を追加しました。２地点をつないで往復できます。');
  });
}
on('createMap',()=>blankDialog(false));
function replaceProject(p,fromFile=false){
  const next=writeProject(p);
  if(!confirm('現在の作品を置き換えます。端末の自動保存も更新します。よろしいですか？'))return;
  closeModal();artBrush=null;const old=checkpoint();world=p;resumable=null;map=world.maps[0];selected=spawn(map);zoom=0;tab='route';tool='select';linkFrom=pickRoute=null;
  saved=fromFile?next:'';commit(old,'作品を開きました。元に戻す操作で前の作品に戻れます。');
}
function download(name,content,mime='application/json'){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:mime}));a.download=name.replace(/[\\/:*?"<>|]/g,'_');
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
on('save',()=>{
  if(!noDraft()||stroke)return;
  download(world.title+'.studio.json',serial);
  saved=serial;persist();message('作品全体のダウンロードを開始しました。保存先を確認してください。');
});
on('project',()=>{
  if(!noDraft())return;
  modal('作品・入出力',input('projectTitle','作品名',world.title)+btn('rename','作品名を反映')+'<hr>'+
    btn('openProject','作品を開く（JSON・ゲームHTML）','main')+btn('importMap','既存の地図を追加（通常・統合JSON）')+
    btn('exportMap','現在の地図だけを統合v2で保存')+
    '<p class="muted">地図単体では会話本文・報酬・検査区間・独自の絵を引き継げません。旧版の画像レイヤーは保持し、合成済み画像があれば表示します。旧版の絵番号は残し、背景は地形から描画します。</p><hr>'+
    row(btn('blank','新しい作品'),btn('example','見本を開く'))+
    btn('partyDemo','個別戦闘の見本「蛍川の夜明け」')+
    btn('challenge','攻略検証の見本「潮の鐘と帰り道」')+
    '<small>「攻略手順を探す」で戦い方を変え、帰還率と失敗地点を比べられます。</small>'+
    '<p class="muted">作品は編集ごとにこの端末へ自動保存します。別の場所で続ける場合は「保存」で作品全体を書き出してください。「ゲーム出力」はオフラインで遊べるHTMLを作ります。</p>');
  on('rename',()=>{const t=value('projectTitle');if(t){closeModal();change(()=>world.title=t,'作品名を変更しました。')}});
  on('blank',()=>blankDialog(true));on('example',()=>replaceProject(valley()));
  on('partyDemo',()=>replaceProject(partyDemo()));
  on('challenge',()=>replaceProject(journeyChallenge()));
  on('exportMap',()=>{download(idOf(map)+'.json',JSON.stringify(map));closeModal();message('統合地図を書き出しました。作品全体も保存してください。')});
  for(const id of ['openProject','importMap'])on(id,()=>{$('load').dataset.mode=id;$('load').click()});
});
$('load').onchange=async e=>{
  const f=e.target.files[0],mode=e.target.dataset.mode,token=++requestNo,old=serial;
  e.target.value='';if(!f)return;
  try{
    const html=mode==='openProject'&&/\.html?$/i.test(f.name);
    if(f.size>(html?96*1024*1024:fileCap))throw Error('24MB以下のJSONか96MB以下のゲームHTMLを選んでください。');
    const data=readStudioFile(await f.text());
    if(token!==requestNo||serial!==old||!$('dialog').open||!$('openProject'))return;
    if(mode==='openProject'){
      if(data.format!=='dq1editor-studio')throw Error('地図ファイルは「既存の地図を追加」で開いてください。');
      replaceProject(readProject(data),!html);return;
    }
    const m=checkMap(data);
    if(byId(world,idOf(m)))throw Error('同じ地図IDがすでにあります。別の作品に追加してください。');
    if(world.maps.length>=64||world.maps.reduce((s,t)=>s+t.cells.length,m.cells.length)>maxCells)throw Error('地図の数またはマス数が上限を超えています。');
    closeModal();change(()=>{world.maps.push(m);map=m;selected=spawn(m);zoom=0;tab='route';linkFrom=pickRoute=null;tool='select'},'地図を追加しました。移動先の地図も追加してください。');
  }catch(err){if($('dialogError'))$('dialogError').textContent='読込を中止しました。'+err.message}
};
$('dialog').addEventListener('close',()=>requestNo++);
on('pixels',()=>{
  if(!noDraft())return;
  const k=map.cells[selected].terrain;
  modal('絵の編集 ・ '+materials[k][0]+' '+coord(map.cells[selected]),'<canvas width="24" height="24" id="pixel" aria-label="24ドットの編集領域"></canvas>'+
    '<div class="row"><input type="color" aria-label="ペンの色" value="#ffbd4b" id="ink"><button id="dropper">色を拾う</button><button id="backPixel">１手戻す</button></div>'+
    select('scope','変更範囲',{single:'このマスだけ',all:'全地図の同じ地形（個別指定を除く）'},'single')+
    btn('updateArt','絵を反映','main')+btn('removeArt','この範囲の独自の絵を解除'));
  const a=$('pixel'),g=a.getContext('2d'),stack=[];
  g.imageSmoothingEnabled=false;painter(g,map).ground(selected);
  const detail=getPicture(studioTileImage(map,selected));
  if(detail?.naturalWidth)g.drawImage(detail,0,0,24,24);
  const im=getPicture(imageAt(selected));if(im?.naturalWidth)g.drawImage(im,0,0,24,24);
  let picking=false;
  on('dropper',()=>{picking=!picking;$('dropper').classList.toggle('active',picking)});
  on('backPixel',()=>{if(stack.length)g.putImageData(stack.pop(),0,0)});
  function dot(e){
    const r=a.getBoundingClientRect(),x=Math.floor(24*(e.clientX-r.left)/r.width),y=Math.floor(24*(e.clientY-r.top)/r.height);
    if(x<0||y<0||x>=24||y>=24)return;
    if(picking){
      $('ink').value='#'+Array.from(g.getImageData(x,y,1,1).data.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');$('dropper').click();return;
    }
    g.fillStyle=$('ink').value;g.fillRect(x,y,1,1);
  }
  a.onpointerdown=e=>{if(!picking){stack.push(g.getImageData(0,0,24,24));a.setPointerCapture(e.pointerId)}dot(e)};
  a.onpointermove=e=>{if(a.hasPointerCapture(e.pointerId)&&e.buttons)dot(e)};
  function update(add){
    const shared=value('scope')==='all';closeModal();
    change(()=>{
      world.images=world.images.filter(v=>shared?(!v.all||v.terrain!==k):(v.all||v.i!==selected||v.map!==idOf(map)));
      if(add)world.images.push({all:shared,terrain:k,map:idOf(map),i:selected,png:a.toDataURL()});
    },'絵を変更しました。通行と仕掛けはそのままです。');
  }
  on('updateArt',()=>update(true));on('removeArt',()=>update(false));
});
async function exportGame(){
  if(!noDraft()||loading)return;
  const snapshot=serial,name=world.title,button=$('gameExport');
  try{
    storyGate(world);begin(world);
    loading=true;button.disabled=true;button.setAttribute('aria-busy','true');
    button.textContent='準備中…';
    message('「'+name+'」のゲーム出力に使う素材を確認しています。');
    const [source,library]=await Promise.all([
      template||Promise.all(bundleParts.map(async path=>{
        const r=await fetch('./'+path);
        if(!r.ok)throw Error(path+' を読み込めません。');
        if(!path.endsWith('.png'))return r.text();
        const bytes=new Uint8Array(await r.arrayBuffer());
        return btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
      })).then(pack),
      gallery.forGame(JSON.parse(snapshot),(done,total)=>{
        if(button.getAttribute('aria-busy')==='true')button.textContent=done===total?'作成中…':'出力 '+Math.floor(100*done/total)+'%';
      })
    ]);
    download(name+'.html',seedGame(installArt(source,library),snapshot),'text/html;charset=utf-8');
    message('ゲームのダウンロードを開始しました。書き出したHTMLをブラウザーで開いてください。');
  }catch(e){warn(e)}finally{
    loading=false;button.disabled=false;button.removeAttribute('aria-busy');button.innerHTML=studioIcon('export')+'ゲーム出力';
  }
}
$('gameExport').onclick=exportGame;
let records;
function recordsDialog(fromCover=false){
  if(!records||walking||sceneBusy)return;
  const list=records.list();
  const label=s=>byId(world,s.map).metadata.name+'　Lv.'+s.level+'　'+s.steps+' 歩';
  $('dialog').className='recordBook';
  modal('冒険の記録','<small>この端末の同じブラウザー・同じ場所のゲームで使えます。移動、会話、戦闘の間は保存できません。</small>'+
    list.map((rec,i)=>'<hr><strong>記録 '+(i+1)+'</strong><p>'+escapeHtml(rec?label(rec.state):'空き')+'</p>'+
      (rec?'<small>'+escapeHtml(new Date(rec.time).toLocaleString('ja-JP'))+'</small>':'')+
      row(fromCover?'':btn('record'+i,rec?'上書き':'ここに保存'),rec?btn('recall'+i,'続きから','main'):'')).join(''));
  list.forEach((rec,i)=>{
    if(!fromCover){
      $('record'+i).disabled=!!playing.dialog||!!playing.battle||!playing.hp;
      dialogAction('record'+i,()=>{
        if(rec&&!confirm('記録 '+(i+1)+' を上書きしますか？'))return;
        records.save(i+1,playing);closeModal();message('記録 '+(i+1)+' に保存しました。');
      });
    }
    if(rec)dialogAction('recall'+i,()=>{
      if(!fromCover&&!confirm('記録 '+(i+1)+' に戻りますか？'))return;
      closeModal();startPlay(undefined,undefined,false,rec.state);
    });
  });
  if(fromCover)on('close',()=>{closeModal();cover()});
}
on('playerSlots',()=>recordsDialog());
function boot(){
  let feedback='南に橋を架けて経路を比べるか、「試し歩き」で町の鐘守に会いに行きましょう。';
  if(embedded)world=readProject(embedded);
  else try{
    const local=localStorage.getItem(storageKey);
    if(local){world=readProject(JSON.parse(local));feedback='この端末の前回の作品を復元しました。'}
  }catch{feedback='自動保存を読み込めません。見本を開きました。作品はJSONで保存できます。'}
  map=world.maps[0];selected=spawn(map);serial=writeProject(world);
  if(!gallery.data)gallery.load().then(lib=>{
    if(playing){gallery.frame($('notice'),world.frameSize);schedule()}
    const misses=missingArtwork(world,lib);if(misses.length)message('未登録の素材 '+misses.slice(0,3).join('、'),true);
  }).catch(warn);
  if(embedded){
    document.body.classList.add('standalone');document.title=world.title;records=gameSlots(world,serial,location.pathname);
    $('playerSlots').hidden=false;startPlay();if(world.scenario?.cover)cover();return;
  }
  $('saved').textContent='編集時に自動保存';refresh();message(feedback);
}

// The overview uses the same ground renderer as the editor. Long maps are sampled.
function overview(){
  if(!noDraft())return;
  modal('全地図の接続図','<p class="muted">地図を選ぶと編集に移ります。矢印の先を選ぶと移動先のマスが開きます。</p><div id="atlas"></div>');
  $('dialog').classList.add('wide');
  const atlas=$('atlas');
  for(const m of world.maps){
    const box=document.createElement('section'),open=document.createElement('button'),a=document.createElement('canvas');
    const {width:w,height:h}=m.size,stride=Math.max(1,Math.ceil(Math.max(w,h)/48));
    const z=Math.min(12,Math.max(3,Math.floor(300/Math.ceil(Math.max(w,h)/stride))));
    a.width=Math.ceil(w/stride)*z;a.height=Math.ceil(h/stride)*z;
    const g=a.getContext('2d'),pen=painter(g,m);
    for(let j=0;j<h;j+=stride)for(let i=0;i<w;i+=stride){
      g.save();g.translate(i/stride*z,j/stride*z);g.scale(z/24,z/24);
      const idx=j*w+i;
      drawGround(g,m,idx,pen);gallery.ornament(g,m,idx);
      if(!gallery.actor(g,world,m,idx,null))pen.event(idx,null,$('citizen'));g.restore();
    }
    open.className='mini';open.setAttribute('aria-pressed',m===map);
    open.append(a,(world.entry===idOf(m)?'⚑ ':'')+m.metadata.name);
    open.onclick=()=>{closeModal();setTool('select');switchMap(m,spawn(m),'route')};
    box.append(open);
    let count=0;
    for(const c of m.cells){
      if(!portal(c.event))continue;
      if(++count>30){box.append('ほかの接続は仕掛け一覧で確認');break}
      const t=target(world,c.event),b=document.createElement('button');
      b.className='full small';b.textContent=coord(c)+' → '+(t?t.m.metadata.name+' '+coord(t.m.cells[t.i]):'接続先を確認');
      b.onclick=()=>{
        closeModal();setTool('select');
        if(t)switchMap(t.m,t.i,'cell');else switchMap(m,indexAt(m,c.x,c.y),'cell');
      };
      box.append(b);
    }
    if(!count)box.append('接続なし');
    atlas.append(box);
  }
}
on('overview',overview);
function conversation(){
  if(!noDraft())return;
  const n=note(world,map,selected),nodes=structuredClone(n?.tree||[]);
  let active=0;
  modal('会話の分岐','<p class="muted">通常の台詞の後に場面１から始まります。選択肢の行き先は場面番号で指定し、条件と記録はフラグ名でつなぎます。</p><div id="tree"></div>'+btn('newNode','＋ 場面')+btn('saveTree','会話を反映','main'));
  $('dialog').classList.add('wide');
  function render(){
    const root=$('tree');root.replaceChildren();
    const destinations=Object.fromEntries(nodes.map((n,i)=>[i,'場面 '+(i+1)]));destinations[-1]='会話終了';
    const menu=document.createElement('div');menu.className='nodeList';
    nodes.forEach((n,i)=>{
      const b=document.createElement('button');b.textContent='場面 '+(i+1)+'　'+(n.say.slice(0,22)||'未入力');
      b.setAttribute('aria-pressed',i===active);b.onclick=()=>{active=i;render()};
      const links=document.createElement('small');
      links.textContent=n.answers.map(a=>(a.label||'選択肢')+' → '+destinations[a.to]).join(' ／ ')||'→ 会話終了';
      b.append(links);menu.append(b);
    });
    root.append(menu);
    if(!nodes.length){root.append('分岐なし。場面を追加すると選択肢を作れます。');return}
    const editor=document.createElement('div'),node=nodes[active];
    editor.innerHTML='<label>場面 '+(active+1)+' の台詞<textarea id="say">'+escapeHtml(node.say)+'</textarea></label>';
    root.append(editor);
    $('say').oninput=e=>node.say=e.target.value;
    for(const [j,a] of node.answers.entries()){
      const part=document.createElement('div');part.className='answer';
      part.innerHTML=row(input('word'+j,'選択肢 '+(j+1),a.label),select('dest'+j,'→ 行き先',destinations,String(a.to)))+
        row(input('need'+j,'表示に必要なフラグ',a.need),input('flag'+j,'選択後に立つフラグ',a.flag))+btn('remove'+j,'選択肢を削除','small');
      editor.append(part);
      for(const [key,prop] of [['word','label'],['need','need'],['flag','flag']])$(key+j).oninput=e=>a[prop]=e.target.value;
      $('dest'+j).onchange=e=>{a.to=Number(e.target.value);render()};
      on('remove'+j,()=>{node.answers.splice(j,1);render()});
    }
    editor.insertAdjacentHTML('beforeend',btn('addAnswer','＋ 選択肢')+btn('removeNode','この場面を削除'));
    $('addAnswer').disabled=node.answers.length>=6;
    on('addAnswer',()=>{node.answers.push({label:'',to:-1,need:'',flag:''});render()});
    on('removeNode',()=>{
      if(!confirm('この場面を削除します。ここへの接続は「会話終了」に変わります。'))return;
      nodes.splice(active,1);
      for(const n of nodes)for(const a of n.answers){if(a.to===active)a.to=-1;else if(a.to>active)a.to--}
      active=Math.max(0,active-1);render();
    });
  }
  on('newNode',()=>{if(nodes.length>=64)return;active=nodes.length;nodes.push({say:'',answers:[]});render()});
  dialogAction('saveTree',()=>{
    for(const n of nodes)for(const a of n.answers){a.need=a.need.trim();a.flag=a.flag.trim()}
    checkTree(nodes);closeModal();
    change(()=>putEvent(world,map,selected,map.cells[selected].event,{...n,tree:nodes}),'会話の分岐を反映しました。');
  });
  render();
}

function names(list){return Object.fromEntries(list.map(x=>[x.id,x.name]))}
function gearFields(book,state,prefix,owned){
  return row(...Object.keys(slots).map(slot=>{
    const list=book.gear.filter(g=>g.slot===slot&&(!owned||owned.includes(g.id)));
    const options=Object.fromEntries(list.map(g=>[g.id,g.name+' +'+g.power]));
    return select(prefix+slot,(owned?'':'初期')+slots[slot],{'':'なし',...options},state[slot]);
  }));
}
function spellButtons(s){
  return learn(world,s).filter(a=>s.battle||a.kind==='mend').map(a=>{
    const effect=a.kind==='mend'?'回復 '+a.power:spellHit(a,s.battle)+' ダメージ';
    return '<button class="full spell" id="cast_'+a.id+'"><b>'+escapeHtml(a.name)+'</b><small>'+effect+' ・ MP '+a.mp+'</small></button>';
  }).join('');
}
function zoneChoices(c){
  const zones=Object.keys(map.gameplay.encounter_tables||{});
  if(c.encounter_zone&&!zones.includes(c.encounter_zone))zones.push(c.encounter_zone);
  return {'':'指定なし（標準）',...Object.fromEntries(zones.map(k=>[k,k]))};
}
function paintZone(area){
  const c=map.cells[area[0]];
  modal('出現地域を塗る ・ '+area.length+'マス',select('region','出現表',zoneChoices(c),c.encounter_zone||'')+
    input('regionRate','遭遇率（空欄は地図の設定を使用）',c.encounter_rate??'','number','min="0" max="255" step="1"')+
    '<p class="muted">255 で毎歩遭遇。仕掛けのあるマスでは通常戦は発生しません。出現表は「戦闘データ」で作れます。</p>'+
    check('enableRegion','この地図の通常戦を有効にする',true)+btn('applyRegion','範囲に反映','main'));
  dialogAction('applyRegion',()=>{
    const zone=value('region'),chance=value('regionRate')?number('regionRate'):null,enabled=$('enableRegion').checked;
    closeModal();change(()=>{
      map.gameplay.encounter_enabled=enabled;
      for(const i of area){
        const tile=map.cells[i];
        if(zone)tile.encounter_zone=zone;else delete tile.encounter_zone;
        if(chance===null)delete tile.encounter_rate;else tile.encounter_rate=chance;
      }
      selected=area.at(-1);$('risk').checked=true;
    },area.length+' マスの出現地域を更新しました。赤いほど予想HP消費が大きくなります。');
  });
}

function openBook(){
  if(!noDraft())return;
  const book=structuredClone(world.combat),enemy={shape:'beast',resist:0,...world.enemy};
  const tables=structuredClone(map.gameplay.encounter_tables||{});
  const draft={...world,combat:book,enemy,maps:world.maps.map(m=>m!==map?m:{...m,gameplay:{...m.gameplay,encounter_tables:tables}})};
  const sections={foes:'敵',gear:'装備',spells:world.growth?'スキル':'魔法',zones:'出現表'};
  const index={foes:0,gear:0,spells:0,zones:0};
  let key='foes';
  modal('戦闘データ','<div id="bookTabs" class="row"></div><div id="book"></div>'+
    '<div id="initialGear"></div>'+btn('saveBook','戦闘データを反映','main'));
  $('dialog').classList.add('wide');
  function render(){
    $('dialogError').textContent='';
    const zone=key==='zones',foe=key==='foes';
    const list=zone?Object.keys(tables):foe?[enemy,...book.foes]:book[key];
    const active=index[key],record=list[active];
    $('bookTabs').innerHTML=Object.entries(sections).map(([k,label])=>'<button id="tab_'+k+'" aria-pressed="'+(key===k)+'">'+label+'</button>').join('');
    for(const name of Object.keys(sections))on('tab_'+name,()=>{key=name;render()});
    $('book').innerHTML='<div><div class="nodeList" id="records"></div>'+
      (zone?input('zoneName','新しい地域名',list.length?'':'default'):'')+
      btn('newRecord','＋ '+sections[key]+'を追加')+(foe?btn('addLibrary','素材の40体を追加'):'')+'</div><div id="record"></div>';
    for(const [i,a] of list.entries()){
      const b=document.createElement('button');
      b.id='rec_'+i;b.textContent=zone?a:(foe&&i===0?'基本 ・ ':'')+(a.name||'未入力');
      b.setAttribute('aria-pressed',i===active);b.onclick=()=>{index[key]=i;render()};$('records').append(b);
    }
    function initial(){
      if(individual(world)){$('initialGear').textContent='初期装備と敵編成は「成長・戦闘方式」で設定します。';return}
      $('initialGear').innerHTML=gearFields(book,book,'initial');
      for(const slot of Object.keys(slots))$('initial'+slot).onchange=e=>{book[slot]=e.target.value;previewStats()};
    }
    function previewStats(){
      if(!$('previewStats'))return;
      if(individual(draft)){
        $('previewStats').textContent='随伴 '+(record.tactics?.escorts.length||0)+'体 ／ 開始時の前衛で通常攻撃した場合の予想被害 '+groupLoss(draft,record,book)+' HP';return;
      }
      const {hit,hurt,loss}=blows(draft,draft.level,record);
      $('previewStats').textContent='初期装備の Lv.'+draft.level+' で攻撃 '+hit+' ／ 反撃 '+hurt+' ／ 勝つまでの被害 '+loss+' HP';
    }
    initial();
    dialogAction('newRecord',()=>{
      if(zone){
        const name=value('zoneName');
        if(!name||Object.hasOwn(tables,name))throw Error('重複しない地域名を入力してください。');
        Object.defineProperty(tables,name,{value:{entries:[{monster_id:basicId,weight:1}]},enumerable:true,configurable:true});
        index[key]=Object.keys(tables).indexOf(name);
      }else{
        if(book[key].length>=128)throw Error('登録は各種類128件までです。');
        let j=1;while(book[key].some(a=>a.id===key+j))j++;
        const model=foe?structuredClone(enemy):key==='gear'?{slot:'weapon',power:1,price:10}:{kind:'strike',level:1,mp:2,power:10};
        book[key].push({...model,id:key+j,name:'新しい'+sections[key]+j});index[key]=list.length-(foe?0:1);
      }
      render();
    });
    if(foe)dialogAction('addLibrary',()=>{
      if(!gallery.data)throw Error('素材を読み込んでいます。');
      const count=registerRoster(draft,gallery.data);if(count)index.foes=list.length;
      render();$('dialogError').textContent=count+'体を追加。能力は仮の値です。調整して反映してください。';
    });
    const root=$('record');
    if(zone){
      root.innerHTML='<h4>'+escapeHtml(map.metadata.name)+' の出現表</h4><p class="muted">「出現地域」で地図を囲んで割り当てます。地域指定のないマスでは default が標準になります。表がなければ基本の敵が出ます。</p>';
      if(!record)return;
      const entries=tables[record].entries;
      const foes=names(bestiary(draft));
      for(const [i,a] of entries.entries()){
        const choices=Object.hasOwn(foes,a.monster_id)?foes:{...foes,[a.monster_id]:'未登録 ・ '+a.monster_id};
        const r=document.createElement('div');r.className='weights';
        r.innerHTML=select('who_'+i,'敵',choices,a.monster_id)+num('weight_'+i,'重み',a.weight,Number.MAX_SAFE_INTEGER,1)+
          '<span class="good" id="chance_'+i+'"></span>'+btn('omit_'+i,'削除','small');root.append(r);
        $('who_'+i).onchange=e=>a.monster_id=e.target.value;
        $('weight_'+i).oninput=e=>{a.weight=e.target.valueAsNumber;probability()};
        $('omit_'+i).disabled=entries.length===1;
        on('omit_'+i,()=>{entries.splice(i,1);render()});
      }
      function probability(){
        const sum=entries.reduce((sum,a)=>sum+a.weight,0);
        entries.forEach((a,i)=>$('chance_'+i).textContent=(sum>0?(100*a.weight/sum).toFixed(1)+'%':'—'));
      }
      probability();root.insertAdjacentHTML('beforeend',btn('addRow','＋ 候補を増やす'));
      on('addRow',()=>{entries.push({monster_id:basicId,weight:1});render()});
    }else if(record){
      root.innerHTML=input('recName','名前',record.name);
      if(gallery.data&&(foe||key==='spells')){
        const options={'':'基本の描画'};
        for(const [id,item] of Object.entries(gallery.data.entries)){
          const group=gallery.data.sets[id.split(':')[0]];
          if(foe?group.kind==='monsters':group.kind==='effects'&&item.frames)options[id]=item.label+' ・ '+group.name;
        }
        root.insertAdjacentHTML('beforeend',select('recArt',foe?'戦闘画像':'演出',options,record.art||''));
        $('recArt').onchange=e=>{record.art=e.target.value;if(foe)previewBook()};
      }
      const fields=foe?[
        ['shape','姿',species],['hp','HP',99999,1],['attack','攻撃力'],['defense','守備力'],['exp','経験値'],['gold','獲得 G'],['resist','魔法耐性 %',100]
      ]:key==='gear'?[
        ['slot','種類',slots],['power','上昇値'],['price','販売価格 G']
      ]:[['kind','効果',world.growth?skillKinds:arts],['power','威力',99999,1],['mp','消費 MP',66,1],['level','習得レベル',30,1]];
      const area=document.createElement('div');area.className='pair';root.append(area);
      for(const [k,label,limit=99999,min=0] of fields){
        const id='rec_'+k;
        area.insertAdjacentHTML('beforeend',typeof limit==='object'?select(id,label,limit,record[k]):num(id,label,record[k],limit,min));
        $(id).oninput=e=>{
          record[k]=typeof limit==='object'?e.target.value:e.target.valueAsNumber;
          if(k==='shape')previewBook();
          if(k==='slot')for(const s of Object.keys(slots))if(book[s]===record.id&&record.slot!==s)book[s]='';
          if(key==='gear')initial();
          previewStats();
        };
      }
      $('recName').oninput=e=>{
        record.name=e.target.value;
        $('rec_'+active).textContent=(foe&&!active?'基本 ・ ':'')+(record.name||'未入力');
        if(key==='gear')initial();
      };
      if(foe){
        root.insertAdjacentHTML('beforeend','<div class="foePreview"><canvas id="foePreview"></canvas><small id="previewStats"></small></div>');
        previewBook=()=>gallery.battle($('foePreview'),map,record,map.cells[selected]);
        previewBook();previewStats();
      }else root.insertAdjacentHTML('beforeend','<p class="muted">'+(key==='gear'?'全店舗で販売します。宝箱にも入れられます。':world.growth?'習得者は「成長・戦闘方式」で指定します。毒・眠りの威力は持続手数（最大9）、蘇生は回復HPです。状態回復は威力によらず治します。':'攻撃魔法は魔法耐性に応じて威力が下がります。回復魔法は移動中にも使えます。')+'</p>');
    }
    if(record&&(!foe||active)){
      root.insertAdjacentHTML('beforeend',btn('dropRecord','この'+sections[key]+'を削除','small'));
      dialogAction('dropRecord',()=>{
        const used=zone?map.cells.some(c=>c.encounter_zone===record):
          foe?world.notes.some(n=>n.foe===record.id)||draft.maps.some(m=>Object.values(m.gameplay.encounter_tables||{}).some(t=>t.entries.some(a=>a.monster_id===record.id))):
          key==='gear'&&(world.notes.some(n=>n.gear===record.id)||[book.weapon,book.armor].includes(record.id));
        if(used)throw Error('使用中です。先に割り当てを変更してください。');
        if(zone)delete tables[record];else book[key].splice(active-Number(foe),1);
        index[key]=Math.max(0,active-1);render();
      });
    }
  }
  dialogAction('saveBook',()=>{
    validateBattle(draft);validateGrowth(draft);closeModal();
    change(()=>{
      world.enemy=enemy;world.combat=book;map.gameplay.encounter_tables=tables;
      // A suspended battle and inventory refer to the previous rules.
      resumable=null;
    },'戦闘データを反映しました。新しい条件で試し歩きできます。');
  });
  render();
}
on('combatBook',openBook);

function compareDialog(r,pass){
  const {i,goal}=r;
  modal('戦闘込みで経路比較 ・ '+coord(map.cells[i])+' → '+coord(map.cells[goal]),
    '<div id="trialOptions">'+row(num('tryLevel','レベル',world.level,30,1),
    select('tryStyle','戦い方',{blade:'通常攻撃のみ',magic:'攻撃魔法も使用',survive:'魔法と薬草で回復も行う'},'blade'))+
    gearFields(world.combat,world.combat,'try')+row(select('tryRuns','試行回数',{10:'10回',100:'100回',300:'300回'},'100'),
    check('tryPass','通行証あり',pass))+'</div><div id="trials"></div>'+
    '<small>どちらも作品の初期所持品で出発。赤い点は力尽きたマス。低消耗の道は通常攻撃での予想HP消費を基準に選び、両方の道を指定の戦い方で試します。到着時のHP・MPは生存者平均、戦闘数・報酬は全試行平均です。道中の買い物・宿・宝箱・地図移動は行いません。</small>');
  $('dialog').classList.add('wide');
  if(individual(world)){
    for(const key of ['tryLevel','tryweapon','tryarmor'])$(key).parentElement.hidden=true;
    $('trialOptions').insertAdjacentHTML('afterbegin','<small>個別方式 ・ 各自の開始レベル、HP・MP、装備を使います。到着時の値は前衛合計の平均です。</small>');
  }
  const root=$('trials');
  function run(){
    root.replaceChildren();$('dialogError').textContent='';
    try{
      const o={level:number('tryLevel'),weapon:value('tryweapon'),armor:value('tryarmor'),pass:$('tryPass').checked,style:value('tryStyle'),runs:Number(value('tryRuns'))};
      const comparisons=compareRoutes(world,map,r,o);
      if(!comparisons.length){root.textContent='この条件では道がつながっていません。';return}
      for(const [n,{path,result:t}] of comparisons.entries()){
        const card=document.createElement('section'),fail=t.danger[0];
        const name=n?'低消耗の道':'最短の道',pct=100*t.arrived/t.runs;
        card.innerHTML=stat(name,path.length-1+' 歩')+'<canvas aria-label="'+name+'"></canvas>'+
          '<div class="arrival">'+t.arrived+' / '+t.runs+' 到着　'+Number(pct.toFixed(1))+'%</div>'+
          '<progress value="'+t.arrived+'" max="'+t.runs+'"></progress>'+
          stat('到着時 HP ／ MP',t.arrived?t.hp.toFixed(1)+' ／ '+t.mp.toFixed(1):'—')+
          stat('戦闘回数',t.battles.toFixed(2)+' 回')+stat('経験値 ／ 獲得 G',t.exp.toFixed(1)+' ／ '+t.gold.toFixed(1))+
          (fail?btn('danger'+n,'最多失敗地点 '+coord(map.cells[fail.i])+' を編集 ・ '+fail.count+'回'):'<small>今回の試行では全員到着</small>');
        root.append(card);drawTrial(card.querySelector('canvas'),path,t.danger,n);
        if(fail)on('danger'+n,()=>{closeModal();setTool('select');switchMap(map,fail.i,'cell')});
      }
    }catch(e){$('dialogError').textContent=e.message}
  }
  $('trialOptions').onchange=run;run();
}
function drawTrial(canvas,path,danger,mode,region=map,marker=null){
  const {width:w,height:h}=region.size;
  let x=w,y=h,endX=0,endY=0;
  for(const i of path){
    const c=region.cells[i];x=Math.min(x,c.x);y=Math.min(y,c.y);endX=Math.max(endX,c.x);endY=Math.max(endY,c.y);
  }
  x=Math.max(0,x-2);y=Math.max(0,y-2);
  const cols=Math.min(w,endX+3)-x,rows=Math.min(h,endY+3)-y;
  const stride=Math.max(1,Math.ceil(Math.max(cols,rows)/60));
  const z=Math.min(52,Math.min(660/cols,360/rows));
  canvas.width=Math.ceil(cols*z);canvas.height=Math.ceil(rows*z);
  const g=canvas.getContext('2d'),pen=painter(g,region);
  for(let j=0;j<rows;j+=stride)for(let i=0;i<cols;i+=stride){
    g.save();g.translate(i*z,j*z);g.scale(z*stride/24,z*stride/24);const idx=(y+j)*w+x+i;
    drawGround(g,region,idx,pen);gallery.ornament(g,region,idx);g.restore();
  }
  const point=i=>[(region.cells[i].x-x+.5)*z,(region.cells[i].y-y+.5)*z];
  g.lineJoin=g.lineCap='round';g.beginPath();
  path.forEach((i,j)=>g[j?'lineTo':'moveTo'](...point(i)));
  g.strokeStyle='#10192b';g.lineWidth=Math.max(6,z*.36);g.stroke();
  g.strokeStyle=mode?'#73f4ce':'#ffdf72';g.lineWidth=Math.max(3,z*.20);g.stroke();
  const failed=new Set(danger.map(a=>a.i));
  for(const i of [path[0],path.at(-1),...failed]){
    g.beginPath();g.arc(...point(i),Math.max(4,z*.22),0,Math.PI*2);
    g.fillStyle=failed.has(i)?'#ff4a60':'white';g.fill();g.lineWidth=2;g.strokeStyle='#19222e';g.stroke();
  }
  if(marker!==null){
    g.beginPath();g.arc(...point(marker),Math.max(4,z*.24),0,Math.PI*2);
    g.fillStyle=failed.has(marker)?'#ff4a60':'#ffe376';g.fill();g.lineWidth=2;g.strokeStyle='#10222e';g.stroke();
  }
}


function journeyPlace(loc){
  const m=byId(world,loc.map);
  return m.metadata.name+' '+coord(m.cells[loc.i]);
}
function journeyEdit(loc){
  closeModal();setTool('select');switchMap(byId(world,loc.map),loc.i,'cell');
  if(innerWidth<861)$('center').scrollIntoView({block:'start'});
}
function adventureDialog(ending){
  if(!noDraft())return;
  const cat=adventureCatalog(world),saved=world.adventure;
  const chosen={map:idOf(map),i:selected};
  let pref={goals:cat.defaults,style:'survive',runs:100,services:true,finish:cat.defaults.length?cat.start:chosen},warning='';
  if(saved){
    try{
      if(!Array.isArray(saved.goals)||![1,10,100,300].includes(saved.runs)||typeof saved.services!=='boolean')throw Error();
      const o=adventureConfig(world,cat,saved);
      pref={goals:saved.goals,style:o.style,runs:o.runs,services:o.services,finish:saved.home?cat.start:o.finish};
    }catch{warning='保存した目標か到着地点が見つかりません。現在の条件を選び直してください。'}
  }
  const targetEnd=cat.goals.find(g=>g.kind==='ending'&&g.key===(ending??0));
  if(targetEnd&&(ending!==undefined||!saved)){
    pref.goals=[targetEnd.id];pref.finish=null;pref.runs=1;warning='';
  }
  const finishList={home:'開始マスに帰還',any:'達成した場所で終了',picked:'選択マス ・ '+journeyPlace(chosen)};
  if(pref.finish)finishList.saved='指定地点 ・ '+journeyPlace(pref.finish);
  const end=!pref.finish?'any':saved?.home||(!saved&&cat.defaults.length)?'home':'picked';
  const selectedEnd=end==='picked'&&pref.finish&&(chosen.map!==pref.finish.map||chosen.i!==pref.finish.i)?'saved':end;
  if(selectedEnd!=='saved')delete finishList.saved;
  const picked=new Set(pref.goals);
  const goals=cat.goals.map((g,i)=>'<label class="goalRow"><input type="checkbox" data-mission="'+i+'" '+(picked.has(g.id)?'checked':'')+'><span>'+
    escapeHtml(g.label)+'<small>'+goalKinds[g.kind]+(g.kind==='ending'?' ・ 1つずつ検証':' ・ '+escapeHtml(journeyPlace(g)))+'</small></span></label>').join('');
  modal('冒険全体の攻略検証','<div class="journeyGrid"><div id="journeyControls">'+
    '<small>出発　'+escapeHtml(journeyPlace(cat.start))+'</small><h4>達成条件 <span id="goalCount"></span></h4>'+
    '<div class="row"><button class="small" id="requiredOnly">依頼のみ</button><button class="small" id="allGoals">全部</button><button class="small" id="clearGoals">解除</button></div>'+
    '<div class="journeyGoals">'+(goals||'<small>仕掛けがない場合は、編集画面で選んだマスを到着地点にできます。</small>')+'</div>'+
    select('journeyEnd','到着地点',finishList,selectedEnd)+
    select('journeyStyle','戦い方',{survive:'攻撃・魔法・回復',magic:'攻撃・攻撃魔法',blade:'通常攻撃のみ'},pref.style)+
    select('journeyRuns','同じ手順の試行回数',{1:'1回（実際の初期値）',10:'10回',100:'100回',300:'300回'},String(pref.runs))+
    check('journeyServices','店・宿・治療を使ってよい',pref.services)+
    btn('journeyRun','検証を開始','main')+btn('journeySave','条件を作品に記録')+'<small id="savedGoals"></small></div>'+
    '<div id="journeyResult" aria-live="polite"></div></div>');
  $('dialog').classList.add('wide','journey');
  const root=$('journeyResult'),boxes=all('[data-mission]');
  let request=0,running=false;
  function settings(){
    const end=value('journeyEnd');
    return {goals:boxes.filter(b=>b.checked).map(b=>cat.goals[Number(b.dataset.mission)].id),
      finish:end==='home'?cat.start:end==='any'?null:end==='picked'?chosen:pref.finish,
      home:end==='home',style:value('journeyStyle'),runs:Number(value('journeyRuns')),services:$('journeyServices').checked};
  }
  function changed(){
    request++;running=false;$('journeyRun').textContent='検証を開始';
    $('savedGoals').textContent='';$('dialogError').textContent='';
    $('goalCount').textContent=boxes.filter(b=>b.checked).length+' 件';
    root.innerHTML='<p class="muted">選んだ目標をすべて達成して、指定地点まで生きて進める手順を探します。設定を確認して「検証を開始」を押してください。</p>';
  }
  $('journeyControls').onchange=e=>{
    const chosen=boxes.indexOf(e.target);
    if(chosen>=0&&e.target.checked&&cat.goals[chosen].kind==='ending'){
      boxes.forEach((b,i)=>{if(i!==chosen&&cat.goals[i].kind==='ending')b.checked=false});
      $('journeyEnd').value='any';
    }
    changed();
  };
  for(const id of ['requiredOnly','allGoals','clearGoals'])on(id,()=>{
    boxes.forEach((b,i)=>b.checked=id==='allGoals'&&cat.goals[i].kind!=='ending'||(id==='requiredOnly'&&cat.goals[i].kind==='paid'));changed();
  });
  dialogAction('journeySave',()=>{
    const options=settings();adventureConfig(world,cat,options);
    change(()=>world.adventure=options,'攻略検証の条件を作品に記録しました。');
    $('savedGoals').textContent=world.adventure===options?'作品に記録しました。「保存」で作品JSONに書き出せます。':'記録できませんでした。作品のサイズを確認してください。';
  });
  function run(){
    if(running){changed();root.textContent='検証を中止しました。';return}
    const token=++request,options=settings(),job=adventureWork(world,options);
    $('dialogError').textContent='';running=true;$('journeyRun').textContent='中止';
    root.textContent='攻略手順を探索中…';
    function pump(){
      if(token!==request||!$('dialog').open||!root.isConnected){job.return();return}
      try{
        const end=performance.now()+14;
        let progress;
        do{
          const r=job.next();
          if(r.done){
            running=false;$('journeyRun').textContent='もう一度検証';
            journeyResult(root,r.value,options);return;
          }
          progress=r.value;
        }while(performance.now()<end);
        root.textContent=progress.phase==='search'?'攻略手順を探索中　'+progress.count+' 状態':'行程を再試行中　'+progress.count+' / '+progress.total;
        setTimeout(pump,0);
      }catch(e){
        running=false;$('journeyRun').textContent='検証を開始';root.replaceChildren();
        const error=document.createElement('p');error.className='warn';error.textContent=e.message;root.append(error);
      }
    }
    setTimeout(pump,0);
  }
  on('journeyRun',run);
  changed();
  if(warning)root.textContent=warning;
  else if(cat.goals.length||chosen.map!==cat.start.map||chosen.i!==cat.start.i)run();
}
function journeyResult(root,r,settings){
  const ok=r.status==='success',a=r.summary;
  const title=ok?'攻略手順を確認':r.status==='limit'?'探索上限に到達 ・ 判定保留':'手順が見つかりません';
  root.innerHTML='<div class="journeyHeading"><strong class="'+(ok?'good':'warn')+'">'+title+'</strong><small>'+r.expanded+' 状態を探索</small></div>';
  if(a){
    const pct=Math.round(1000*a.arrived/a.attempted)/10;
    root.insertAdjacentHTML('beforeend','<div class="journeyHeading"><b id="journeyRate">'+a.arrived+' / '+a.attempted+' 回達成</b><strong>'+pct+'%</strong></div>'+
      '<progress value="'+a.arrived+'" max="'+a.attempted+'"></progress>'+
      '<small>達成時の平均　'+(individual(world)?'前衛合計 ':'')+'HP '+a.hp.toFixed(1)+'　MP '+a.mp.toFixed(1)+'　'+a.gold.toFixed(1)+' G　戦闘 '+a.battles.toFixed(1)+' 回</small>'+
      (r.truncated?'<p class="warn">処理上限に達したため、完了した試行のみ集計しました。</p>':''));
  }
  if(!ok)root.insertAdjacentHTML('beforeend','<p>今回の探索条件で確認できた範囲です。別の経路や戦術で達成できる可能性があります。</p>');
  if(r.issues.length){
    const box=document.createElement('div');box.className='journeyIssues';root.append(box);
    for(const q of r.issues){
      const b=document.createElement('button');b.className='full';
      b.textContent=q.reason+'　→ '+journeyPlace(q)+' を編集';b.onclick=()=>journeyEdit(q);box.append(b);
    }
  }
  if(r.first){
    const cases={'0':ok?'攻略手順 ・ 1回目':'探索した手順の一例'};
    for(const f of a?.failures||[])cases[f.trial]=f.reason+' ・ '+journeyPlace(f)+'　'+f.count+'件の例';
    root.insertAdjacentHTML('beforeend','<div class="journeyHeading"><h4 id="itinerary"></h4>'+
      '<button id="journeyDownload" class="small">検証結果を保存</button></div>'+
      (a?.failures.length?select('journeyCase','失敗した試行を調べる',cases,'0'):'')+
      '<div class="travelLog"><div id="journeyList"></div><div id="journeyPoint"></div></div>');
    let trial;
    function show(t){
      trial=t;$('itinerary').textContent=(t.problem?'途中経過':'達成した行程')+'　'+t.state.steps+' 歩 ・ 戦闘 '+t.battles+' 回';
      journeyTimeline(t,r);
    }
    show(r.first);
    if($('journeyCase'))$('journeyCase').onchange=()=>{
      try{show(replayAdventure(world,r,Number(value('journeyCase'))))}catch(e){$('dialogError').textContent=e.message}
    };
    on('journeyDownload',()=>{
      const log={format:'dq1editor-journey-report',version:1,title:world.title,settings,goals:r.options.goals,
        status:r.status,expanded:r.expanded,issues:r.issues,summary:r.summary,legs:r.legs,
        maps:world.maps.map(m=>({map:idOf(m),name:m.metadata.name,width:m.size.width})),
        trial:trial.trial+1,seed:trial.timeline[0].state.seed,timeline:trial.timeline.map(({state,...row})=>row)};
      download(world.title+'.journey.json',JSON.stringify(log,null,2));
    });
  }
  root.insertAdjacentHTML('beforeend','<small class="journeyNote">最短の道と消耗を抑えた道を候補に、実際の開始条件で手順を探索します。２回目以降は同じ行程で乱数の初期値を変えます。達成率はこの手順の結果です。</small>');
}
function journeyTimeline(trial,r){
  const rows=trial.timeline,list=$('journeyList'),view=$('journeyPoint');
  list.replaceChildren();
  const buttons=rows.map((entry,index)=>{
    const b=document.createElement('button');
    b.dataset.kind=entry.type;
    b.innerHTML='<small>'+String(index+1).padStart(2,'0')+'　'+escapeHtml(byId(world,entry.map).metadata.name)+' ・ '+entry.steps+' 歩</small>'+escapeHtml(entry.label);
    b.onclick=()=>pick(index);list.append(b);return b;
  });
  function pick(i){
    const e=rows[i],s=e.state,leg=r.legs[e.leg];
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    const b=buttons[i];
    if(b.offsetTop<list.scrollTop||b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=b.offsetTop-list.clientHeight/3;
    const currentMap=byId(world,e.map);
    const here=leg?.map===e.map&&leg.path.includes(e.i)&&e.type!=='warp';
    const path=here?leg.path.slice(0,leg.path.indexOf(e.i)+1):[e.i];
    const stateText=s.units?teamUnits(s).map(t=>unitName(world,t.id)+' Lv.'+t.level+' HP '+t.hp+'/'+unitStats(world,t).hp+' MP '+t.mp+'/'+unitStats(world,t).mp).join(' ／ ')+'　'+s.gold+' G':'Lv.'+s.level+'　HP '+s.hp+' / '+maxHP(s.level)+'　MP '+s.mp+' / '+maxMP(s.level)+'　'+s.gold+' G';
    view.innerHTML='<div class="journeyHeading"><button class="small" id="prevStop" aria-label="前の場面">←</button><b>'+escapeHtml(journeyPlace(e))+'</b><button class="small" id="nextStop" aria-label="次の場面">→</button></div>'+
      '<canvas id="journeyMap" aria-label="この場面までの移動"></canvas><strong>'+escapeHtml(e.label)+'</strong>'+
      (e.detail?'<small>'+escapeHtml(e.detail)+'</small>':'')+'<p>'+escapeHtml(stateText)+'</p>'+
      '<small>装備　'+escapeHtml([e.weapon,e.armor].filter(Boolean).join(' ・ ')||'なし')+'</small>'+
      '<small>所持　'+escapeHtml(goodsSummary(world,s.items)||'なし')+'</small>'+
      '<small>記録　依頼 '+s.paid.length+'　強敵 '+s.won.length+'　宝箱 '+s.opened.length+'</small>'+
      (s.flags.length?'<small>フラグ　'+escapeHtml(s.flags.join(' ・ '))+'</small>':'')+
      btn('journeyPlay',s.hp?'この場面から試し歩き':'直前の場面から試し歩き','main')+btn('journeyEdit','このマスを編集');
    drawTrial($('journeyMap'),path,e.type==='failed'?[{i:e.i}]:[],1,currentMap,e.i);
    $('prevStop').disabled=i===0;$('nextStop').disabled=i===rows.length-1;
    on('prevStop',()=>pick(i-1));on('nextStop',()=>pick(i+1));
    on('journeyEdit',()=>journeyEdit(e));
    on('journeyPlay',()=>{
      if(resumable&&!confirm('中断中の試し歩きを終了し、検証した場面から始めますか？'))return;
      const snap=s.hp?s:rows[i-1].state;
      closeModal();startPlay(undefined,undefined,false,snap);
      if(innerWidth<861)$('center').scrollIntoView({block:'start'});
    });
  }
  pick(trial.problem?rows.length-1:Math.max(0,rows.findIndex(x=>x.type==='fight')));
}

function chooseArtwork(){
  if(!noDraft()||playing)return;
  if(!gallery.data){
    message('素材の一覧を準備中です。');
    gallery.load().then(chooseArtwork).catch(warn);return;
  }
  const lib=gallery.data,c=map.cells[selected],place=map.metadata.name+' '+coord(c);
  modal('素材を使う　'+escapeHtml(place),'<div id="studioGallery">'+
    '<div class="artRow"><select id="artKind" aria-label="種類"></select><select id="artSets" aria-label="セット"></select><input id="artFind" type="search" placeholder="名前・IDで検索" aria-label="素材検索"></div>'+
    '<div class="row artPages"><span id="artPage"></span><button id="artPrev">前へ</button><button id="artNext">次へ</button>'+
    '<span class="muted">'+lib.count+' コレクション</span><button id="autoTheme">'+(map.studioArt?.theme?'一括着せ替えを解除':'地形・仕掛けをまとめて着せ替え')+'</button></div>'+
    '<div id="artGrid"></div><small id="artDetail"></small>'+
    '<div class="artRow"><select id="artTarget" aria-label="使い道"></select><select id="artBind" aria-label="割り当て先"></select><span id="artLabel"></span></div>'+
    '<div class="row"><button id="artApply" class="main">選んだ絵を反映</button><button id="artBrush">ドラッグで塗る</button><button id="artRemove">指定を解除</button><small>地面や重ね絵を変えても通行・仕掛けは維持します。</small></div></div>');
  $('dialog').classList.add('wide');
  const dest=(target,id,set=false)=>{
    if(target==='hero')return [world,'heroArt'];
    if(target==='badge')return [world,'badge'];
    if(target==='foe')return [id===basicId?world.enemy:world.combat.foes.find(f=>f.id===id),'art'];
    if(target==='spell')return [world.combat.spells.find(f=>f.id===id),'art'];
    if(set)map.studioArt??={};
    const data=map.studioArt||{};
    if(target==='backdrop')return [data,'backdrop'];
    if(set)data[target]??={};
    return [data[target],target==='terrain'?c.terrain:selected];
  };
  browseArt(gallery,{root:$('studioGallery'),event:c.event,foes:names(bestiary(world)),spells:names(world.combat.spells),
    foe:note(world,map,selected)?.foe,
    current(target,id){const [obj,k]=dest(target,id);return obj?.[k]},
    paint(layer,key){
      closeModal();setTool('paint');artBrush={layer,key};toolbar();
      message(lib.entries[key].label+' をドラッグで配置。通行と仕掛けは変わりません。右クリックか選択で終了。');
    },
    set(target,id,key){
      closeModal();
      change(()=>{
        const [obj,k]=dest(target,id,true);
        if(key)obj[k]=key;else delete obj[k];
        if(target==='foe'||target==='spell')resumable=null;
      },key?'素材を反映しました。'+lib.entries[key].label:'素材の指定を解除しました。');
    }});
  on('autoTheme',()=>{
    closeModal();change(()=>{map.studioArt??={};map.studioArt.theme=!map.studioArt.theme},'地形と仕掛けの表示を変更しました。個別指定を優先します。');
  });
}
on('gallery',chooseArtwork);
function recordsEditor(kind){
  if(playing||!noDraft())return;
  editRecords(world,kind,$('dialog'),gallery,entries=>{
    writeProject({...world,[kind]:entries});closeModal();
    change(()=>{world[kind]=entries;resumable=null},'作品データに反映しました。');
  });
}
on('growthBook',()=>{
  if(playing||!noDraft())return;
  editGrowth(world,$('dialog'),draft=>{
    writeProject(draft);closeModal();
    change(()=>{
      world.growth=draft.growth;world.combat=draft.combat;world.enemy=draft.enemy;
      if(draft.members)world.members=draft.members;
      resumable=null;
    },individual(draft)?'個別方式を反映しました。試し歩きで各人物の能力を確認できます。':'共有方式に戻しました。個別設定は保存されています。');
  });
});
on('partyBook',()=>recordsEditor('members'));
on('goodsBook',()=>recordsEditor('goods'));
function openFormation(){
  if(walking)return;
  const list=partyMembers(world,playing);
  modal('隊列変更','<p>主人公と先頭の3人が同行します。戦闘中は各自の特技を1回ずつ使えます。</p>'+list.map((a,i)=>
    '<div class="formation"><canvas id="portrait'+i+'" width="48" height="48"></canvas><div><strong>'+
    escapeHtml(a.name)+'</strong><small>'+(i<3?'同行 '+(i+1):'控え')+'　攻撃 +'+a.attack+'　守備 +'+a.defense+
    '</small></div><button id="advance'+i+'" '+(i?'':'disabled')+'>先頭へ</button></div>').join(''));
  list.forEach((a,i)=>{
    gallery.draw($('portrait'+i).getContext('2d'),memberArt(a.look),0,0,48,48);
    on('advance'+i,()=>{closeModal();playAction(()=>swapParty(world,playing,i,0))});
  });
}
function openScenario(here=false){
  if(playing||!noDraft())return;
  editScenario(world,map,selected,$('dialog'),here,(scenario,title,test)=>{
    const draft={...world,title,scenario};
    writeProject(draft);
    if(test){storyGate(draft);begin(draft)}
    closeModal();
    change(()=>{world.scenario=scenario;world.title=title;resumable=null},'物語を反映しました。試し歩きでイベントと分岐を確認できます。');
    if(typeof test==='object')adventureDialog(test.ending);
    else if(test){startPlay();if(scenario.cover)cover()}
  },gallery);
}
on('storyEditor',()=>openScenario());
on('postDemo',()=>{if(noDraft())replaceProject(postmark())});
const isPost=()=>world.story?.id==='postmark'&&!!world.story.points;
function poseFor(name,ms){
  pose=name;clearTimeout(poseTimer);
  poseTimer=setTimeout(()=>{pose='';schedule()},ms);
}
async function walkTo(i){
  if(!playing||walking||sceneBusy||playing.battle||playing.dialog||!playing.hp)return;
  const s=playing,path=route(map,s.i,i,hasPass(s));
  if(!world.scenario||path.length<=1||matchMedia('(prefers-reduced-motion: reduce)').matches){
    playAction(()=>travel(world,s,i));return;
  }
  walking=true;document.body.classList.add('walking');
  rewind.push(structuredClone(s));if(rewind.length>80)rewind.shift();
  const before=rewind.at(-1);
  try{
    pose='walk';clearTimeout(poseTimer);
    let stopped=false;
    for(const j of path.slice(1)){
      if(!step(world,s,j)){stopped=true;break}
      draw();centerOn(j);
      await new Promise(done=>setTimeout(done,Math.min(90,1550/path.length)));
    }
    if(!stopped&&!s.battle&&s.hp)travel(world,s,i);
    poseFor(s.items.length!==before.items.length?'item':'',450);
    renderPlay();
    if(before.map!==s.map&&!matchMedia('(prefers-reduced-motion: reduce)').matches)field.animate([{opacity:.25},{opacity:1}],{duration:220});
  }finally{walking=false;document.body.classList.remove('walking')}
}
function playEffect(key){
  if(playing.battle)return gallery.effect(key,$('battleStage'));
  const cv=gallery.effect(key,$('center'));if(!cv)return;
  const a=$('center').getBoundingClientRect(),b=field.getBoundingClientRect(),c=map.cells[playing.i];
  cv.style.left=b.x-a.x+(c.x-baseX+.5)*scale+'px';cv.style.top=b.y-a.y+(c.y-baseY+.35)*scale+'px';
  cv.style.width=Math.min(160,2.4*scale)+'px';
}
function storyPanel(state,goal){
  const s=playing,box=document.createElement('section');
  box.className='delivery';
  const phase=state?(state.reply?'復路':state.letter?'往路':'集荷'):'';
  box.innerHTML='<div class="missionHead">'+studioIcon(state?'mail':'start')+'<strong>次の目的</strong>'+(state?'<span>午前 5:59　'+phase+'</span>':'')+'</div><h3>'+escapeHtml(goal.name)+'</h3>';
  if(!s.battle&&s.hp&&!s.dialog){
    const at=key=>world.story?.points?.[key]?.[1];
    const dest=storyDirection(world,s,goal),cell=map.cells[dest];
    guidance=dest;
    const event=eventAt(map,s,dest),next=event?eventTitle(event):cell?coord(cell):'';
    const add=(id,label,action,main=false)=>{
      const b=document.createElement('button');b.className=main?'full main':'full';b.id=id;b.textContent=label;
      if(main){
        b.textContent=label.replace(/^▶\s*/,'');
        b.insertAdjacentHTML('beforeend','<span aria-hidden="true">→</span>');
      }
      b.onclick=action;box.append(b);
    };
    const hint=text=>{const small=document.createElement('small');small.textContent=text;box.append(small)};
    if(!state){
      if(dest>=0)add('nextPost','▶　'+next+'へ',()=>walkTo(dest),true);
      else if(goal.target)hint('今の位置と持ち物では目的地への経路がありません。');
      return box;
    }
    const east=state.letter&&!state.reply;
    const via=at('toll'),x=map.cells[s.i].x;
    const cross=dest>=0&&s.map==='pass'&&map.cells[via]?.event?.type==='boss'&&(east?x<9:x>11);
    const clinic=at('clinic'),needRest=s.units?needsRecovery(world,s):s.hp<maxHP(s.level)||s.mp<maxMP(s.level);
    const recover=s.map==='vault'&&needRest&&map.cells[clinic]?.event?.type==='healer'&&
      (s.i===clinic||east&&map.cells[s.i].y>=8||east&&x<11||!east&&x>=11&&map.cells[s.i].y<=9);
    if(cross){
      guidance=via;
      add('nextPost',state.bridge?'北の橋を渡る':'北の橋へ ・ 切符食いと戦う',()=>walkTo(via),true);
      add('marsh','南の毒沼を通る ・ 1歩 −2 HP',()=>walkTo(dest));
    }else if(recover){
      guidance=clinic;
      add('nextPost',s.i===clinic?'無料で HP・MP を全回復':'治療所へ寄る ・ 無料',()=>s.i===clinic?playAction(()=>act(world,s),motionKey('heal')):walkTo(clinic),true);
      if(dest>=0)add('skipRest',next+'へ直行',()=>walkTo(dest));
    }else if(dest>=0){
      add('nextPost','▶　'+next+'へ',()=>walkTo(dest),true);
    }
    if(s.map==='pass'&&!state.flute){
      add('lost','北の森の宝箱を探す',()=>walkTo(at('flute')));
    }
    if(s.map==='platform'&&state.flute&&!state.ticket){
      add('giveFlute','ルイに銀の笛を返す',()=>walkTo(at('boy')));
    }
    if(s.owned.includes('coat')&&s.armor!=='coat'&&!s.units?.some(t=>t.armor==='coat')){
      add('putCoat','夜行の外套を着る ・ 守備 +4',()=>playAction(()=>equip(world,s,'coat','armor')));
    }
    if(s.map==='vault'&&east&&!s.owned.includes('coat')){
      const chest=map.cells.findIndex(c=>c.event?.type==='chest');
      if(chest>=0)add('findCoat','寄り道 ・ 地下道の宝箱へ',()=>walkTo(chest));
    }
    if(state.ticket)hint('ホーム入場券を預かっています。');
    else if(state.flute)hint('銀の笛を町のルイに返せます。');
    else if(s.map==='platform')hint('南西にいるルイが探し物をしています。');
    if(s.map==='clock'&&!state.reply)hint(s.units?'巨人には魔法が有効です。回復役のMPを残しておきましょう。':'巨人には魔法が有効です。薬草を使う間は反撃されません。');
  }
  return box;
}
function showStory(){
  const s=playing,state=isPost()?mailState(world,s):null,game=$('game'),ending=storyEnd(world,s);
  const line=s.message,goal=storyGoal(world,s);
  if(!s.battle&&!s.dialog&&s.hp){
    const info=goal&&world.scenario.guide?storyPanel(state,goal):null;
    if(info)game.prepend(info);
    if(state&&info){
      if(line==='話を終えました。'&&state.stamp)message('青い封筒に、'+state.stamp+'を押した。時計塔へは町の東から峠を越えていく。');
      if(line==='すでに倒した。'&&state.bridge&&s.map==='pass')message('北の橋に、切符食いの姿はもうない。');
      if(line==='足元を調べられます。'&&map.cells[s.i].event?.type==='healer')message('治療師「ここで休んでいって。お代はいりません」');
      if(map.cells[s.i].event?.type==='healer')$('useHere').hidden=true;
      if(['shop','inn'].includes(map.cells[s.i].event?.type)){
        const purchases=[$('useHere'),...game.querySelectorAll('[id^="buy_"]')].filter(Boolean);
        const legend=game.querySelector('h4');
        info.after(...purchases);
        if(legend?.textContent==='買って装備')legend.remove();
      }
      if(!ending&&s.map==='vault'&&s.i===world.story.points.clinic?.[1]&&(s.units?needsRecovery(world,s):s.hp<maxHP(s.level)))message('治療師「時の流れが細いわ。ここで休んでいって。お代はいりません」');
    }
  }
  $('right').scrollTop=0;
  if(ending&&!$('dialog').open)epilogue(ending,state);

}
const storyText=v=>escapeHtml(v).replaceAll('\n','<br>');
function cover(){
  const dialog=$('dialog'),sc=world.scenario;
  if(dialog.open)return;
  dialog.className='bookCover';
  $('dialogBody').innerHTML='<canvas id="mailSky" width="640" height="480"></canvas>'+
    '<div class="letterSheet">'+(isPost()?'<div class="postSeal">始発の町<br>05 ∙ 59</div>':'')+'<span class="folio">'+escapeHtml(sc.kicker)+'</span>'+
    '<h1>'+escapeHtml(world.title)+'</h1><p>'+storyText(sc.tagline)+'</p>'+
    '<button id="depart">'+escapeHtml(sc.startText||'冒険を始める')+'　→</button><small>地図を押して移動　／　矢印キーで移動・Enterで調べる</small></div>';
  const sky=$('mailSky');
  if(sc.sky==='harbor')harborSky(sky);
  else {
    const key=skyKey(sc.sky),im=gallery.imageOf(key);
    const show=()=>gallery.draw(sky.getContext('2d'),key,0,0,640,480);
    if(!show())im?.addEventListener('load',show,{once:true});
  }
  dialog.showModal();
  on('depart',closeModal);
  if(records?.list().some(Boolean)){
    $('depart').insertAdjacentHTML('afterend','<button id="continueStory">続きから</button>');
    on('continueStory',()=>recordsDialog(true));
  }
}
function epilogue(end,state){
  const dialog=$('dialog');
  dialog.className='bookCover ending';
  const stamp=!state?'':state.stamp==='つばめの消印'?'封筒のつばめが、父の字の横に写っていた。':state.stamp==='汽車の消印'?'父の返事には、消印の汽車の先まで、鉛筆で線路が描き足してあった。':'ニナは返事を一度だけ読んだ。';
  const art=end.scene==='plain'?'':'<canvas id="departure" width="300" height="65"></canvas>';
  $('dialogBody').innerHTML='<div class="letterSheet">'+art+(state?'<div class="postSeal">配達済<br>06 ∙ 00</div>':'')+
    '<span class="folio">終章　 /　'+escapeHtml(end.name)+'</span><h1>'+escapeHtml(end.title)+'</h1>'+
    '<p>'+(stamp?stamp+'<br>':'')+storyText(end.text).replaceAll('<br><br>','</p><p>')+'</p>'+
    '<small>'+playing.steps+' 歩　／　'+(state?'配達完了　／　':'')+'おわり</small><button id="finishMail">'+(embedded?world.scenario.cover?'表紙に戻る':'もう一度遊ぶ':'編集に戻る')+'</button></div>';
  dialog.showModal();
  if(art)departure($('departure'),end.scene==='platform');
  on('finishMail',()=>{closeModal();if(embedded){startPlay();if(world.scenario.cover)cover()}else leavePlay()});
}
$('dialog').addEventListener('close',()=>{if(!$('dialog').open)$('dialog').classList.remove('bookCover','ending')});
$('dialog').addEventListener('cancel',e=>{if($('dialog').classList.contains('ending'))e.preventDefault()});
setInterval(()=>{
  if(!document.hidden&&!walking&&map.studioArt&&!$('dialog').open&&!playing?.battle&&scale>=10&&$('workspace').hidden)schedule();
},150);
setupWorkbench();
if(!embedded)setupWorkspace({
  payload:workData, media:gallery.data?.media,
  canSwitch:()=>!playing&&!stroke&&!loading&&!$('dialog').open&&noDraft(),
  current:()=>map,selection:()=>selected,backdrop:studioBackdrop,
  refresh:()=>{layout();schedule()},
  apply:(domain,source,add)=>{
    const result=applyWorkspaceMap(world,map,domain,source,add);
    const old=checkpoint();
    world=result.project;map=result.map;
    if(add)selected=spawn(map);
    linkFrom=pickRoute=resumable=null;zoom=0;tab='route';setTool('select');setDock('project');
    commit(old,add?'地図を追加しました。':'地図を作品に反映しました。元に戻す操作で変更を取り消せます。');
  }
});
boot();

function stationTrack(g,w){
  const r=(x,y,a,b,color)=>{g.fillStyle=color;g.fillRect(x,y,a,b)};
  r(0,0,w,24,'#504942');
  for(let x=0;x<w;x+=12){
    r(x,1,11,3,'#c0ad88');r(x,4,11,1,'#92744b');
    r(x+3,6,6,17,'#2b262a');r(x+3,6,5,16,'#80533c');r(x+3,7,1,15,'#976849');
  }
  for(const y of [9,17]){
    r(0,y,w,4,'#1b2331');r(0,y,w,2,'#959daf');r(0,y,w,1,'#dce0d7');
  }
}
// One action at a time. The sender waves, the passenger boards, then the train leaves.
function departure(canvas,ticket){
  const g=canvas.getContext('2d'),start=performance.now();
  const father=artKey('mage','mage_down_0'),nina=artKey('villager-female','villager_female_down_0');
  const actor=artKey('hero','hero_right_0'),floor=artKey('castle','stone_floor');
  const skip=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
  for(const key of [father,nina,actor,floor])gallery.imageOf(key);
  function frame(now){
    if(!canvas.closest('dialog[open]'))return;
    const t=skip?1750:now-start;
    r(0,0,300,65,'#907956');
    for(let x=0;x<300;x+=20)for(const y of [0,20])gallery.draw(g,floor,x,y,20,20);
    g.save();g.translate(0,41);stationTrack(g,300);g.restore();
    const approach=Math.max(0,1-t/1000);
    gallery.draw(g,actor,76,9,23,23);
    if(ticket)gallery.draw(g,father,114-Math.round(approach*98),9,23,23);
    const board=Math.min(1,Math.max(0,(t-1700)/900));
    if(board<1)gallery.draw(g,nina,141,9+Math.round(25*board),23,23);
    const run=Math.max(0,(t-2950)/1000);
    const off=Math.floor(62*run*run);
    for(let x=-13+off;x<300;x+=91){
      r(x,43,90,20,'#172933');r(x+1,44,86,13,'#356162');r(x+1,55,86,2,'#f5cd71');
      for(let j=0;j<5;j++){
        r(x+5+j*17,46,12,7,'#132532');r(x+6+j*17,46,10,6,'#ffe6a1');
      }
      r(x+1,37,87,7,'#37434c');r(x+2,36,85,5,'#7a8585');r(x+3,36,83,1,'#d3c5a2');
      r(x+4,59,80,2,'#556168');
    }
    if(t<6500)requestAnimationFrame(frame);
  }
  if(skip){Promise.allSettled([father,nina,actor,floor].map(k=>gallery.imageOf(k)?.decode())).then(()=>frame(start));return}
  requestAnimationFrame(frame);
}
