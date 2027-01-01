import { partyChange } from './studio-party.mjs';

// Positions belong to this playthrough. All NPC references keep the original
// cell as their identity, including after moving away from it.
export const sceneKinds=['move','face','wait','caption','emote'];
export const sceneActorKinds=['move','face','emote'];
export const sceneDirections={N:'北',E:'東',S:'南',W:'西'};
export const sceneMarks={'!':'！　驚き','?':'？　疑問','…':'…　沈黙','♪':'♪　喜び','汗':'汗　困惑'};
export const placeId=(map,i)=>JSON.stringify([map,i]);
export function eventOrigin(s,i){
  if(!s?.actors?.length)return i;
  const actor=s.actors.find(a=>a.map===s.map&&a.i===i);
  if(actor)return actor.source;
  return s.actors.some(a=>a.map===s.map&&a.source===i)?-1:i;
}
export function eventPosition(s,i){
  return s?.actors?.find(a=>a.map===s.map&&a.source===i)?.i??i;
}
export function eventAt(m,s,i){
  return m.cells[eventOrigin(s,i)]?.event;
}
export function sceneLocation(p,k){
  try{
    const [map,i]=JSON.parse(k),m=p.maps.find(v=>v.metadata.map_id===map);
    if(Number.isInteger(i)&&m?.cells[i]&&placeId(map,i)===k)return {m,map,i};
  }catch{}
  return null;
}
export function actorPosition(p,s,key){
  if(key==='hero')return {i:s.i,dir:s.dir};
  if(key.startsWith('ally/')){
    const j=s.party.indexOf(key.slice(5));
    return j<0||j>=3?null:s.trail[j]||{i:s.i,dir:s.dir};
  }
  const npc=sceneLocation(p,key);
  if(!npc||npc.map!==s.map||npc.m.cells[npc.i].event?.type!=='npc')return null;
  return s.actors?.find(a=>a.map===s.map&&a.source===npc.i)||{map:s.map,source:npc.i,i:npc.i,dir:'S'};
}
export function setActor(p,s,key,i,dir){
  if(key==='hero'){
    // Followers keep their marks during a scripted walk. Normal steps resume following.
    s.i=i;s.dir=dir;
  }else if(key.startsWith('ally/')){
    const slot=s.party.indexOf(key.slice(5));
    while(s.trail.length<=slot)s.trail.push({i:s.i,dir:s.dir});
    s.trail[slot]={i,dir};
  }else{
    const actor=actorPosition(p,s,key);
    if(!s.actors.includes(actor))s.actors.push(actor);
    actor.i=i;actor.dir=dir;
  }
}
export function stageRoute(m,s,from,to,actor){
  const start=from.i,w=m.size.width,prev=new Int32Array(m.cells.length).fill(-1),queue=[start];
  prev[start]=start;
  const npc=actor.startsWith('[');
  const occupied=new Set();
  for(const a of s.actors||[])if(a.map===s.map&&a.i!==start)occupied.add(a.i);
  if(actor!=='hero')occupied.add(s.i);
  for(const [j,t] of s.trail.entries())if(j<Math.min(3,s.party.length)&&'ally/'+s.party[j]!==actor)occupied.add(t.i);
  for(const j of queue){
    if(j===to)break;
    const x=j%w;
    for(const n of [j-w,x?j-1:-1,x+1<w?j+1:-1,j+w]){
      const cell=m.cells[n];if(!cell?.passable||prev[n]!==-1||occupied.has(n))continue;
      const e=eventAt(m,s,n);
      if(e?.type==='npc'||e?.type==='boss'||e?.type==='door'||(npc&&cell.event&&n!==from.source))continue;
      prev[n]=j;queue.push(n);
    }
  }
  if(prev[to]===-1)return [];
  const path=[to];while(path.at(-1)!==start)path.push(prev[path.at(-1)]);
  return path.reverse();
}
export const stageHeading=(a,b,w)=>b===a-w?'N':b===a+w?'S':b>a?'E':'W';
export function stageSnapshot(s){
  return {i:s.i,dir:s.dir,map:s.map,trail:structuredClone(s.trail||[]),actors:structuredClone(s.actors||[]),party:[...s.party||[]]};
}
export function planStage(p,s,actions){
  if(!actions.some(a=>sceneKinds.includes(a.kind)))return null;
  const initial=stageSnapshot(s),v=structuredClone(initial),cues=[];
  const m=p.maps.find(q=>q.metadata.map_id===s.map);
  let time=0;
  function append(a,duration,extra={}){
    cues.push({...a,...extra,time,duration});time+=duration;
  }
  for(const [actionIndex,raw] of actions.entries()){
    const a={...raw,actionIndex};
    if(a.kind==='join'||a.kind==='leave'){
      partyChange(p,v,a.key,a.kind==='join');append(a,0,{party:[...v.party],trail:structuredClone(v.trail)});continue;
    }
    if(!sceneKinds.includes(a.kind))continue;
    const from=sceneActorKinds.includes(a.kind)?actorPosition(p,v,a.key):null;
    if(sceneActorKinds.includes(a.kind)&&!from)return {error:'指定した人物がこの場面にいません。'};
    if(a.kind==='move'){
      const to=sceneLocation(p,a.target);
      if(!to||to.map!==s.map)return {error:'同じ地図に移動先を指定してください。'};
      const path=stageRoute(m,v,from,to.i,a.key);
      if(!path.length)return {error:'移動先までの道が塞がれています。'};
      for(let j=1;j<path.length;j++){
        const i=path[j],dir=stageHeading(path[j-1],i,m.size.width);
        append(a,a.num,{from:path[j-1],i,dir});
        setActor(p,v,a.key,i,dir);
        if(cues.length>4096)return {error:'1イベントの移動が長すぎます。'};
      }
    }else if(a.kind==='face'){
      setActor(p,v,a.key,from.i,a.dir);append(a,0,{i:from.i});
    }else append(a,a.num,{i:from?.i??v.i});
  }
  return {initial,final:v,cues,time};
}
const sceneQueue=new WeakMap();
export function commitStage(s,plan){
  if(!plan)return;
  const {actors,trail,i,dir}=plan.final;
  Object.assign(s,{actors,trail,i,dir});
  if(plan.cues.length)sceneQueue.set(s,[...(sceneQueue.get(s)||[]),plan]);
}
export function takeScenes(s){
  const result=sceneQueue.get(s)||[];sceneQueue.delete(s);return result;
}
export function validActors(p,s){
  return Array.isArray(s.actors)&&s.actors.every(a=>{
    const m=p.maps.find(q=>q.metadata.map_id===a?.map);
    return Number.isInteger(a?.i)&&Number.isInteger(a.source)&&m?.cells[a.source]?.event?.type==='npc'&&
      m.cells[a.i]?.passable&&Object.hasOwn(sceneDirections,a.dir);
  });
}
