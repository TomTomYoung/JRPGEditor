// Project definitions and mutable player state are deliberately separate.
// Member IDs cannot contain @ or #, even in an imported v1 project.
import { goodsById } from './studio-goods.mjs';

export const leaderId='@';
export const individual=p=>p.growth?.mode==='individual';
export const growthStats={hp:'HP',mp:'MP',attack:'攻撃',defense:'守備',speed:'速さ'};
export const growthCurves={linear:'一定',early:'早熟',late:'晩成'};
export const conditions={healthy:'正常',poison:'毒',sleep:'眠り'};
export const skillKinds={strike:'魔法攻撃',mend:'HP回復',revive:'蘇生',cure:'状態回復',poison:'毒',sleep:'眠り'};
export const growthJob=(id,name)=>({id,name,hp:0,mp:0,attack:0,defense:0,speed:0,skills:[]});
export function growthProfile(p,m){
  return {job:p.growth?.jobs[0]?.id??'free',level:p.level,xp:0,curve:'linear',step:12,
    base:{hp:30,mp:8,attack:m?7+m.attack:9,defense:m?1+m.defense:1,speed:10},
    gain:{hp:6,mp:2,attack:2,defense:1,speed:1},
    weapon:m?'':p.combat.weapon,armor:m?'':p.combat.armor,status:'healthy',
    startHP:null,startMP:null,skills:m?[]:p.combat.spells.filter(a=>['strike','mend'].includes(a.kind)).map(a=>a.id)};
}
export function growthBook(p){
  const guard=growthJob('guard','衛兵'),mage=growthJob('mage','術師');
  Object.assign(guard,{hp:8,defense:2});Object.assign(mage,{mp:10,speed:2});
  return {mode:'individual',name:'主人公',hero:growthProfile(p),jobs:[growthJob('free','旅人'),guard,mage]};
}
export const foePlan=()=>({speed:7,mp:0,skills:[],drop:'',escorts:[]});
export function profileFor(p,id){
  if(id===leaderId)return p.growth.hero;
  const m=p.members.find(a=>a.id===id);
  return m.growth??growthProfile(p,m);
}
export const unitName=(p,id)=>id===leaderId?p.growth.name:p.members.find(m=>m.id===id).name;
export const unitOf=(s,id)=>s.units.find(u=>u.id===id);
export const teamUnits=(s,all=false)=>[leaderId,...s.party.slice(0,all?undefined:3)].map(id=>unitOf(s,id));
export const xpNeeded=(d,level)=>level>=30?0:d.step*level;
export function growthValues(p,d,level,gear=d){
  const job=p.growth.jobs.find(j=>j.id===d.job);
  const n=level-1,steps=d.curve==='early'?n*(2-n/29):d.curve==='late'?n*n/29:n;
  const out={};
  for(const k of Object.keys(growthStats))out[k]=d.base[k]+job[k]+Math.round(steps*d.gain[k]);
  for(const [slot,k] of [['weapon','attack'],['armor','defense']])
    out[k]+=p.combat.gear.find(g=>g.id===gear[slot])?.power??0;
  return out;
}
export const unitStats=(p,u)=>growthValues(p,profileFor(p,u.id),u.level,u);
export function unitSkills(p,u){
  const d=profileFor(p,u.id),job=p.growth.jobs.find(j=>j.id===d.job);
  return p.combat.spells.filter(a=>a.level<=u.level&&(d.skills.includes(a.id)||job.skills.includes(a.id)));
}
export function validateGrowth(p){
  const g=p.growth;
  const ok=(v,msg)=>{if(!v)throw Error(msg)};
  const num=(n,min=0,max=99999)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const name=n=>typeof n==='string'&&n.trim()&&n.length<=48;
  const skill=id=>p.combat.spells.some(a=>a.id===id);
  const refs=a=>Array.isArray(a)&&a.length<=128&&a.every(skill)&&new Set(a).size===a.length;
  const enemies=['base',...p.combat.foes.map(a=>a.id)];
  for(const item of p.goods||[])if(item.effect==='skill')ok(g&&skill(item.skillId),item.name+' の使用スキルを選び直してください。');
  for(const e of [p.enemy,...p.combat.foes]){
    const t=e.tactics;if(t===undefined)continue;
    ok(g&&t&&num(t.speed)&&num(t.mp)&&refs(t.skills),e.name+' の速さ・MP・使用スキルを確認してください。');
    ok(t.drop===''||goodsById(p,t.drop),e.name+' のドロップ品が見つかりません。');
    ok(Array.isArray(t.escorts)&&t.escorts.length<=3&&t.escorts.every(id=>enemies.includes(id)),e.name+' の随伴する敵を確認してください（最大3体）。');
  }
  if(g===undefined)return;
  ok(g&&['shared','individual'].includes(g.mode)&&name(g.name),'戦闘方式と主人公の名前を確認してください。');
  ok(Array.isArray(g.jobs)&&g.jobs.length&&g.jobs.length<=64,'職業は1〜64件です。');
  const jobs=new Set(),used=new Set();
  const stats=a=>a&&Object.keys(growthStats).every(k=>num(a[k]));
  for(const j of g.jobs){
    ok(j&&typeof j.id==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(j.id)&&!jobs.has(j.id)&&name(j.name)&&stats(j)&&refs(j.skills),'職業名・ID・補正値・スキルを確認してください。');
    jobs.add(j.id);
  }
  for(const [who,d] of [[g.name,g.hero],...(p.members||[]).map(m=>[m.name,m.growth??growthProfile(p,m)])]){
    ok(d&&jobs.has(d.job)&&refs(d.skills),who+' の職業かスキルが未登録です。');
    ok(num(d.level,1,30)&&num(d.step,1)&&num(d.xp,0,Math.max(0,xpNeeded(d,d.level)-1))&&typeof d.curve==='string'&&Object.hasOwn(growthCurves,d.curve),who+' のレベルと経験値を確認してください。経験値は次のレベル未満です。');
    ok(stats(d.base)&&d.base.hp>0&&stats(d.gain)&&typeof d.status==='string'&&Object.hasOwn(conditions,d.status),who+' の能力・状態を確認してください。');
    const max=growthValues(p,d,d.level);
    ok((d.startHP===null||num(d.startHP,1,max.hp))&&(d.startMP===null||num(d.startMP,0,max.mp)),who+' の開始HP・MPが範囲外です。');
    for(const k of ['weapon','armor'])if(d[k]!==''){
      ok(p.combat.gear.some(a=>a.slot===k&&a.id===d[k])&&!used.has(d[k]),who+' の装備が未登録、種類違い、または他の人物と重複しています。');
      used.add(d[k]);
    }
  }
  if(individual(p))for(const m of p.maps)for(const t of Object.values(m.gameplay.encounter_tables||{}))
    ok(t.entries.every(a=>enemies.includes(a.monster_id)),'出現表に未登録の敵があります。');
}

// The old map and event gates read totals for the active line only.
// Level tests and legacy equipment shortcuts refer to the protagonist.
export function syncUnits(s){
  const front=teamUnits(s),hero=front[0];
  s.hp=front.reduce((v,u)=>v+u.hp,0);s.mp=front.reduce((v,u)=>v+u.mp,0);
  for(const k of ['level','xp','weapon','armor'])s[k]=hero[k];
}
export function replaceFallen(s){
  syncUnits(s);
  if(s.hp)return;
  // If the whole front fell, send in living reserves before declaring defeat.
  for(let i=0;i<3;i++){
    const j=s.party.findIndex((id,k)=>k>=3&&unitOf(s,id).hp);
    if(j<0)break;
    [s.party[i],s.party[j]]=[s.party[j],s.party[i]];
  }
  syncUnits(s);
}
export function joinUnit(p,s,id){
  if(!unitOf(s,id)){
    const d=profileFor(p,id),max=growthValues(p,d,d.level);
    const u={id,level:d.level,xp:d.xp,hp:d.startHP??max.hp,mp:d.startMP??max.mp,
      status:d.status,turns:d.status==='healthy'?0:d.status==='sleep'?1:3};
    for(const slot of ['weapon','armor']){
      const key=d[slot];
      u[slot]=key&&!s.units.some(a=>a[slot]===key)?key:'';
      if(key&&!s.owned.includes(key))s.owned.push(key);
    }
    s.units.push(u);
  }
}
export function initUnits(p,s){
  s.units=[];s.owned=[];
  for(const id of [leaderId,...s.party])joinUnit(p,s,id);
  syncUnits(s);
}
export function recoverUnits(p,s){
  for(const u of teamUnits(s,true)){
    const max=unitStats(p,u);
    Object.assign(u,{hp:max.hp,mp:max.mp,status:'healthy',turns:0});
  }
  syncUnits(s);
}
export const needsRecovery=(p,s)=>teamUnits(s,true).some(u=>{
  const max=unitStats(p,u);return u.hp<max.hp||u.mp<max.mp||u.turns;
});
export function wearUnit(p,s,id,key,slot){
  const u=unitOf(s,id);
  if(!u||!teamUnits(s,true).includes(u)||s.battle||s.dialog||!s.hp||!['weapon','armor'].includes(slot))return false;
  const g=p.combat.gear.find(a=>a.id===key&&a.slot===slot);
  if(key!==''&&(!g||!s.owned.includes(key)||s.units.some(a=>a!==u&&a[slot]===key)))return false;
  u[slot]=key;syncUnits(s);
  s.message=unitName(p,id)+(g?'が'+g.name+'を装備しました。':'が装備を外しました。');
  return true;
}
export function gainUnitXP(p,u,amount){
  const d=profileFor(p,u.id),before=u.level,known=unitSkills(p,u);
  u.xp+=amount;
  while(u.level<30&&u.xp>=xpNeeded(d,u.level)){
    u.xp-=xpNeeded(d,u.level);u.level++;
  }
  if(u.level===30)u.xp=0;
  if(before===u.level)return '';
  const max=unitStats(p,u);u.hp=max.hp;u.mp=max.mp;
  const learned=unitSkills(p,u).filter(a=>!known.includes(a)).map(a=>a.name);
  return unitName(p,u.id)+' Lv.'+u.level+(learned.length?'（'+learned.join('・')+'を習得）':'');
}
export function validUnits(p,s){
  if(!individual(p))return s.units===undefined;
  const count=(p.members?.length||0)+1;
  if(!Array.isArray(s.units)||!s.units.length||s.units.length>count||new Set(s.units.map(u=>u.id)).size!==s.units.length)return false;
  if(!teamUnits(s,true).every(Boolean)||new Set(s.owned).size!==s.owned.length||!s.owned.every(id=>p.combat.gear.some(g=>g.id===id)))return false;
  const worn=new Set(),valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  for(const u of s.units){
    if(u.foe||u.id!==leaderId&&!p.members?.some(a=>a.id===u.id)||!valid(u.level,30)||!u.level)return false;
    const d=profileFor(p,u.id),max=unitStats(p,u);
    if(!valid(u.xp,Math.max(0,xpNeeded(d,u.level)-1))||!valid(u.hp,max.hp)||!valid(u.mp,max.mp))return false;
    if(typeof u.status!=='string'||!Object.hasOwn(conditions,u.status)||!valid(u.turns,9)||(u.status==='healthy')!==(u.turns===0)||(!u.hp&&u.turns))return false;
    for(const k of ['weapon','armor'])if(u[k]!==''){
      if(worn.has(u[k])||!s.owned.includes(u[k])||!p.combat.gear.some(g=>g.slot===k&&g.id===u[k]))return false;
      worn.add(u[k]);
    }
  }
  const rebuilt={...s};syncUnits(rebuilt);
  return ['hp','mp','level','xp','weapon','armor'].every(k=>s[k]===rebuilt[k]);
}
