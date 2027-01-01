import { healingHerb,goodsById,goodsName,canReceive } from './studio-goods.mjs';
import { needsRecovery,teamUnits,individual,wearUnit } from './studio-growth.mjs';
import { recoveryCommand,actorName,battleActor } from './studio-turns.mjs';
import { swapParty } from './studio-party.mjs';
import { eventAt,eventOrigin,eventPosition } from './studio-stage.mjs';
import { resolvePoint,storyEnd,matchesStory } from './studio-story.mjs';
import { idOf,byId,openCell,portal,target,route,cost,note,spawn,audit,eventNames } from './studio-world.mjs';
import { act,begin,step,hasPass,maxHP,tileLoss } from './studio-play.mjs';
import { learn,buy,equip,equipment,maxMP,monster,encounterEntries } from './studio-combat.mjs';
import { answers,choose } from './studio-logic.mjs';
import { economical,tactic } from './studio-analysis.mjs';

// The ids in paid, won and opened are keyed by location, even for identical names.
const placeKey=(map,i)=>JSON.stringify([map,i]);
const samePlace=(a,b)=>a.map===b.map&&a.i===b.i;
const achieved=(s,g)=>g.kind==='ending'?storyEnd({scenario:{ends:g.ends}},s)===g.ends[g.key]:s[g.kind].includes(g.key);
const heroAt=s=>({map:s.map,i:s.i});
export const goalKinds={paid:'依頼',won:'討伐',opened:'宝箱',flags:'フラグ',ending:'結末'};
const adventureLimit=Symbol('adventure work limit');

export function adventureCatalog(p){
  const goals=[],points=new Map(),flags=new Set(),givers=new Map();
  const notes=new Map();
  for(const n of p.notes){
    const k=placeKey(n.map,n.i);
    if(!notes.has(k))notes.set(k,n);
  }
  function drops(loc,id){
    const e=monster(p,id);
    for(const t of [e,...(e.tactics?.escorts||[]).map(k=>monster(p,k))]){
      const key=t.tactics?.drop;if(!key)continue;
      if(!givers.has(key))givers.set(key,[]);
      givers.get(key).push(loc);
    }
  }
  const start={map:p.entry,i:spawn(byId(p,p.entry))};
  for(const m of p.maps){
    const map=idOf(m),list=[],regions=new Set();points.set(map,list);
    for(const [i,c] of m.cells.entries()){
      const e=c.event;
      if(!e){
        if(individual(p)&&m.gameplay.encounter_enabled&&(c.encounter_rate??m.gameplay.default_encounter_rate)&&!regions.has(c.encounter_zone)){
          regions.add(c.encounter_zone);
          for(const a of encounterEntries(m,c))drops({map,i},a.monster_id);
        }
        continue;
      }
      const key=placeKey(map,i),n=notes.get(key)||{};
      const loc={map,i},add=(kind,label,k=key)=>{
        const id=JSON.stringify([kind,k]);
        goals.push({id,kind,key:k,label,...loc,need:kind==='paid'?n.need:''});
      };
      if(e.type==='npc'&&n.need)add('paid',(e.npc_id||'依頼人')+' に「'+goodsName(p,n.need)+'」を渡す');
      if(e.type==='boss'&&individual(p))drops(loc,n.foe);
      if(e.type==='boss')add('won',(e.battle_id||'強敵')+'を倒す');
      if(e.type==='chest')add('opened',(goodsName(p,e.item_id)||equipment(p,n.gear)?.name||'宝箱')+'を入手');
      const gift=e.type==='npc'?n.give:e.type==='chest'?e.item_id:null;
      if(gift){
        if(!givers.has(gift))givers.set(gift,[]);
        givers.get(gift).push(loc);
      }
      const grants=e.type==='npc'?(n.tree||[]).flatMap(node=>node.answers.map(a=>a.flag)).filter(Boolean):[];
      if(e.type==='quest_flag'&&e.value)grants.push(e.flag_id);
      for(const flag of grants)if(flag&&!flags.has(flag)){
        flags.add(flag);add('flags',flag+' を有効にする',flag);
      }
      if(!['sign','door'].includes(e.type))list.push({...loc,e,n,key,grants});
    }
  }
  for(const r of p.scenario?.rules||[]){
    const spot=resolvePoint(p,r.at);
    const loc=spot?{map:idOf(spot.m),i:spot.i}:start;
    if(spot&&['use','touch','choice'].includes(r.trigger)){
      points.get(loc.map).push({...loc,e:{type:'script'},r});
    }
    for(const a of r.actions){
      if(a.kind==='give'){
        if(!givers.has(a.key))givers.set(a.key,[]);
        givers.get(a.key).push(loc);
      }
      if(a.kind==='on'&&!flags.has(a.key)){
        flags.add(a.key);goals.push({id:JSON.stringify(['flags',a.key]),kind:'flags',key:a.key,label:a.key+' を有効にする',...loc,need:''});
      }
    }
  }
  const shops=[...points.values()].flat().filter(pt=>pt.e.type==='shop');
  for(const a of p.goods||[]){
    if(!givers.has(a.id)&&(a.start||a.sold&&shops.length))givers.set(a.id,a.start?[start]:shops);
    if(a.effect==='flag'&&!flags.has(a.flag)){
      flags.add(a.flag);goals.push({id:JSON.stringify(['flags',a.flag]),kind:'flags',key:a.flag,label:a.name+'で '+a.flag+' を有効にする',...start,need:a.id});
    }
  }
  const ends=p.scenario?.ends||[];
  for(const [key,e] of ends.entries()){
    const spot=e.when.map(t=>resolvePoint(p,t.key)).find(Boolean);
    const loc=spot?{map:idOf(spot.m),i:spot.i}:start;
    goals.push({id:JSON.stringify(['ending',key,e.name]),label:e.name,kind:'ending',key,ends,...loc,need:''});
  }
  if(p.scenario){
    const visited=new Set();
    for(const r of [...ends,...p.scenario.rules])for(const t of r.when){
      if(!['at','met'].includes(t.kind)||visited.has(t.kind+t.key))continue;
      const spot=resolvePoint(p,t.key);if(!spot)continue;
      visited.add(t.kind+t.key);
      const map=idOf(spot.m);
      points.get(map).push({map,i:spot.i,e:{type:'script'},r:{trigger:t.kind==='at'?'touch':'use'}});
    }
  }
  const primary=['paid','won','opened','flags'].find(k=>goals.some(g=>g.kind===k));
  return {goals,points,start,givers,defaults:goals.filter(g=>g.kind===primary).map(g=>g.id)};
}
export function adventureConfig(p,cat,options){
  const ids=new Set(options.goals??cat.defaults),goals=cat.goals.filter(g=>ids.has(g.id));
  const {style='survive',runs=100,services=true,maxStates=2500,finish=null}=options;
  if(goals.filter(g=>g.kind==='ending').length>1)throw Error('結末は1つずつ検証してください。');
  if(goals.length!==ids.size)throw Error('見つからない目標があります。条件を選び直してください。');
  if(finish&&(!Number.isInteger(finish.i)||!byId(p,finish.map)?.cells[finish.i]))throw Error('到着地点を選び直してください。');
  if(!goals.length&&(!finish||samePlace(cat.start,finish)))throw Error('達成条件か、出発地点と異なる到着地点を選んでください。');
  if(!['survive','blade','magic'].includes(style)||!Number.isInteger(runs)||runs<1||runs>300||
     !Number.isInteger(maxStates)||maxStates<1||maxStates>10000)throw Error('試行条件が不正です。');
  return {goals,finish,style,runs,services,maxStates};
}
function adventureDone(s,o){
  return s.hp>0&&!s.dialog&&!s.battle&&o.goals.every(g=>achieved(s,g))&&(!o.finish||samePlace(s,o.finish));
}
function missionSignature(s){
  // A different seed can change the very next encounter. Time and facing never
  // unlock an action, but the current dialogue and the multiset of items do.
  return JSON.stringify([s.map,s.i,s.hp,s.mp,s.level,s.xp,s.gold,s.seed,s.weapon,s.armor,
    s.dialog?s.node:-1,s.actors,s.party,s.units,s.completed,s.counters,...[s.items,s.paid,s.met,s.opened,s.won,s.flags,s.owned].map(a=>[...a].sort())]);
}
function adventureVitals(p,s){
  const word=id=>equipment(p,id)?.name;
  return {map:s.map,i:s.i,hp:s.hp,mp:s.mp,level:s.level,steps:s.steps,gold:s.gold,xp:s.xp,
    weapon:word(s.weapon)||'',armor:word(s.armor)||'',items:[...s.items],flags:[...s.flags],
    paid:s.paid.length,won:s.won.length,opened:s.opened.length};
}
function journeyFight(p,s,ctx,source){
  if(!s.battle)return;
  ctx.battles++;
  const enemy=s.battle;
  ctx.mark?.('fight',enemy.name+'と戦闘',s,source);
  const moves=[];
  while(s.hp&&s.battle){
    ctx.tick();const cmd=tactic(p,s,ctx.style);
    if(ctx.mark&&s.units&&moves.length<12){
      const target=[...teamUnits(s),...s.battle.foes].find(a=>a.id===cmd.target);
      const label=cmd.type==='skill'?p.combat.spells.find(a=>a.id===cmd.id).name:cmd.type==='item'?goodsName(p,cmd.id):cmd.type==='swap'?'交代':'攻撃';
      moves.push(actorName(p,battleActor(s))+'・'+label+(target?' → '+actorName(p,target):''));
    }else if(ctx.mark&&moves.length<12)moves.push(cmd==='attack'?'攻撃':cmd==='heal'?'薬草':learn(p,s).find(a=>a.id===cmd.slice(6))?.name);
    act(p,s,cmd);
  }
  if(!s.hp)return enemy.name+'との戦闘で敗北';
  ctx.mark?.('win',enemy.name+'を撃破　'+enemy.exp+' EXP ／ '+enemy.gold+' G',s,null,moves.join(' → '));
}
function journeyRecover(p,s,c,ctx){
  if(ctx.style!=='survive')return;
  if(s.units){
    const cmd=recoveryCommand(p,s,cost(c));
    if(cmd){ctx.tick();act(p,s,cmd);ctx.mark?.('heal',s.message,s)}
    return;
  }
  // Avoid walking into a lethal terrain cost with usable healing in hand.
  while(s.hp<maxHP(s.level)&&(s.hp<=maxHP(s.level)/3||s.hp<=cost(c))){
    const a=learn(p,s).find(a=>a.kind==='mend'&&a.mp<=s.mp);
    const cmd=healingHerb(p,s)?'heal':a?'spell:'+a.id:null;
    if(!cmd)break;
    const before=s.hp;ctx.tick();act(p,s,cmd);
    if(s.hp<=before)break;
    ctx.mark?.('heal',s.message,s);
  }
}
// Execute one leg with the very same step, interaction and combat functions
// as manual play. No grant, portal, purchase or reward is applied speculatively.
function journeyLeg(p,s,leg,ctx){
  ctx.tick();
  if(storyEnd(p,s))return 'すでに別の結末に到達しました';
  const m=byId(p,s.map);
  if(leg.map!==s.map||leg.path[0]!==s.i)return '出発地点が一致しません';
  if(leg.action==='answer'){
    if(!s.dialog)return '会話が始まっていません';
    const idx=leg.index,a=answers(s)[idx];
    if(idx!==-1&&(!a||a.label!==leg.label))return '選択肢が表示されません';
    choose(s,idx,p);
    ctx.mark?.('talk',a?'「'+a.label+'」'+(a.flag?'　＋'+a.flag:''):'会話を終える',s);
    return;
  }
  if(s.dialog)return '会話中は移動できません';
  for(let j=1;j<leg.path.length;j++){
    const i=leg.path[j],c=m.cells[i];
    if(!c)return '地図の外です';
    journeyRecover(p,s,c,ctx);
    if(s.units?teamUnits(s,true).every((u,i)=>u.hp<=(i<4?cost(c):0)):s.hp<=cost(c))ctx.mark?.('warning','次の一歩でHPが尽きます',s);
    ctx.tick();const moved=step(p,s,i);
    if(s.i!==i){
      if(!moved&&s.storyTrace?.length&&j===leg.path.length-1){ctx.mark?.('script',s.storyTrace.join(' → '),s);return}
      return s.message;
    }
    if(!s.hp&&!s.battle)return '地形ダメージで力尽きた';
    if(c.event?.type==='door')ctx.mark?.('gate','通行証で関所を通過',s);
    if(s.battle){
      const problem=journeyFight(p,s,ctx);
      if(problem)return problem;
    }
    if(storyEnd(p,s)){
      if(j!==leg.path.length-1)return '経路の途中で結末に到達しました';
      ctx.mark?.('ending',storyEnd(p,s).name,s);return;
    }
    if(!moved&&s.storyTrace?.length)ctx.mark?.('script',s.storyTrace.join(' → '),s);
  }
  if(leg.action==='walk'){ctx.mark?.('walk','目的地に到着',s);return}
  const source=eventOrigin(s,s.i),e=eventAt(m,s,s.i),from=heroAt(s),key=placeKey(s.map,source);
  if(leg.action==='useGoods'||leg.action==='buyGoods'){
    const a=goodsById(p,leg.id),shop=leg.action==='buyGoods';
    if(!a||shop&&(e?.type!=='shop'||!a.sold||!canReceive(p,s.items,a.id)))return '購入条件が変化しました';
    if(shop&&s.gold<a.buy)return a.name+'にあと '+(a.buy-s.gold)+' G 必要';
    if(!shop&&!s.items.includes(a.id))return a.name+'がありません';
    act(p,s,(shop?'buyItem:':'item:')+a.id);
    ctx.mark?.('script',s.message,s);return;
  }
  if(leg.action==='formation'){
    if(!swapParty(p,s,s.party.indexOf(leg.id),0))return '隊列を変更できません';
    ctx.mark?.('script',s.message,s);return;
  }
  if(!e&&leg.action==='script'){act(p,s);ctx.mark?.('script',s.message,s);return}
  if(!e)return '仕掛けがありません';
  if(leg.action==='buy'){
    const g=equipment(p,leg.id);
    if(e.type!=='shop'||!g||s.owned.includes(g.id))return '購入条件が変化しました';
    if(s.gold<g.price)return g.name+'にあと '+(g.price-s.gold)+' G 必要';
    buy(p,s,g.id);ctx.mark?.('buy',g.name+'を購入・装備　−'+g.price+' G',s);return;
  }
  if(leg.action==='equip'){
    const g=equipment(p,leg.id);
    if(!g||!s.owned.includes(g.id))return '装備を持っていません';
    if(s.units){
      if(!wearUnit(p,s,leg.actor,g.id,g.slot))return '装備できません';
    }else equip(p,s,g.id,g.slot);
    ctx.mark?.('equip',s.message,s);return;
  }
  if(e.type==='boss'&&s.won.includes(key))return;
  const price=e.type==='shop'?goodsById(p,'薬草').buy:['inn','healer'].includes(e.type)?e.price:0;
  if(price>s.gold)return (eventNames[e.type]||'支払い')+'にあと '+(price-s.gold)+' G 必要';
  if(portal(e)){
    const dest=target(p,e);
    if(!dest)return '移動先の地図・座標・通行設定を確認';
    if(!openCell(dest.m.cells[dest.i],hasPass(s)))return '移動先の関所に通行証が必要';
    ctx.mark?.('exit',dest.m.metadata.name+'への出入口',s);
    act(p,s);
    if(s.map!==idOf(dest.m)||s.i!==dest.i)return '地図を移動できません';
    ctx.mark?.('warp',m.metadata.name+' → '+dest.m.metadata.name,s,from);
    return journeyFight(p,s,ctx);
  }
  const n=note(p,m,source)||{},first=!s.met.includes(key),paid=s.paid.includes(key);
  act(p,s);
  if(s.battle)return journeyFight(p,s,ctx);
  if(e.type==='npc'){
    const given=(n.exchange?!paid&&s.paid.includes(key):first)&&n.give?'　受取 '+goodsName(p,n.give):'';
    const completed=!paid&&s.paid.includes(key);
    ctx.mark?.(completed?'paid':'talk',(e.npc_id||'人物')+given+(completed?'　'+goodsName(p,n.need)+'を渡す　＋'+(n.reward||0)+' G':''),s,null,s.message);
  }else ctx.mark?.(e.type,s.message,s);
}
function* journeyCommands(p,s,cat,o){
  const here=heroAt(s);
  if(s.dialog){
    for(const [index,a] of answers(s).entries())yield {...here,action:'answer',index,label:a.label};
    yield {...here,action:'answer',index:-1};
    return;
  }
  const herbQuest=o.goals.some(g=>g.need==='薬草'&&!achieved(s,g));
  const add=(loc,action='use',id)=>({...heroAt(loc),i:loc.e&&action!=='walk'?eventPosition(s,loc.i):loc.i,action,id});
  for(const id of s.owned){
    const g=equipment(p,id);
    if(s.units){
      if(g&&!s.units.some(u=>u[g.slot]===id))for(const u of teamUnits(s))if(g.power>(equipment(p,u[g.slot])?.power||0))
        yield {...add(here,'equip',id),actor:u.id};
    }else if(g&&g.power>(equipment(p,s[g.slot])?.power||0))yield add(here,'equip',id);
  }
  for(const a of p.goods||[])if(a.effect==='flag'&&a.timing!=='battle'&&!s.flags.includes(a.flag)&&s.items.includes(a.id))yield add(here,'useGoods',a.id);
  for(const id of s.party.slice(3))yield add(here,'formation',id);
  for(const pt of cat.points.get(s.map)){
    const {e,n,key,grants}=pt;
    switch(e.type){
      case 'script':
        if(!pt.r.once||!s.completed.includes(pt.r.id))yield add(pt,pt.r.trigger==='touch'?'walk':'script');
        break;
      case 'npc':
        if((n.give&&!s.met.includes(key))||(n.need&&!s.paid.includes(key)&&s.items.includes(n.need))||
           grants.some(f=>!s.flags.includes(f)))yield add(pt);
        break;
      case 'chest':if(!s.opened.includes(key))yield add(pt);break;
      case 'boss':if(!s.won.includes(key))yield add(pt);break;
      case 'quest_flag':if(e.value&&!s.flags.includes(e.flag_id))yield add(pt);break;
      case 'shop':
        if(o.services){
          const herb=goodsById(p,'薬草');
          if(herb.sold&&(o.style==='survive'||herbQuest)&&s.items.filter(a=>a==='薬草').length<Math.min(3,herb.limit))yield add(pt);
          for(const a of p.goods||[])if(a.sold&&a.id!=='薬草'&&!s.items.includes(a.id)&&
            (a.effect==='flag'||p.notes.some(n=>n.need===a.id)||[...p.scenario?.rules||[],...p.scenario?.ends||[]].some(r=>r.when.some(t=>t.kind==='item'&&t.key===a.id))))yield add(pt,'buyGoods',a.id);
          for(const g of p.combat.gear)if(!s.owned.includes(g.id)&&g.power>(equipment(p,s[g.slot])?.power||0))yield add(pt,'buy',g.id);
        }
        break;
      case 'inn':case 'healer':
        if(o.services&&(!samePlace(s,pt)||(s.units?needsRecovery(p,s):s.hp<maxHP(s.level)||s.mp<maxMP(s.level))))yield add(pt);
        break;
      default:if(portal(e))yield add(pt);
    }
  }
  if(o.finish&&o.finish.map===s.map&&!samePlace(s,o.finish)&&o.goals.every(g=>achieved(s,g)))yield add(o.finish,'walk');

}

// Prioritise completing a goal, collecting a required item, then following a
// connection towards the next source. This is a bounded witness search.
function journeyGuide(p,cat,o){
  const reverse=new Map(p.maps.map(m=>[idOf(m),new Set()]));
  for(const [map,pts] of cat.points)for(const pt of pts)if(portal(pt.e))reverse.get(pt.e.to_map)?.add(map);
  const distances=new Map();
  function distance(a,b){
    if(!distances.has(b)){
      const d=new Map([[b,0]]);
      for(const [cur,h] of d)for(const m of reverse.get(cur)||[])if(!d.has(m))d.set(m,h+1);
      distances.set(b,d);
    }
    return distances.get(b).get(a)??100;
  }
  return (s,depth)=>{
    let done=0,held=0,hops=100,flags=0;
    for(const g of o.goals){
      if(achieved(s,g)){done++;continue}
      if(g.kind==='ending'){
        for(const term of g.ends[g.key].when)if(matchesStory(s,[term]))held+=3;
        let next;
        for(const goal of p.scenario.goals){
          if(!matchesStory(s,goal.when)){next=resolvePoint(p,goal.target);break}
          held++;
        }
        if(next)hops=distance(s.map,idOf(next.m));
        for(const term of g.ends[g.key].when){
          if(term.no||term.kind!=='paid'||matchesStory(s,[term]))continue;
          const npc=cat.goals.find(v=>v.kind==='paid'&&v.key===term.key);
          if(!npc)continue;
          if(s.items.includes(npc.need)){held++;hops=distance(s.map,npc.map)}
          else if(!next)for(const source of cat.givers.get(npc.need)||[])hops=Math.min(hops,distance(s.map,source.map));
        }
        continue;
      }
      if(g.need&&!s.items.includes(g.need)){
        for(const source of cat.givers.get(g.need)||[])hops=Math.min(hops,distance(s.map,source.map));
      }else{
        if(g.need)held++;
        hops=Math.min(hops,distance(s.map,g.map));
      }
    }
    if(done===o.goals.length&&o.finish)hops=distance(s.map,o.finish.map);
    for(const f of s.flags)if(!o.goals.some(g=>g.kind==='flags'&&g.key===f))flags++;
    const progress=done*10000+held*700+(hasPass(s)?250:0)-Math.min(8,hops)*50;
    return {done,progress,score:progress+Math.min(5,flags)*2-depth*4-s.steps*.025};
  };
}
function adventureRoutes(p,o){
  const cache=new Map();
  let terrainBudget=7000000;
  return (s,dest)=>{
    if(s.i===dest)return [[s.i]];
    const m=byId(p,s.map),pass=hasPass(s);
    const key=JSON.stringify([s.map,s.i,dest,pass,s.party,s.units,s.level,s.weapon,s.armor,s.won]);
    if(cache.has(key))return cache.get(key);
    terrainBudget-=m.cells.length;
    if(terrainBudget<0)throw adventureLimit;
    const fast=route(m,s.i,dest,pass);
    const lossCache=new Map();
    const loss=i=>m.cells[i].event?.type==='boss'&&s.won.includes(placeKey(s.map,i))?
      cost(m.cells[i]):tileLoss(p,m,i,s.level,s,lossCache);
    const choices=[];
    if(fast.length){
      choices.push(fast);
      if(fast.slice(1).some(i=>loss(i)>0)){
        const safe=economical(p,m,s.i,dest,pass,s.level,s,loss);
        if(safe.length&&(fast.length!==safe.length||safe.some((i,k)=>i!==fast[k])))choices.push(safe);
      }
    }
    cache.set(key,choices);
    return choices;
  };
}
function journeyHistory(node){
  const legs=[];
  for(let n=node;n?.leg;n=n.parent)legs.push(n.leg);
  return legs.reverse();
}
function runItinerary(p,o,legs,trial,record,tick){
  const s=begin(p),timeline=[];
  s.seed=(719+Math.imul(trial,2654435761))>>>0;
  let legIndex=-1,problem='';
  const ctx={style:o.style,tick,battles:0};
  if(record){
    ctx.mark=(type,label,state,from,detail='')=>{
      if(timeline.length>=1200)throw adventureLimit;
      timeline.push({type,label,detail,from,leg:legIndex,...adventureVitals(p,state),state:structuredClone(state)});
    };
    ctx.mark('begin','冒険開始',s);
  }
  for(const leg of legs){
    legIndex++;
    problem=journeyLeg(p,s,leg,ctx);
    if(problem)break;
  }
  if(!problem&&!adventureDone(s,o))problem='目標または到着地点が未達成';
  if(problem)ctx.mark?.('failed',problem,s);
  else ctx.mark?.('end','攻略条件を達成',s);
  return {trial,problem:problem||'',state:s,battles:ctx.battles,timeline};
}
function journeyBudget(max){
  let remaining=max;
  return ()=>{if(--remaining<0)throw adventureLimit};
}
function journeyPlan(p,cat,o){
  const s=begin(p),rank=journeyGuide(p,cat,o);
  const root={s,depth:0,...rank(s,0)},queue=[root],memo=new Set([missionSignature(s)]);
  const paths=adventureRoutes(p,o),tick=journeyBudget(700000);
  const blocks=new Map(),deadEnds=new Set();
  let best=root,failed=null,expanded=0,limited=false,stored=0;
  function issue(loc,reason,priority){
    const k=JSON.stringify([loc.map,loc.i,reason]);
    if((blocks.get(k)?.priority??-Infinity)<priority)blocks.set(k,{...heroAt(loc),reason,priority});
  }
  const absent=g=>g.need&&g.need!=='薬草'&&!cat.givers.has(g.need);
  function* search(){
    if(o.goals.some(absent))return null;
    try{
      while(queue.length&&expanded<o.maxStates){
        const parent=queue.pop(),s=parent.s;
        expanded++;
        if(adventureDone(s,o))return parent;
        if(storyEnd(p,s))continue;
        if(parent.depth>=128){limited=true;continue}
        const m=byId(p,s.map);
        yield expanded;
        for(const cmd of journeyCommands(p,s,cat,o)){
          tick();
          const variants=paths(s,cmd.i);
          if(!variants.length){
            const key=placeKey(s.map,s.i)+'/'+cmd.i+'/'+hasPass(s);
            if(!deadEnds.has(key)){
              deadEnds.add(key);
              const via=!hasPass(s)&&route(m,s.i,cmd.i,true);
              const gate=via&&via.find(i=>m.cells[i].event?.type==='door');
              if(Number.isInteger(gate))issue({map:s.map,i:gate},'通行証がないため関所を通れません',parent.progress+50);
              else issue(cmd,'この地点への道がつながっていません',parent.progress);
            }
            continue;
          }
          for(const path of variants){
            const leg={...cmd,path},state=structuredClone(s);
            const problem=journeyLeg(p,state,leg,{style:o.style,battles:0,tick});
            if(problem){
              const weight=parent.progress+(!state.hp?120:portal(m.cells[cmd.i]?.event)?90:-20000);
              issue(state,problem,weight);
              if(!state.hp&&(!failed||weight>failed.weight))failed={parent,leg,weight};
              continue;
            }
            const k=missionSignature(state);
            if(memo.has(k))continue;
            memo.add(k);stored+=k.length;
            if(memo.size>14000||stored>8000000)throw adventureLimit;
            const depth=parent.depth+1,node={s:state,parent,leg,depth,...rank(state,depth)};
            if(adventureDone(state,o))return node;
            if(node.score>best.score)best=node;
            let low=0,high=queue.length;
            while(low<high){
              const mid=(low+high)>>>1;
              if(queue[mid].score<node.score)low=mid+1;else high=mid;
            }
            queue.splice(low,0,node);
          }
          yield expanded;
        }
      }
      if(queue.length)limited=true;
    }catch(e){if(e!==adventureLimit)throw e;limited=true}
    return null;
  }
  function finish(winner){
    if(winner)return {status:'success',expanded,legs:journeyHistory(winner),issues:[]};
    for(const g of o.goals)if(!achieved(best.s,g)){
      if(absent(g))
        issue(g,'「'+g.need+'」を渡す人物・宝箱が見つかりません',1000000);
      else if(g.need&&!best.s.items.includes(g.need)&&best.s.paid.length)
        issue(g,'「'+g.need+'」の入手数と、ほかの依頼での消費順を確認してください',best.progress+1);
      else if(g.kind==='flags')issue(g,'「'+g.key+'」を立てる選択肢と前提のフラグを確認してください',best.progress+1);
      else issue(g,'未達成 ・ '+g.label,best.progress);
    }
    if(best.done===o.goals.length&&o.finish&&!samePlace(best.s,o.finish))
      issue(best.s,'目標達成後に到着地点まで戻る経路を確認できません。出入口と通行条件を確認してください',best.progress+5);
    for(const {m,i,text} of audit(p)){
      if(text.includes('戻れません')||text.includes('移動先がない'))issue({map:idOf(m),i},text,best.progress+4);
    }
    const ordered=[...blocks.values()].sort((a,b)=>b.priority-a.priority);
    const issues=ordered.filter(q=>q.priority>=best.progress-10000).slice(0,8);
    const expense=ordered.find(q=>q.reason.includes(' G 必要'));
    if(expense&&!issues.includes(expense)&&failed)issues.push(expense);
    return {status:limited?'limit':'unresolved',expanded,legs:journeyHistory(failed&&failed.weight>=best.progress?failed:best),issues};
  }
  return {search,finish};
}
// The browser drives this iterator in small time slices. Closing the dialog
// disposes of the iterator. No search data is written to the editable project.
export function* adventureWork(p,options={}){
  const cat=adventureCatalog(p),o=adventureConfig(p,cat,options);
  const m=byId(p,p.entry);
  if(!openCell(m.cells[cat.start.i],false))return {status:'unresolved',options:o,legs:[],expanded:0,
    issues:[{...cat.start,reason:'開始位置が通行不可です。開始マスを変更してください'}]};
  const planner=journeyPlan(p,cat,o);
  const it=planner.search();
  let next;
  do{
    next=it.next();
    if(!next.done)yield {phase:'search',count:next.value};
  }while(!next.done);
  const report={...planner.finish(next.value),options:o};
  const {legs}=report;
  const tick=journeyBudget(2000000);
  let attempted=0,arrived=0,hp=0,mp=0,steps=0,gold=0,battles=0;
  const failures=new Map();
  try{
    report.first=runItinerary(p,o,legs,0,true,tick);
    if(report.status!=='success')return report;
    if(report.first.problem)throw Error('攻略手順の再現に失敗しました。');
    for(let r=0;r<o.runs;r++){
      const trial=r?runItinerary(p,o,legs,r,false,tick):report.first,s=trial.state;
      attempted++;
      if(trial.problem){
        const k=JSON.stringify([s.map,s.i,trial.problem]);
        if(!failures.has(k))failures.set(k,{...heroAt(s),trial:r,count:0,reason:trial.problem});
        failures.get(k).count++;
      }else{
        arrived++;hp+=s.hp;mp+=s.mp;gold+=s.gold;steps+=s.steps;battles+=trial.battles;
      }
      yield {phase:'repeat',count:attempted,total:o.runs};
    }
  }catch(e){
    if(e!==adventureLimit)throw e;
    if(!report.first){report.status='limit';report.issues.unshift({...cat.start,reason:'行程が長すぎます。目標を減らしてください'});return report}
    report.truncated=true;
  }
  const avg=n=>arrived?n/arrived:null;
  report.summary={attempted,arrived,failures:[...failures.values()].sort((a,b)=>b.count-a.count),
    hp:avg(hp),mp:avg(mp),gold:avg(gold),steps:avg(steps),battles:avg(battles)};
  return report;
}
export function verifyAdventure(p,options={}){
  const job=adventureWork(p,options);
  let r;
  do{r=job.next()}while(!r.done);
  return r.value;
}
export function replayAdventure(p,report,trial=0){
  if(!Number.isInteger(trial)||trial<0||trial>=(report.summary?.attempted??1))throw Error('試行番号が範囲外です。');
  try{return runItinerary(p,report.options,report.legs,trial,true,journeyBudget(700000))}
  catch(e){if(e===adventureLimit)throw Error('行程が長すぎて表示できません。');throw e}
}
