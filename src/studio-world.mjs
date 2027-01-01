import {validateAnimationDefinitions,resolveAnimationFrame} from './tileset-animation.mjs';
import { validateGrowth } from './studio-growth.mjs';
import { validateGoods } from './studio-goods.mjs';
import { validateMembers } from './studio-party.mjs';
import { validateScenario,postScenario } from './studio-story.mjs';
import {checkLooks} from './studio-library.mjs';
import { battleBook, validateBattle, validateTables, bestiary } from './studio-combat.mjs';
import { checkTree, unseenNodes } from './studio-logic.mjs';
import { assertUnifiedMap, migrateGameplayMap } from './unified-map.mjs';

export const materials = {
  grass:['草原',0,true,'g'], forest:['森',1,true,'f'], desert:['砂地',2,true,'d'],
  mountain:['山',3,false,'m'], water:['水辺',4,false,'w'], swamp:['毒沼',5,true,'s'],
  bridge:['橋',6,true,'b'], floor:['道・床',12,true,'p'], wall:['壁',18,false,'z'],
  town:['町',8,true,'t'], castle:['城',9,true,'c'], cave:['洞窟',10,true,'v'],
  stairs:['階段',13,true,'a'], barrier:['結界',11,false,'r']
};
export const eventNames={npc:'人物',chest:'宝箱',sign:'看板',door:'関所',stairs:'階段',warp:'出入口',inn:'宿屋',healer:'治療',shop:'道具屋',boss:'強敵',quest_flag:'フラグ'};
export const facingNames={S:'南',W:'西',E:'東',N:'北'};
export const types={overworld:'フィールド',town:'町',dungeon:'洞窟',castle:'城',interior:'室内'};
export const portal=e=>['stairs','warp'].includes(e?.type);
export const idOf=m=>m.metadata.map_id;
export const byId=(p,id)=>p.maps.find(m=>idOf(m)===id);
export const indexAt=(m,x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<m.size.width&&y<m.size.height?y*m.size.width+x:-1;
export const spawn=m=>indexAt(m,m.gameplay.start_position.x,m.gameplay.start_position.y);
export const at=(m,i)=>m.cells[i];
export const cost=c=>c.damage_per_step??0;
export const openCell=(c,pass)=>!!c?.passable&&(c.event?.type!=='door'||pass);
export const maxCells=131072;
export const fileCap=24*1024*1024;
export const passItem='通行証';
export function setGround(c,terrain) {
  const [,tile_id,passable]=materials[terrain];
  Object.assign(c,{terrain,tile_id,passable,damage_per_step:terrain==='swamp'?2:0});
}
export function newMap(id,name,type,width=23,height=15) {
  sizeCheck(width,height);
  const m=migrateGameplayMap({map_id:id,name,type,width,height,cells:[],tileset:'assets/tilesets/overworld/manifest.json',encounter_enabled:false,default_encounter_rate:8});
  m.visual.cell_resolution=24;
  m.gameplay.start_position={x:Math.floor(width/2),y:Math.floor(height/2),facing:'S'};
  for(const c of m.cells) setGround(c,['castle','interior','dungeon'].includes(type)?'floor':'grass');
  return m;
}
export function project(m){
  return {format:'dq1editor-studio',version:1,title:m.metadata.name,entry:idOf(m),maps:[m],notes:[],images:[],routes:[],
    combat:battleBook(),enemy:{name:'霧の獣',hp:18,attack:6,defense:2,exp:8,gold:6},level:1};
}
export function note(p,m,i){
  return p.notes.find(n=>n.map===idOf(m)&&n.i===i);
}
export function putEvent(p,m,i,event,data={}){
  const c=m.cells[i];
  p.notes=p.notes.filter(n=>n.map!==idOf(m)||n.i!==i);
  if(!event){delete c.event;return}
  c.event=event;
  p.notes.push({...data,map:idOf(m),i});
}
export function pair(p,m,i,n,j){
  if((m===n&&i===j)||!m.cells[i]?.passable||!n.cells[j]?.passable)throw Error('別々の歩けるマスを選んでください。');
  if(m.cells[i].event||n.cells[j].event)throw Error('すでに仕掛けがあります。空いているマスを選んでください。');
  for(const [a,b,x,y] of [[m,n,i,j],[n,m,j,i]]){
    const dest=b.cells[y];
    putEvent(p,a,x,{type:'warp',to_map:idOf(b),to_x:dest.x,to_y:dest.y});
  }
}
export function target(p,e){
  const m=byId(p,e.to_map);
  if(!m)return null;
  const i=indexAt(m,e.to_x,e.to_y);
  return m.cells[i]?.passable?{m,i}:null;
}
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
function sizeCheck(w,h){
  if(!integer(w,1,256)||!integer(h,1,256))throw Error('地図の幅と高さは1〜256の整数です。');
}
function must(b,s){if(!b)throw Error(s)}
function verifyEvent(e){
  if(e==null)return;
  must(Object.hasOwn(eventNames,e.type),'未対応の仕掛けです。');
  if(portal(e))must(typeof e.to_map==='string'&&integer(e.to_x,0,255)&&integer(e.to_y,0,255),'移動先の設定が不正です。');
  for(const k of ['price','gold'])if(e[k]!=null)must(integer(e[k],0,999999999),'金額が不正です。');
  for(const k of ['npc_id','text_id','item_id','flag_id','battle_id','shop_id','caption'])if(e[k]!=null)must(typeof e[k]==='string','仕掛けの識別名が不正です。');
}
// Each painted cell points to a logical tile. PNGs and animation frames are shared.
export function studioTileImage(m,i,elapsed=0){
  const t=m.studioTiles,id=t?.cells[i];
  if(id==null||m.cells[i].tile_id!==id)return;
  const animation=t.animations[id];
  return t.images[animation?resolveAnimationFrame(animation,elapsed):id];
}
export function checkMap(input){
  const w=input?.size?.width??input?.width,h=input?.size?.height??input?.height;
  sizeCheck(w,h);
  must(input.cells?.length===w*h,'マスの数が地図の寸法と一致しません。');
  const m=input.format!=null?assertUnifiedMap(input):migrateGameplayMap(input);
  must(idOf(m).trim()&&spawn(m)!==-1&&Object.hasOwn(facingNames,m.gameplay.start_position.facing),'地図名または開始位置が不正です。');
  for(const a of [m.cells,m.visual.cells]) a.sort((a,b)=>a.y-b.y||a.x-b.x);
  for(const c of m.cells){
    must(Object.hasOwn(materials,c.terrain)&&c.tile_id>=0&&integer(cost(c),0,999999999)&&integer(c.encounter_rate??0,0,255),'地形、ダメージ、遭遇率を確認してください。');
    must(c.encounter_zone==null||typeof c.encounter_zone==='string','出現地域名が不正です。');
    verifyEvent(c.event);
  }
  must(integer(m.gameplay.default_encounter_rate??0,0,255),'敵の出やすさが範囲外です。');
  if(m.studioTiles!=null){
    const t=m.studioTiles;
    const dict=o=>o&&typeof o==='object'&&!Array.isArray(o);
    const key=k=>integer(Number(k),0,Number.MAX_SAFE_INTEGER)&&String(Number(k))===k;
    must(dict(t)&&dict(t.cells)&&dict(t.images)&&dict(t.animations)&&
      Object.entries(t.images).every(([k,png])=>key(k)&&typeof png==='string'&&/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(png))&&
      Object.entries(t.cells).every(([k,id])=>key(k)&&Number(k)<w*h&&Number.isSafeInteger(id)&&Object.hasOwn(t.images,id))&&
      !validateAnimationDefinitions(Object.values(t.animations),Object.keys(t.images).map(Number)).length&&
      Object.entries(t.animations).every(([k,a])=>key(k)&&a.frames[0]===Number(k)),'部品の画像または配置が不正です。');
  }
  validateTables(m);
  return m;
}
export function readProject(input){
  if(input?.format!=='dq1editor-studio')return project(checkMap(input));
  const p=input;
  must(p.version===1&&typeof p.title==='string'&&Array.isArray(p.maps)&&p.maps.length&&p.maps.length<=64,'未対応のプロジェクトです。');
  let count=0;
  for(const m of p.maps){
    must((count+=m.cells.length)<=maxCells&&m.format==='dq1editor-map','地図の形式か合計マス数を確認してください。');
    checkMap(m);
  }
  must(new Set(p.maps.map(idOf)).size===p.maps.length&&byId(p,p.entry),'地図IDの重複または開始地図が不正です。');
  const validPoint=n=>integer(n.i,0,(byId(p,n.map)?.cells.length??0)-1);
  for(const key of ['notes','images','routes'])must(Array.isArray(p[key]),'設定一覧が不正です。');
  for(const n of p.notes)must(validPoint(n)&&integer(n.reward??0,0,999999999)&&['text','need','give','after'].every(k=>typeof (n[k]??'')==='string'),'仕掛けの補足設定を確認してください。');
  for(const n of p.notes)if(n.tree!=null)checkTree(n.tree);
  for(const a of p.images)must((a.all?Object.hasOwn(materials,a.terrain):validPoint(a))&&typeof a.png==='string'&&/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(a.png)&&a.png.length<65536,'画像設定が不正です。');
  for(const r of p.routes)must(validPoint(r)&&validPoint({map:r.map,i:r.goal})&&typeof r.gate==='boolean','検査区間が不正です。');
  must(integer(p.level,1,30)&&typeof p.enemy?.name==='string'&&['attack','defense','hp','gold','exp'].every(k=>integer(p.enemy[k],k==='hp'?1:0,99999)),'戦闘設定が不正です。');
  if(p.combat===undefined)p.combat=battleBook();
  validateBattle(p);checkLooks(p);
  if(p.scenario===undefined&&p.story?.id==='postmark'&&p.story.points)p.scenario=postScenario(p);
  validateGoods(p);validateMembers(p);validateGrowth(p);validateScenario(p.scenario);
  return p;
}
export function writeProject(p){
  const s=JSON.stringify(p);
  if(new TextEncoder().encode(s).length>fileCap)throw Error('プロジェクトが24MBを超えています。個別に地図を保存してください。');
  return s;
}
// All routes and play movement share a four-neighbour, unit-cost grid.
// Among equal-length alternatives prefer roads, then ordinary tiles.
export function route(m,from,to,pass){
  const a=m.cells,w=m.size.width;
  if(!openCell(a[from],pass)||!openCell(a[to],pass))return [];
  const dist=new Int32Array(a.length).fill(-1),q=[to],offset=[-w,1,w,-1];
  dist[to]=0;
  const near=i=>offset.map(o=>i+o).filter(j=>a[j]&&Math.abs(a[i].x-a[j].x)+Math.abs(a[i].y-a[j].y)===1);
  for(let h=0;h<q.length&&dist[from]<0;h++){
    for(const j of near(q[h]))if(dist[j]<0&&openCell(a[j],pass)){
      dist[j]=dist[q[h]]+1;q.push(j);
    }
  }
  if(dist[from]<0)return [];
  const path=[from];
  while(from!==to){
    const next=near(from).filter(i=>dist[i]===dist[from]-1);
    from=next.find(i=>['floor','bridge'].includes(a[i].terrain))??next[0];path.push(from);
  }
  return path;
}
export function audit(p){
  // Optimistic reachability: a pass can be collected from any reachable giver.
  const issues=[],seen=new Map(p.maps.map(m=>[m,new Set()])),gates=[],q=[];
  let pass=false;
  const report=(m,i,text)=>issues.push({m,i,text});
  function add(m,i){
    const c=m?.cells[i];
    if(!c?.passable||seen.get(m).has(i))return;
    if(!pass&&c.event?.type==='door'){gates.push([m,i]);return}
    seen.get(m).add(i);q.push([m,i]);
  }
  const entry=byId(p,p.entry);add(entry,spawn(entry));
  for(let h=0;h<q.length;h++){
    const [m,i]=q[h],c=m.cells[i],e=c.event;
    const gives=e?.type==='npc'?note(p,m,i)?.give:e?.type==='chest'?e.item_id:null;
    if(!pass&&[passItem,'magic_key'].includes(gives)){
      pass=true;for(const g of gates)add(...g);
    }
    if(portal(e)){const t=target(p,e);if(t)add(t.m,t.i)}
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])add(m,indexAt(m,c.x+x,c.y+y));
  }
  // Reverse only the reachable graph. A one-way warp may have another exit.
  const inbound=new Map(),canReturn=new Set([entry.cells[spawn(entry)]]),back=[[entry,spawn(entry)]];
  for(const [m,i] of q){
    const e=m.cells[i].event;
    if(!portal(e))continue;
    const t=target(p,e);if(!t)continue;
    const cell=t.m.cells[t.i];if(!inbound.has(cell))inbound.set(cell,[]);
    inbound.get(cell).push([m,i]);
  }
  function reverse(m,i){
    const c=m.cells[i];
    if(!seen.get(m).has(i)||canReturn.has(c))return;
    canReturn.add(c);back.push([m,i]);
  }
  for(let j=0;j<back.length;j++){
    const [m,i]=back[j],c=m.cells[i];
    for(const [a,k] of inbound.get(c)||[])reverse(a,k);
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])reverse(m,indexAt(m,c.x+x,c.y+y));
  }
  const items=new Set(['薬草',...(p.goods||[]).filter(a=>a.start||a.sold).map(a=>a.id)]);
  for(const r of p.scenario?.rules||[])for(const a of r.actions)if(a.kind==='give')items.add(a.key);
  for(const [m,i] of q){
    const e=m.cells[i].event;
    if(e?.type==='chest')items.add(e.item_id);
    if(e?.type==='npc')items.add(note(p,m,i)?.give);
  }
  const known=new Set(bestiary(p).map(e=>e.id));
  for(const m of p.maps){
    const tables=m.gameplay.encounter_tables??{};
    for(const [zone,t] of Object.entries(tables)){
      if(t.entries.some(a=>!known.has(a.monster_id)))report(m,spawn(m),'出現表「'+zone+'」に未登録の敵。基本の敵で代用します');
    }
    const missing=new Set();
    m.cells.forEach((c,i)=>{
      if(c.encounter_zone&&!Object.hasOwn(tables,c.encounter_zone)&&!missing.has(c.encounter_zone)){
        missing.add(c.encounter_zone);report(m,i,'出現表がありません・'+c.encounter_zone);
      }
    });
    if(!openCell(m.cells[spawn(m)],false))report(m,spawn(m),'開始マスが通行不可');
    m.cells.forEach((c,i)=>{
      const e=c.event;if(!e)return;
      if(portal(e)){
        const t=target(p,e);
        if(!t)report(m,i,'移動先がないか通行不可');
        else if(seen.get(m).has(i)&&!canReturn.has(t.m.cells[t.i]))report(m,i,'移動先から開始地点に戻れません');
      }
      if(!seen.get(m).has(i))report(m,i,eventNames[e.type]+'に到達できません');
      const details=note(p,m,i),need=details?.need;
      if(details?.tree){
        const orphan=unseenNodes(details.tree);
        if(orphan.length)report(m,i,'つながっていない会話 ・ 場面 '+orphan.map(v=>v+1).join('、'));
      }
      if(need&&!items.has(need))report(m,i,'入手先がありません・'+need);
    });
  }
  for(const r of p.routes){
    const m=byId(p,r.map);if(!m)continue;
    if(!route(m,r.i,r.goal,true).length)report(m,r.goal,'指定した区間が不通');
    else if(r.gate&&route(m,r.i,r.goal,false).length)report(m,r.goal,'通行証なしで到達可能');
  }
  return issues;
}

// Authoring operations validate the whole footprint before touching either map.
export function building(p,m,first,last,interior=false){
  const a=m.cells[first],b=m.cells[last],left=Math.min(a.x,b.x),top=Math.min(a.y,b.y);
  const w=Math.abs(a.x-b.x)+1,h=Math.abs(a.y-b.y)+1;
  must(w>=3&&h>=3,'建物は縦横３マス以上で囲んでください。');
  const door=indexAt(m,left+Math.floor(w/2),top+h-1),footprint=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=indexAt(m,left+x,top+y);
    must(!m.cells[i].event&&i!==spawn(m),'開始位置か仕掛けが重なるため、建物を置けません。');
    footprint.push({i,x,y});
  }
  let room;
  if(interior){
    const width=Math.max(9,w+2),height=Math.max(7,h+2);
    sizeCheck(width,height);
    must(p.maps.length<64&&p.maps.reduce((sum,n)=>sum+n.cells.length,width*height)<=maxCells,'追加できる地図の上限を超えます。');
    let number=1;
    while(byId(p,'room'+number))number++;
    room=newMap('room'+number,'家 '+number,'interior',width,height);
    for(const c of room.cells){
      if(c.x===0||c.y===0||c.x===width-1||c.y===height-1)setGround(c,'wall');
    }
    room.gameplay.start_position={x:Math.floor(width/2),y:height-2,facing:'N'};
    setGround(room.cells[spawn(room)],'stairs');
  }
  for(const {i,x,y} of footprint){
    const edge=x===0||x===w-1||y===0||y===h-1;
    if(m.studioTiles)delete m.studioTiles.cells[i];
    setGround(m.cells[i],i===door&&room?'town':i===door?'floor':room||edge?'wall':'floor');
  }
  if(room){p.maps.push(room);pair(p,m,door,room,spawn(room))}
  return door;
}
