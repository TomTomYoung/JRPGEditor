import { storyTick,storyEnd,resolvePoint } from './studio-story.mjs';
import { maxMP, monster, blows, spellHit, learn, roll, drawFoe, encounterEntries, equipment } from './studio-combat.mjs';
import { speak } from './studio-logic.mjs';
import { byId,idOf,spawn,openCell,portal,target,note,passItem,cost,route } from './studio-world.mjs';

export const hasPass=s=>s.items.includes(passItem)||s.items.includes('magic_key');
export const maxHP=level=>24+6*level;
export const rate=(m,c)=>m.gameplay.encounter_enabled?(c.encounter_rate??m.gameplay.default_encounter_rate??0)/255:0;
export function tileLoss(p,m,i,level=p.level,gear=p.combat){
  const c=m.cells[i];
  if(c.event?.type==='boss'){
    const e=monster(p,note(p,m,i)?.foe);
    return cost(c)+blows(p,level,e,gear).loss;
  }
  if(c.event||!rate(m,c))return cost(c);
  let sum=0,weights=0;
  for(const {monster_id,weight} of encounterEntries(m,c)){
    sum+=weight*blows(p,level,monster(p,monster_id),gear).loss;
    weights+=weight;
  }
  return cost(c)+rate(m,c)*sum/weights;
}
export function forecast(p,m,path,level=p.level,gear=p.combat){
  let damage=0,battles=0,expected=0;
  for(const i of path.slice(1)){
    const c=m.cells[i];damage+=cost(c);
    battles+=c.event?Number(c.event.type==='boss'):rate(m,c);
    expected+=tileLoss(p,m,i,level,gear);
  }
  return {damage,battles,expected};
}
export function begin(p,m=byId(p,p.entry),i=spawn(m),pass=false){
  if(!openCell(m.cells[i],pass))throw Error('開始位置が通れません。開始マスを変更してください。');
  const request=p.notes.find(n=>n.need);
  const s={map:idOf(m),i,dir:m.gameplay.start_position.facing,steps:0,level:p.level,hp:maxHP(p.level),xp:0,gold:10,items:pass?['薬草',passItem]:['薬草'],
    mp:maxMP(p.level),weapon:p.combat.weapon,armor:p.combat.armor,owned:[p.combat.weapon,p.combat.armor].filter(Boolean),
    opened:[],paid:[],met:[],won:[],flags:[],seed:719,battle:null,
    message:request?'最初の依頼人は'+byId(p,request.map).metadata.name+'の'+(byId(p,request.map).cells[request.i].event?.npc_id||'人物')+'。地図上の目的地を選んでください。':'行き先を押して移動。足元の仕掛けを調べられます。'};
  if(p.scenario?.intro)s.message=p.scenario.intro;
  storyTick(p,s,'start');
  return s;
}
function key(s){return JSON.stringify([s.map,s.i])}
function grant(s,item){if(item&&(!s.items.includes(item)||item==='薬草'))s.items.push(item)}
function fight(s,e,boss=false){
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
  const battle=s.battle,from=key(s),gate=portal(byId(p,s.map).cells[s.i].event);
  performAction(p,s,action);
  if(!p.scenario)return;
  if(battle&&!s.battle&&action!=='escape')storyTick(p,s,'win');
  else if(from!==key(s)&&gate)storyTick(p,s,'enter');
  else if(action==='inspect'&&!battle&&!gate)storyTick(p,s,'use');
  else if(!s.battle)storyTick(p,s,'auto');
}
function performAction(p,s,action){
  const m=byId(p,s.map),e=m.cells[s.i].event,n=note(p,m,s.i)||{},k=key(s);
  if(s.hp<=0||s.dialog)return;
  let spell;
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
  if(action==='heal'){
    const i=s.items.indexOf('薬草');
    if(i<0||s.hp===maxHP(s.level)){s.message=i<0?'薬草がありません。':'HPは満タンです。';return}
    s.items.splice(i,1);s.hp=Math.min(maxHP(s.level),s.hp+20);s.message='薬草で回復。';return;
  }
  if(s.battle){
    if(action==='escape'&&!s.battle.boss){s.battle=null;s.message='逃げ切った。';return}
    if(action!=='attack'&&!spell)return;
    const enemy=s.battle;
    const {hit:physical,hurt}=blows(p,s.level,enemy,s);
    const hit=spell?spellHit(spell,enemy):physical;
    enemy.hp-=hit;enemy.turn++;
    if(s.battle.hp<=0){
      if(s.battle.boss)s.won.push(k);
      s.battle=null;s.xp+=enemy.exp;s.gold+=enemy.gold;
      s.message=enemy.name+'に勝利！ '+enemy.exp+' EXP ／ '+enemy.gold+' G';levelUp(s);
    }else{
      s.hp=Math.max(0,s.hp-hurt);s.message=(spell?spell.name+'で ':'')+hit+' ダメージを与え、'+hurt+' 受けた。';
    }
    return;
  }
  if(!e){s.message='足元に仕掛けはありません。';return}
  if(portal(e)){
    const t=target(p,e);
    if(!t||!openCell(t.m.cells[t.i],hasPass(s))){s.message='移動先に入れません。';return}
    s.map=idOf(t.m);s.i=t.i;s.message=t.m.metadata.name+' に到着。もう一度調べると足元の仕掛けを使えます。';
    if(t.m.cells[t.i].event?.type==='boss'&&!s.won.includes(key(s)))act(p,s);
    return;
  }
  switch(e.type){
    case 'npc':{
      let text=n.text||e.dialog_id||'こんにちは。';
      if(!s.met.includes(k)){s.met.push(k);if(n.give&&!n.exchange){grant(s,n.give);text+=' 【'+n.give+'を受け取った】'}}
      if(s.paid.includes(k))text=n.after||'ありがとう。';
      else if(n.need&&s.items.includes(n.need)){
        s.items.splice(s.items.indexOf(n.need),1);s.paid.push(k);s.gold+=n.reward||0;
        text=(n.after||'ありがとう。')+'　依頼達成！ 報酬 '+(n.reward||0)+' G';
        if(n.exchange&&n.give){grant(s,n.give);text+=' 【'+n.give+'を受け取った】'}
      }
      s.message=e.npc_id+'「'+text+'」';speak(s,n.tree);break;
    }
    case 'chest':
      if(s.opened.includes(k)){s.message='宝箱は空です。';break}
      grant(s,e.item_id);s.gold+=e.gold||0;s.opened.push(k);
      s.message='宝箱から '+(e.item_id||'')+' '+(e.gold||0)+' G を入手！';
      if(n.gear&&!s.owned.includes(n.gear)){
        s.owned.push(n.gear);s.message+='　'+equipment(p,n.gear).name+'を入手。';
      }
      break;
    case 'sign':s.message=n.text||e.text_id;break;
    case 'door':s.message='通行証を確認しました。';break;
    case 'shop':
      if(s.gold<5){s.message='薬草には5 G必要です。';break}
      s.gold-=5;grant(s,'薬草');s.message='薬草を5 Gで買った。';break;
    case 'inn':case 'healer':
      if(s.gold<e.price){s.message='回復には '+e.price+' G必要です。';break}
      s.gold-=e.price;s.hp=maxHP(s.level);s.mp=maxMP(s.level);s.message='HP・MP全回復。'+e.price+' G 支払った。';break;
    case 'boss':
      if(s.won.includes(k)){s.message='すでに倒した。';break}
      fight(s,{...monster(p,n.foe),name:e.battle_id||monster(p,n.foe).name},true);break;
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
  s.i=j;s.steps++;s.dir=c.x>a.x?'E':c.x<a.x?'W':c.y>a.y?'S':'N';
  s.hp=Math.max(0,s.hp-cost(c));
  if(!s.hp)return false;
  if(c.event?.type==='boss'&&!s.won.includes(key(s))){act(p,s);return false}
  s.message=cost(c)?'地形ダメージ −'+cost(c):c.event?'足元を調べられます。':'移動しました。';
  if(storyTick(p,s,'touch')||storyEnd(p,s))return false;
  if(!c.event&&rate(m,c)){
    if(roll(s)<rate(m,c)){fight(s,drawFoe(p,m,c,s));return false}
  }
  return true;
}
export function travel(p,s,j){
  if(s.dialog||s.battle||s.hp<=0)return;
  const m=byId(p,s.map),path=route(m,s.i,j,hasPass(s));
  if(!path.length){s.message=!hasPass(s)&&route(m,s.i,j,true).length?'関所を通るには通行証が必要です。':'そこへは行けません。';return}
  for(const i of path.slice(1))if(!step(p,s,i))return;
  const e=m.cells[s.i].event;
  // Purchases and healing always require a separate confirmation.
  if(e?!['shop','inn','healer'].includes(e.type):p.scenario?.rules.some(r=>r.trigger==='use'&&r.at===key(s)))act(p,s);
}

// Resolve by map id and cell, including reachable exits only. Keep the first
// interaction on the route so walking never silently traverses a portal.
export function storyDirection(p,s,goal){
  if(!goal?.target)return -1;
  const dest=resolvePoint(p,goal.target);
  if(!dest)return -1;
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
