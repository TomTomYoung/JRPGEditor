import { individual } from './studio-growth.mjs';
import { chooseTurn,recoveryCommand } from './studio-turns.mjs';
import { healingHerb } from './studio-goods.mjs';
import {openCell, indexAt, route} from './studio-world.mjs';
import {begin, maxHP, step, act, tileLoss, forecast} from './studio-play.mjs';
import {maxMP, learn, blows, spellHit} from './studio-combat.mjs';

// Minimize expected physical HP loss, then steps. Static cost does not assume
// that a proposed route will actually survive a fight or gain a level.
export function economical(p,m,from,to,pass,level,gear,lossAt=null){
  if(!openCell(m.cells[from],pass)||!openCell(m.cells[to],pass))return [];
  const queue=[],count=m.cells.length,cache=new Map();
  const loss=new Float64Array(count).fill(Infinity),length=new Uint32Array(count);
  const prev=new Int32Array(count).fill(-1),visited=new Uint8Array(count);
  const compare=(a,b)=>a.cost-b.cost||a.steps-b.steps||a.i-b.i;
  function push(v){
    let j=queue.length;
    while(j>0){
      const up=(j-1)>>1;
      if(compare(queue[up],v)<=0)break;
      queue[j]=queue[up];j=up;
    }
    queue[j]=v;
  }
  function pop(){
    const v=queue[0],tail=queue.pop();
    if(!queue.length)return v;
    let j=0;
    while(j*2+1<queue.length){
      let child=j*2+1;
      if(child+1<queue.length&&compare(queue[child+1],queue[child])<0)child++;
      if(compare(tail,queue[child])<=0)break;
      queue[j]=queue[child];j=child;
    }
    queue[j]=tail;return v;
  }
  loss[from]=0;push({i:from,cost:0,steps:0});
  while(queue.length){
    const {i,cost,steps}=pop();
    if(visited[i])continue;
    if(i===to){
      const path=[];
      for(let n=i;n!==-1;n=prev[n])path.push(n);
      return path.reverse();
    }
    visited[i]=1;
    const c=m.cells[i];
    for(const [x,y] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const j=indexAt(m,c.x+x,c.y+y);
      if(j===-1||visited[j]||!openCell(m.cells[j],pass))continue;
      const next=cost+(lossAt?lossAt(j):tileLoss(p,m,j,level,gear,cache));
      if(next>loss[j]||(next===loss[j]&&steps+1>=length[j]))continue;
      prev[j]=i;loss[j]=next;length[j]=steps+1;push({i:j,cost:next,steps:steps+1});
    }
  }
  return [];
}
export function tactic(p,s,style){
  if(s.units)return chooseTurn(p,s,style);
  const {hit,hurt}=blows(p,s.level,s.battle,s);
  if(style==='blade'||s.battle.hp<=hit)return 'attack';
  const spells=learn(p,s).filter(a=>s.mp>=a.mp);
  const best=spells.filter(a=>a.kind==='strike'&&spellHit(a,s.battle)>hit)
    .sort((a,b)=>Math.min(s.battle.hp,spellHit(b,s.battle))-Math.min(s.battle.hp,spellHit(a,s.battle))||a.mp-b.mp)[0];
  if(best&&spellHit(best,s.battle)>=s.battle.hp)return 'spell:'+best.id;
  if(style==='survive'&&s.hp<=hurt&&s.hp<maxHP(s.level)){
    if(healingHerb(p,s))return 'heal';
    const heal=spells.filter(a=>a.kind==='mend').sort((a,b)=>b.power-a.power)[0];
    if(heal)return 'spell:'+heal.id;
  }
  return best?'spell:'+best.id:'attack';
}
export function simulate(p,m,path,{pass=false,level=p.level,weapon=p.combat.weapon,armor=p.combat.armor,style='survive',runs=100}={}){
  if(!path.length)return null;
  if(!Number.isInteger(level)||level<1||level>30||!Number.isInteger(runs)||runs<1||runs>500)throw Error('試行条件を確認してください。');
  const start=begin(p,m,path[0],pass);
  if(!start.units)Object.assign(start,{level,weapon,armor,hp:maxHP(level),mp:maxMP(level)});
  const failures=new Map();
  let arrived=0,hpLeft=0,mpLeft=0,totalGold=0,totalXP=0,battles=0,budget=1200000;
  const tick=()=>{if(--budget<0)throw Error('試行が長すぎます。区間を短くするか、試行回数を減らしてください。')};
  for(let r=0;r<runs;r++){
    const s=structuredClone(start);
    // Same starting stream per run for both routes and all loadouts.
    s.seed=(719+Math.imul(r,2654435761))>>>0;
    for(let k=1;k<path.length;k++){
      tick();
      if(start.units&&style==='survive'){
        const cmd=recoveryCommand(p,s,m.cells[path[k]].damage_per_step??0);if(cmd)act(p,s,cmd);
      }else if(style==='survive'&&s.hp<=maxHP(s.level)/3){
        if(healingHerb(p,s))act(p,s,'heal');
        else{
          const heal=learn(p,s).find(a=>a.kind==='mend'&&a.mp<=s.mp);
          if(heal)act(p,s,'spell:'+heal.id);
        }
      }
      const i=path[k];
      step(p,s,i);
      if(s.i!==i)throw Error('指定した経路は歩けません。');
      if(s.battle){
        battles++;
        const e=s.battle;
        while(s.battle&&s.hp){
          tick();act(p,s,tactic(p,s,style));
        }
        if(s.hp){totalGold+=e.gold;totalXP+=e.exp}
      }
      if(!s.hp){failures.set(i,(failures.get(i)||0)+1);break}
    }
    if(s.hp){arrived++;hpLeft+=s.hp;mpLeft+=s.mp}
  }
  return {runs,arrived,battles:battles/runs,gold:totalGold/runs,exp:totalXP/runs,
    hp:arrived?hpLeft/arrived:null,mp:arrived?mpLeft/arrived:null,
    danger:Array.from(failures,([i,count])=>({i,count})).sort((a,b)=>b.count-a.count)};
}
export function compareRoutes(p,m,r,options={}){
  options={level:p.level,weapon:p.combat.weapon,armor:p.combat.armor,...options};
  const fast=route(m,r.i,r.goal,options.pass);
  if(!fast.length)return [];
  const loadout=individual(p)?begin(p,m,r.i,options.pass):options;
  const easy=economical(p,m,r.i,r.goal,options.pass,options.level,loadout);
  return [fast,easy].map(path=>({path,estimate:forecast(p,m,path,options.level,loadout),result:simulate(p,m,path,options)}));
}
