import { speak } from './studio-logic.mjs';
import { byId,idOf,spawn,openCell,portal,target,note,passItem,cost,route } from './studio-world.mjs';

export const hasPass=s=>s.items.includes(passItem)||s.items.includes('magic_key');
export const maxHP=level=>24+6*level;
export const rate=(m,c)=>m.gameplay.encounter_enabled?(c.encounter_rate??m.gameplay.default_encounter_rate??0)/255:0;
export function blows(p,level){
  const e=p.enemy;
  const hit=Math.max(1,7+level*2-e.defense),hurt=Math.max(1,e.attack-level);
  return {hit,hurt,loss:Math.max(0,Math.ceil(e.hp/hit)-1)*hurt};
}
export function forecast(p,m,path){
  const loss=blows(p,p.level).loss;
  let damage=0,battles=0;
  for(const i of path.slice(1)){
    const c=m.cells[i];damage+=cost(c);if(!c.event)battles+=rate(m,c);
  }
  return {damage,battles,expected:damage+loss*battles};
}
export function begin(p,m=byId(p,p.entry),i=spawn(m)){
  if(!openCell(m.cells[i],false))throw Error('開始位置が通れません。開始マスを変更してください。');
  const request=p.notes.find(n=>n.need);
  return {map:idOf(m),i,dir:m.gameplay.start_position.facing,steps:0,level:p.level,hp:maxHP(p.level),xp:0,gold:10,items:['薬草'],
    opened:[],paid:[],met:[],won:[],flags:[],seed:719,battle:null,
    message:request?'最初の依頼人は'+byId(p,request.map).metadata.name+'の'+(byId(p,request.map).cells[request.i].event?.npc_id||'人物')+'。地図上の目的地を選んでください。':'行き先を押して移動。足元の仕掛けを調べられます。'};
}
function key(s){return JSON.stringify([s.map,s.i])}
function grant(s,item){if(item&&(!s.items.includes(item)||item==='薬草'))s.items.push(item)}
function fight(p,s,name,boss=false){
  s.battle={name,hp:p.enemy.hp,boss};
  s.message=name+'が現れた！';
}
function levelUp(s){
  while(s.level<30&&s.xp>=s.level*12){
    s.xp-=s.level*12;s.level++;s.hp=maxHP(s.level);s.message+=' Lv.'+s.level+' に成長、HP全回復！';
  }
}
export function act(p,s,action='inspect'){
  const m=byId(p,s.map),e=m.cells[s.i].event,n=note(p,m,s.i)||{},k=key(s);
  if(s.hp<=0||s.dialog)return;
  if(action==='heal'){
    const i=s.items.indexOf('薬草');
    if(i<0||s.hp===maxHP(s.level)){s.message=i<0?'薬草がありません。':'HPは満タンです。';return}
    s.items.splice(i,1);s.hp=Math.min(maxHP(s.level),s.hp+20);s.message='薬草で回復。';return;
  }
  if(s.battle){
    if(action==='escape'&&!s.battle.boss){s.battle=null;s.message='逃げ切った。';return}
    if(action!=='attack')return;
    const {hit,hurt}=blows(p,s.level);s.battle.hp-=hit;
    if(s.battle.hp<=0){
      if(s.battle.boss)s.won.push(k);
      s.battle=null;s.xp+=p.enemy.exp;s.gold+=p.enemy.gold;
      s.message='勝利！ '+p.enemy.exp+' EXP ／ '+p.enemy.gold+' G';levelUp(s);
    }else{
      s.hp=Math.max(0,s.hp-hurt);s.message=hit+' ダメージを与え、'+hurt+' 受けた。';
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
      if(!s.met.includes(k)){s.met.push(k);if(n.give){grant(s,n.give);text+=' 【'+n.give+'を受け取った】'}}
      if(s.paid.includes(k))text=n.after||'ありがとう。';
      else if(n.need&&s.items.includes(n.need)){
        s.items.splice(s.items.indexOf(n.need),1);s.paid.push(k);s.gold+=n.reward||0;
        text=(n.after||'ありがとう。')+'　依頼達成！ 報酬 '+(n.reward||0)+' G';
      }
      s.message=e.npc_id+'「'+text+'」';speak(s,n.tree);break;
    }
    case 'chest':
      if(s.opened.includes(k)){s.message='宝箱は空です。';break}
      grant(s,e.item_id);s.gold+=e.gold||0;s.opened.push(k);
      s.message='宝箱から '+(e.item_id||'')+' '+(e.gold||0)+' G を入手！';break;
    case 'sign':s.message=n.text||e.text_id;break;
    case 'door':s.message='通行証を確認しました。';break;
    case 'shop':
      if(s.gold<5){s.message='薬草には5 G必要です。';break}
      s.gold-=5;grant(s,'薬草');s.message='薬草を5 Gで買った。';break;
    case 'inn':case 'healer':
      if(s.gold<e.price){s.message='回復には '+e.price+' G必要です。';break}
      s.gold-=e.price;s.hp=maxHP(s.level);s.message='HP全回復。'+e.price+' G 支払った。';break;
    case 'boss':
      if(s.won.includes(k)){s.message='すでに倒した。';break}
      fight(p,s,e.battle_id,true);break;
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
  if(!c.event&&rate(m,c)){
    s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;
    if(s.seed/4294967296<rate(m,c)){fight(p,s,p.enemy.name);return false}
  }
  s.message=cost(c)?'地形ダメージ −'+cost(c):c.event?'足元を調べられます。':'移動しました。';
  return true;
}
export function travel(p,s,j){
  if(s.dialog||s.battle||s.hp<=0)return;
  const m=byId(p,s.map),path=route(m,s.i,j,hasPass(s));
  if(!path.length){s.message=!hasPass(s)&&route(m,s.i,j,true).length?'関所を通るには通行証が必要です。':'そこへは行けません。';return}
  for(const i of path.slice(1))if(!step(p,s,i))return;
  const e=m.cells[s.i].event;
  // Purchases and healing always require a separate confirmation.
  if(e&&!['shop','inn','healer'].includes(e.type))act(p,s);
}
