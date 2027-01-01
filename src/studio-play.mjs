import { initUnits,individual,recoverUnits,teamUnits } from './studio-growth.mjs';
import { startSkirmish,terrainHit,performTurn,groupLoss } from './studio-turns.mjs';
import { initialGoods,goodsById,goodsName,canReceive,useGoods,tradeGoods } from './studio-goods.mjs';
import { eventAt,eventOrigin,eventPosition,placeId } from './studio-stage.mjs';
import { setupParty,partyStep,activeParty } from './studio-party.mjs';
import { storyTick,storyEnd,resolvePoint } from './studio-story.mjs';
import { maxMP, monster, blows, spellHit, learn, roll, drawFoe, encounterEntries, equipment } from './studio-combat.mjs';
import { speak } from './studio-logic.mjs';
import { byId,idOf,spawn,openCell,portal,target,note,passItem,cost,route } from './studio-world.mjs';

export const hasPass=s=>s.items.includes(passItem)||s.items.includes('magic_key');
export const maxHP=level=>24+6*level;
export const rate=(m,c)=>m.gameplay.encounter_enabled?(c.encounter_rate??m.gameplay.default_encounter_rate??0)/255:0;
export function tileLoss(p,m,i,level=p.level,gear=p.combat,cache){
  const c=m.cells[i];
  const loss=e=>{
    if(!individual(p))return blows(p,level,e,gear).loss;
    if(cache?.has(e.id))return cache.get(e.id);
    const n=groupLoss(p,e,gear);cache?.set(e.id,n);return n;
  };
  const ground=cost(c)*(individual(p)&&cost(c)?(gear.units?teamUnits(gear).filter(u=>u.hp).length:1+Math.min(3,p.members?.filter(a=>a.start).length||0)):1);
  if(c.event?.type==='boss'){
    const e=monster(p,note(p,m,i)?.foe);
    return ground+loss(e);
  }
  if(c.event||!rate(m,c))return ground;
  let sum=0,weights=0;
  for(const {monster_id,weight} of encounterEntries(m,c)){
    const e=monster(p,monster_id);
    sum+=weight*loss(e);
    weights+=weight;
  }
  return ground+rate(m,c)*sum/weights;
}
export function forecast(p,m,path,level=p.level,gear=p.combat){
  let damage=0,battles=0,expected=0;
  const cache=new Map();
  for(const i of path.slice(1)){
    const c=m.cells[i];damage+=cost(c);
    battles+=c.event?Number(c.event.type==='boss'):rate(m,c);
    expected+=tileLoss(p,m,i,level,gear,cache);
  }
  return {damage,battles,expected};
}
export function begin(p,m=byId(p,p.entry),i=spawn(m),pass=false){
  if(!openCell(m.cells[i],pass))throw Error('開始位置が通れません。開始マスを変更してください。');
  const request=p.notes.find(n=>n.need);
  const s={map:idOf(m),i,dir:m.gameplay.start_position.facing,steps:0,level:p.level,hp:maxHP(p.level),xp:0,gold:10,items:initialGoods(p),
    mp:maxMP(p.level),weapon:p.combat.weapon,armor:p.combat.armor,owned:[p.combat.weapon,p.combat.armor].filter(Boolean),
    opened:[],paid:[],met:[],won:[],flags:[],seed:719,battle:null,
    message:request?'最初の依頼人は'+byId(p,request.map).metadata.name+'の'+(byId(p,request.map).cells[request.i].event?.npc_id||'人物')+'。地図上の目的地を選んでください。':'行き先を押して移動。足元の仕掛けを調べられます。'};
  if(pass&&!s.items.includes(passItem))s.items.push(passItem);
  setupParty(p,s);if(individual(p))initUnits(p,s);
  if(p.scenario?.intro)s.message=p.scenario.intro;
  storyTick(p,s,'start');
  return s;
}
function key(s){return JSON.stringify([s.map,s.i])}
function grant(p,s,item){
  if(!item)return true;
  if(!canReceive(p,s.items,item)){s.message=goodsName(p,item)+'はこれ以上持てません。';return false}
  if(!s.items.includes(item)||goodsById(p,item))s.items.push(item);
  return true;
}
function fight(p,s,e,boss=false){
  if(s.units)return startSkirmish(p,s,e,boss);
  s.battle={...e,max:e.hp,boss,turn:1};
  s.message=e.name+'が現れた！';
}
function levelUp(s){
  while(s.level<30&&s.xp>=s.level*12){
    s.xp-=s.level*12;s.level++;s.hp=maxHP(s.level);s.mp=maxMP(s.level);s.message+=' Lv.'+s.level+' に成長、HP・MP全回復！';
  }
}
export function act(p,s,action='inspect'){
  if(s.hp<=0||s.dialog)return;
  const source=eventOrigin(s,s.i),interaction=placeId(s.map,source<0?s.i:source);
  const battle=s.battle,from=key(s),gate=portal(byId(p,s.map).cells[s.i].event);
  if(s.units&&(s.battle||typeof action==='object'||action==='heal'||/^(item|spell|assist):/.test(action))){
    let cmd=action;
    if(typeof action==='string'){
      if(action.startsWith('spell:'))cmd={type:'skill',id:action.slice(6)};
      else if(action.startsWith('item:')||action==='heal')cmd={type:'item',id:action==='heal'?'薬草':action.slice(5)};
      else cmd={type:action};
    }
    if(!performTurn(p,s,cmd)){s.message='対象・行動順・残りMPを確認してください。';return}
    action=cmd.type;
  }else if(typeof action==='string')performAction(p,s,action);
  else return;
  if(!p.scenario)return;
  if(battle&&!s.battle&&action!=='escape')storyTick(p,s,'win');
  else if(from!==key(s)&&gate)storyTick(p,s,'enter');
  else if(action==='inspect'&&!battle&&!gate&&source>=0)storyTick(p,s,'use',interaction);
  else if(!s.battle)storyTick(p,s,'auto');
}
function performAction(p,s,action){
  const m=byId(p,s.map),source=eventOrigin(s,s.i),e=eventAt(m,s,s.i),n=note(p,m,source)||{},k=placeId(s.map,source);
  if(s.hp<=0||s.dialog)return;
  let spell,assist,damageItem;
  if(action.startsWith('buyItem:')||action.startsWith('sellItem:')){
    if(e?.type==='shop')tradeGoods(p,s,action.slice(action.indexOf(':')+1),action.startsWith('buy'));
    return;
  }
  if(action==='heal'||action.startsWith('item:')){
    damageItem=useGoods(p,s,action==='heal'?'薬草':action.slice(5),maxHP(s.level),maxMP(s.level));
    if(!damageItem)return;
  }
  if(action.startsWith('assist:')){
    assist=activeParty(p,s).find(a=>a.id===action.slice(7));
    if(!assist||!s.battle||s.battle.support?.includes(assist.id)||!assist.strength)return;
    if(assist.skill==='mend'&&s.hp===maxHP(s.level)){s.message='HPは満タンです。';return}
    (s.battle.support??=[]).push(assist.id);
    if(assist.skill==='mend'){
      const n=Math.min(assist.strength,maxHP(s.level)-s.hp);
      s.hp+=n;s.message=assist.name+'の'+assist.command+'で '+n+' HP 回復。';return;
    }
  }
  if(action.startsWith('spell:')){
    spell=learn(p,s).find(a=>a.id===action.slice(6));
    if(!spell||spell.mp>s.mp){s.message='未習得か、MPが足りません。';return}
    if(spell.kind==='mend'){
      if(s.hp===maxHP(s.level)){s.message='HPは満タンです。';return}
      const amount=Math.min(maxHP(s.level)-s.hp,spell.power);
      s.mp-=spell.mp;s.hp+=amount;s.message=spell.name+'で '+amount+' HP 回復。';return;
    }
    if(!s.battle){s.message='攻撃魔法は戦闘中に使えます。';return}
    s.mp-=spell.mp;
  }
  if(s.battle){
    if(action==='escape'&&!s.battle.boss){s.battle=null;s.message='逃げ切った。';return}
    if(action!=='attack'&&!spell&&!assist&&!damageItem)return;
    const enemy=s.battle;
    const {hit:physical,hurt}=blows(p,s.level,enemy,s);
    const hit=damageItem?damageItem.amount:assist?assist.strength:spell?spellHit(spell,enemy):physical;
    enemy.hp-=hit;enemy.turn++;
    if(s.battle.hp<=0){
      if(s.battle.boss)s.won.push(k);
      s.battle=null;s.xp+=enemy.exp;s.gold+=enemy.gold;
      s.message=enemy.name+'に勝利！ '+enemy.exp+' EXP ／ '+enemy.gold+' G';levelUp(s);
    }else{
      s.hp=Math.max(0,s.hp-hurt);s.message=(damageItem?damageItem.name+'で ':assist?assist.name+'の'+assist.command+'で ':spell?spell.name+'で ':'')+hit+' ダメージを与え、'+hurt+' 受けた。';
    }
    return;
  }
  if(!e){s.message='足元に仕掛けはありません。';return}
  if(portal(e)){
    const t=target(p,e);
    if(!t||!openCell(t.m.cells[t.i],hasPass(s))){s.message='移動先に入れません。';return}
    s.trail=[];s.map=idOf(t.m);s.i=t.i;s.message=t.m.metadata.name+' に到着。もう一度調べると足元の仕掛けを使えます。';
    if(t.m.cells[t.i].event?.type==='boss'&&!s.won.includes(key(s)))act(p,s);
    return;
  }
  switch(e.type){
    case 'npc':{
      s.speaker=k;
      let text=n.text||e.dialog_id||'こんにちは。';
      if(!s.met.includes(k)){
        if(n.give&&!n.exchange){
          if(!grant(p,s,n.give))return;
          text+=' 【'+goodsName(p,n.give)+'を受け取った】';
        }
        s.met.push(k);
      }
      if(s.paid.includes(k))text=n.after||'ありがとう。';
      else if(n.need&&s.items.includes(n.need)){
        if(n.exchange&&n.give!==n.need&&!canReceive(p,s.items,n.give)){s.message=goodsName(p,n.give)+'はこれ以上持てません。';return}
        s.items.splice(s.items.indexOf(n.need),1);s.paid.push(k);s.gold+=n.reward||0;
        text=(n.after||'ありがとう。')+'　依頼達成！ 報酬 '+(n.reward||0)+' G';
        if(n.exchange&&n.give){grant(p,s,n.give);text+=' 【'+goodsName(p,n.give)+'を受け取った】'}
      }
      s.message=e.npc_id+'「'+text+'」';speak(s,n.tree);break;
    }
    case 'chest':
      if(s.opened.includes(k)){s.message='宝箱は空です。';break}
      if(!grant(p,s,e.item_id))return;
      s.gold+=e.gold||0;s.opened.push(k);
      s.message='宝箱から '+(goodsName(p,e.item_id)||'')+' '+(e.gold||0)+' G を入手！';
      if(n.gear&&!s.owned.includes(n.gear)){
        s.owned.push(n.gear);s.message+='　'+equipment(p,n.gear).name+'を入手。';
      }
      break;
    case 'sign':s.message=n.text||e.text_id;break;
    case 'door':s.message='通行証を確認しました。';break;
    case 'shop':
      tradeGoods(p,s,'薬草',true);break;
    case 'inn':case 'healer':
      if(s.gold<e.price){s.message='回復には '+e.price+' G必要です。';break}
      s.gold-=e.price;
      if(s.units)recoverUnits(p,s);else{s.hp=maxHP(s.level);s.mp=maxMP(s.level)}
      s.message='HP・MP全回復。'+e.price+' G 支払った。';break;
    case 'boss':
      if(s.won.includes(k)){s.message='すでに倒した。';break}
      fight(p,s,{...monster(p,n.foe),name:e.battle_id||monster(p,n.foe).name},true);break;
    case 'quest_flag':
      s.flags=s.flags.filter(f=>f!==e.flag_id);if(e.value)s.flags.push(e.flag_id);
      s.message=e.flag_id+' → '+(e.value?'有効':'無効');break;
  }
}
export function step(p,s,j){
  const m=byId(p,s.map),c=m.cells[j],a=m.cells[s.i];
  if(s.dialog||s.battle||s.hp<=0)return false;
  if(!c||Math.abs(c.x-a.x)+Math.abs(c.y-a.y)!==1||!openCell(c,hasPass(s))){
    s.message=c?.event?.type==='door'?'通行証が必要です。':'ここは歩けません。';return false;
  }
  s.dir=c.x>a.x?'E':c.x<a.x?'W':c.y>a.y?'S':'N';partyStep(s,s.dir);s.i=j;s.steps++;
  if(s.units)terrainHit(s,cost(c));else s.hp=Math.max(0,s.hp-cost(c));
  if(!s.hp)return false;
  if(c.event?.type==='boss'&&!s.won.includes(key(s))){act(p,s);return false}
  const event=eventAt(m,s,j);
  s.message=cost(c)?'地形ダメージ −'+cost(c):event?'足元を調べられます。':'移動しました。';
  if(storyTick(p,s,'touch')||storyEnd(p,s))return false;
  if(!event&&rate(m,c)){
    if(roll(s)<rate(m,c)){fight(p,s,drawFoe(p,m,c,s));return false}
  }
  return true;
}
export function travel(p,s,j){
  if(s.dialog||s.battle||s.hp<=0)return;
  const m=byId(p,s.map),path=route(m,s.i,j,hasPass(s));
  if(!path.length){s.message=!hasPass(s)&&route(m,s.i,j,true).length?'関所を通るには通行証が必要です。':'そこへは行けません。';return}
  for(const i of path.slice(1))if(!step(p,s,i))return;
  const e=eventAt(m,s,s.i);
  // Purchases and healing always require a separate confirmation.
  if(e?!['shop','inn','healer'].includes(e.type):p.scenario?.rules.some(r=>r.trigger==='use'&&r.at===key(s)))act(p,s);
}

// Resolve by map id and cell, including reachable exits only. Keep the first
// interaction on the route so walking never silently traverses a portal.
export function storyDirection(p,s,goal){
  if(!goal?.target)return -1;
  const dest=resolvePoint(p,goal.target);
  if(!dest)return -1;
  if(dest.m.metadata.map_id===s.map&&dest.cell.event?.type==='npc')dest.i=eventPosition(s,dest.i);
  const pass=hasPass(s),seen=new Map(),queue=[];
  const push=(m,i,first)=>{
    if(!openCell(m.cells[i],pass))return;
    if(!seen.has(m))seen.set(m,new Uint8Array(m.cells.length));
    if(seen.get(m)[i])return;
    seen.get(m)[i]=1;queue.push({m,i,first});
  };
  push(byId(p,s.map),s.i,null);
  for(const {m,i,first} of queue){
    if(m===dest.m&&i===dest.i)return first??i;
    const c=m.cells[i],w=m.size.width;
    if(portal(c.event)){
      const to=target(p,c.event);
      if(to)push(to.m,to.i,first??i);
    }
    if(c.x)push(m,i-1,first);
    if(c.x<w-1)push(m,i+1,first);
    push(m,i-w,first);push(m,i+w,first);
  }
  return -1;
}
