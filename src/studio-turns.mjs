import { leaderId,unitName,unitOf,teamUnits,unitStats,unitSkills,conditions,syncUnits,gainUnitXP,initUnits,replaceFallen } from './studio-growth.mjs';
import { monster,roll,spellHit } from './studio-combat.mjs';
import { goodsById,canReceive,goodsName } from './studio-goods.mjs';

export const actorName=(p,u)=>u.foe?u.name:unitName(p,u.id);
export const actorStats=(p,u)=>u.foe?{...u,hp:u.max}:unitStats(p,u);
export const conditionText=u=>!u.hp?'戦闘不能':u.turns?conditions[u.status]+' '+u.turns:'';
export const battleActor=s=>unitOf(s,s.battle?.order[0]);
export const turnCast=(p,u)=>u.foe?p.combat.spells.filter(a=>u.skills.includes(a.id)):unitSkills(p,u);
const healingKind=k=>['mend','cure','revive','mana'].includes(k);
const resetCondition=u=>{u.turns=0;u.status='healthy'};
const damageUnit=(u,n)=>{u.hp=Math.max(0,u.hp-n);if(!u.hp)resetCondition(u)};
const living=a=>a.filter(u=>u.hp>0);

export function terrainHit(s,amount){
  for(const u of teamUnits(s))damageUnit(u,amount);
  replaceFallen(s);
}
export function enemyGroup(p,e){
  const group=[e,...(e.tactics?.escorts||[]).map(id=>monster(p,id))];
  return group.map((a,i)=>({
    ...a,id:'#'+i,source:a.id,foe:true,name:group.length>1?String.fromCharCode(65+i)+' '+a.name:a.name,
    hp:a.hp,max:a.hp,mp:a.tactics?.mp??0,speed:a.tactics?.speed??7,skills:a.tactics?.skills??[],status:'healthy',turns:0
  }));
}
export function initiative(p,s){
  return living([...teamUnits(s),...s.battle.foes])
    .map(u=>({id:u.id,speed:actorStats(p,u).speed})).sort((a,b)=>b.speed-a.speed).map(a=>a.id);
}
export function startSkirmish(p,s,e,boss=false){
  const foes=enemyGroup(p,e);
  s.battle={name:e.name,boss,foes,turn:1,round:1,order:[],log:[],exp:foes.reduce((n,a)=>n+a.exp,0),gold:foes.reduce((n,a)=>n+a.gold,0)};
  s.battle.order=initiative(p,s);
  const lines=[foes.map(a=>a.name).join('、')+'が現れた！'];
  advanceTurns(p,s,lines);
}
export function abilityFor(p,s,u,cmd){
  if(!u?.hp)return;
  if(cmd.type==='attack'&&s.battle)return {kind:'physical',name:'攻撃'};
  if(cmd.type==='skill'){
    const a=turnCast(p,u).find(a=>a.id===cmd.id);
    if(a&&a.mp<=u.mp&&(s.battle||healingKind(a.kind)))return a;
  }
  if(cmd.type==='item'&&!u.foe){
    const a=goodsById(p,cmd.id);
    if(!a||!s.items.includes(cmd.id)||a.effect==='none'||(a.timing!=='both'&&a.timing!==(s.battle?'battle':'field')))return;
    const skill=a.effect==='skill'?p.combat.spells.find(t=>t.id===a.skillId):null;
    const kind=skill?.kind??({hp:'mend',mp:'mana',damage:'fixed',flag:'flag'})[a.effect];
    if(!kind||kind==='flag'&&s.flags.includes(a.flag)||!s.battle&&!healingKind(kind)&&kind!=='flag')return;
    return {kind,name:a.name,power:skill?.power??a.amount,item:a};
  }
}
export function turnTargets(p,s,u,cmd){
  const a=abilityFor(p,s,u,cmd);
  if(!a)return [];
  const allies=teamUnits(s,!s.battle),foes=s.battle?.foes||[];
  const friendly=u.foe?foes:allies,hostile=u.foe?allies:foes;
  if(a.kind==='flag')return [u];
  if(a.kind==='revive')return friendly.filter(t=>!t.hp);
  if(a.kind==='cure')return living(friendly).filter(t=>t.turns);
  if(a.kind==='mend')return living(friendly).filter(t=>t.hp<actorStats(p,t).hp);
  if(a.kind==='mana')return living(friendly).filter(t=>t.mp<actorStats(p,t).mp);
  if(a.kind==='sleep'||a.kind==='poison')return living(hostile).filter(t=>!t.turns);
  return living(hostile);
}
export function turnAmount(p,u,t,a){
  if(a.kind==='physical')return Math.max(1,actorStats(p,u).attack-actorStats(p,t).defense);
  if(a.kind==='strike')return spellHit(a,t);
  if(a.kind==='mend'||a.kind==='revive')return Math.min(a.power,actorStats(p,t).hp-t.hp);
  if(a.kind==='mana')return Math.min(a.power,actorStats(p,t).mp-t.mp);
  if(a.kind==='sleep'||a.kind==='poison')return Math.min(9,a.power);
  return a.power??0;
}
function resolveAbility(p,s,u,cmd,lines){
  const a=abilityFor(p,s,u,cmd),targets=turnTargets(p,s,u,cmd);
  const t=cmd.target===undefined?targets[0]:targets.find(v=>v.id===cmd.target);
  if(!a||!t)return false;
  if(a.item?.kind==='consumable')s.items.splice(s.items.indexOf(a.item.id),1);
  if(cmd.type==='skill')u.mp-=a.mp;
  const n=turnAmount(p,u,t,a);
  let result;
  switch(a.kind){
    case 'flag':s.flags.push(a.item.flag);result=a.item.flag+' オン';break;
    case 'mana':t.mp+=n;result='MP +'+n;break;
    case 'revive':case 'mend':t.hp+=n;result=(a.kind==='revive'?'蘇生 ':'')+'HP +'+n;break;
    case 'cure':resetCondition(t);result='状態回復';break;
    case 'sleep':case 'poison':t.status=a.kind;t.turns=n;result=conditionText(t);break;
    default:damageUnit(t,n);result='−'+n+(t.hp?'':' 戦闘不能');
  }
  lines.push(actorName(p,u)+'の'+a.name+' → '+actorName(p,t)+' '+result);
  return true;
}
function victory(p,s,lines){
  const b=s.battle;
  if(b.boss)s.won.push(JSON.stringify([s.map,s.i]));
  s.gold+=b.gold;
  lines.push('勝利！ 生存中の前衛に各 '+b.exp+' EXP ／ '+b.gold+' G');
  for(const u of living(teamUnits(s))){
    const msg=gainUnitXP(p,u,b.exp);if(msg)lines.push(msg);
  }
  for(const e of b.foes){
    const id=e.tactics?.drop;if(!id)continue;
    if(canReceive(p,s.items,id)){s.items.push(id);lines.push(goodsName(p,id)+' 入手')}
    else lines.push(goodsName(p,id)+' は所持上限です');
  }
  s.battle=null;syncUnits(s);
}
function enemyMove(p,s,u,lines){
  // Use the same targeting and costs as players, including healing and revival.
  const options=turnCast(p,u).map(a=>({type:'skill',id:a.id})).filter(a=>turnTargets(p,s,u,a).length);
  const cmd=options.length&&roll(s)<.65?options[Math.floor(roll(s)*options.length)]:{type:'attack'};
  const targets=turnTargets(p,s,u,cmd);
  cmd.target=targets[Math.floor(roll(s)*targets.length)].id;
  resolveAbility(p,s,u,cmd,lines);
}
function advanceTurns(p,s,lines){
  const b=s.battle;
  while(true){
    replaceFallen(s);
    if(!s.hp)break;
    if(!living(b.foes).length){victory(p,s,lines);break}
    if(!b.order.length){
      b.round++;b.order=initiative(p,s);
    }
    const id=b.order[0],u=[...teamUnits(s),...b.foes].find(a=>a.id===id);
    if(!u?.hp){b.order.shift();continue}
    if(u.turns){
      const sleep=u.status==='sleep';
      if(sleep)lines.push(actorName(p,u)+'は眠っている');
      else{
        const n=Math.max(1,Math.ceil(actorStats(p,u).hp/10));
        damageUnit(u,n);lines.push(actorName(p,u)+' 毒 −'+n+(u.hp?'':' 戦闘不能'));
      }
      if(u.turns>0){u.turns--;if(!u.turns)resetCondition(u)}
      if(sleep||!u.hp){b.order.shift();continue}
    }
    if(!u.foe)break;
    b.order.shift();enemyMove(p,s,u,lines);
  }
  syncUnits(s);
  b.log.push(...lines);b.log=b.log.slice(-40);
  s.message=lines.join('　');
}
export function performTurn(p,s,cmd){
  if(!s.hp||s.dialog||!cmd||typeof cmd!=='object')return false;
  const b=s.battle,all=teamUnits(s,!b),u=b?battleActor(s):all.find(a=>a.id===cmd.actor)??(cmd.actor===undefined?living(all)[0]:null);
  if(!u?.hp||!all.includes(u)||cmd.actor!==undefined&&cmd.actor!==u.id)return false;
  const lines=[];
  if(cmd.type==='escape'&&b&&!b.boss){s.battle=null;s.message='逃げ切った。';return true}
  if(cmd.type==='swap'&&b){
    const i=s.party.indexOf(cmd.out),j=s.party.indexOf(cmd.target);
    if(i<0||i>=3||j<3||!unitOf(s,cmd.target).hp)return false;
    [s.party[i],s.party[j]]=[s.party[j],s.party[i]];
    b.order=b.order.filter(key=>key!==cmd.out||key===u.id);
    lines.push(unitName(p,cmd.out)+' → '+unitName(p,cmd.target)+' に交代。次のラウンドから行動。');
  }else if(!resolveAbility(p,s,u,cmd,lines))return false;
  if(b){b.turn++;b.order.shift();advanceTurns(p,s,lines)}
  else{syncUnits(s);s.message=lines.join('　')}
  return true;
}

// The solver proposes legal commands. The game alone resolves their effects.
export function recoveryCommand(p,s,cost=0){
  const front=teamUnits(s),casters=s.battle?[battleActor(s)]:living(front);
  const urgent=living(front).filter(u=>u.hp<=cost||u.hp*3<=unitStats(p,u).hp).sort((a,b)=>a.hp-b.hp);
  const items=[...new Set(s.items)].map(id=>({type:'item',id}));
  for(const u of casters){
    const moves=[...unitSkills(p,u).map(a=>({type:'skill',id:a.id})),...items];
    for(const cmd of moves){
      const a=abilityFor(p,s,u,cmd);
      if(!a||!['mend','revive','cure'].includes(a.kind))continue;
      const targets=turnTargets(p,s,u,cmd),target=a.kind==='mend'?urgent.find(v=>targets.includes(v)):targets.find(t=>front.includes(t));
      if(target)return {...cmd,actor:u.id,target:target.id};
    }
  }
}
export function chooseTurn(p,s,style){
  const u=battleActor(s),b=s.battle;
  const target=living(b.foes).sort((a,b)=>a.hp-b.hp)[0];
  const attack={type:'attack',target:target.id,actor:u.id};
  let score=turnAmount(p,u,target,{kind:'physical'}),best=attack;
  if(style==='blade'||score>=target.hp)return attack;
  if(style==='survive'&&b.round%3!==0){
    const revive=recoveryCommand(p,s);if(revive)return revive;
    const out=teamUnits(s).find(a=>a.id!==leaderId&&!a.hp),reserve=s.party.slice(3).find(id=>unitOf(s,id).hp);
    if(out&&reserve)return {type:'swap',out:out.id,target:reserve};
  }
  for(const a of unitSkills(p,u))if(a.kind==='strike'&&a.mp<=u.mp){
    const n=turnAmount(p,u,target,a);
    if(n>score){score=n;best={type:'skill',id:a.id,actor:u.id,target:target.id}}
  }
  return best;
}

// One independent physical-only estimate for map shading. No live state or
// random stream is mutated. Detailed route checks use actual play instead.
export function groupLoss(p,e,loadout){
  const s=loadout.units?loadout:{party:(p.members||[]).filter(a=>a.start).map(a=>a.id)};
  if(!s.units)initUnits(p,s);
  const foes=enemyGroup(p,e),team=living(teamUnits(s)).map(u=>({...unitStats(p,u),hp:u.hp}));
  const order=[...team,...foes].sort((a,b)=>b.speed-a.speed);
  let loss=0;
  for(let round=0;round<256&&living(team).length&&living(foes).length;round++){
    for(const a of order)if(a.hp){
      const t=(a.foe?team:foes).find(x=>x.hp);
      if(!t)break;
      const n=Math.min(t.hp,Math.max(1,a.attack-t.defense));
      if(a.foe)loss+=n;t.hp-=n;
    }
  }
  return loss;
}
