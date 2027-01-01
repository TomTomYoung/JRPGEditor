import test from 'node:test';
import assert from 'node:assert/strict';
import { partyDemo } from '../src/studio-party-demo.mjs';
import { postmark } from '../src/studio-post.mjs';
import { newMap,project,putEvent,readProject,writeProject,route } from '../src/studio-world.mjs';
import { growthBook,growthProfile,unitSkills,unitOf,unitStats,syncUnits,validUnits,wearUnit,growthValues,gainUnitXP,foePlan } from '../src/studio-growth.mjs';
import { startSkirmish,battleActor,performTurn,terrainHit } from '../src/studio-turns.mjs';
import { begin,act,step,travel,forecast } from '../src/studio-play.mjs';
import { partyChange,swapParty } from '../src/studio-party.mjs';
import { adventureCatalog,verifyAdventure,replayAdventure } from '../src/studio-adventure.mjs';
import { tactic,simulate } from '../src/studio-analysis.mjs';
import { storyEnd,storyTick } from '../src/studio-story.mjs';
import { gameSlots } from '../src/studio-saves.mjs';

const roundTrip=p=>readProject(JSON.parse(writeProject(p)));
const testBattle=()=>{
  const p=roundTrip(partyDemo()),s=begin(p);
  travel(p,s,65);return {p,s,b:s.battle};
};
function finishBattle(p,s,style='survive'){
  let count=0;
  while(s.battle&&s.hp){
    assert.ok(++count<100);act(p,s,tactic(p,s,style));
  }
  assert.ok(s.hp>0);
}
test('Per-member progression, gear and learned spells are independent, capped and deterministic',()=>{
  const p=partyDemo(),s=begin(p),u=unitOf(s,'@'),mage=unitOf(s,'sui'),d=p.growth.hero;
  assert.equal(unitStats(p,u).attack,12);
  assert.equal(unitStats(p,mage).mp,22);
  assert.deepEqual(unitSkills(p,mage).map(a=>a.id),['spark','mist','thorn']);
  assert.match(gainUnitXP(p,u,14),/朝日/);syncUnits(s);
  assert.deepEqual([u.level,u.xp,u.hp,mage.level,mage.xp],[2,2,36,1,0]);
  const hp=curve=>growthValues(p,{...d,curve},10).hp;
  assert.ok(hp('early')>hp('linear')&&hp('linear')>hp('late'));
  gainUnitXP(p,mage,100000);assert.equal(mage.level,30);assert.equal(mage.xp,0);
  assert.ok(!wearUnit(p,s,'sui','sword','weapon'));
  assert.ok(wearUnit(p,s,'@','','weapon'));assert.ok(wearUnit(p,s,'sui','sword','weapon'));
  assert.equal(unitStats(p,u).attack,11);assert.equal(unitStats(p,mage).attack,9+2*29+3);
  assert.ok(validUnits(p,s));
});
test('Turn order, explicit targets, MP and rejecting stale, invalid or dead targets',()=>{
  const {p,s,b}=testBattle();
  assert.deepEqual(b.order,['@','sui','#1','yura','#0','kei','#2']);
  const before=structuredClone(s);
  for(const cmd of [{type:'attack',target:'@'},{type:'skill',id:'dawn',target:'kei'},{type:'attack',actor:'sui'}, {type:'item',id:'bell',target:'@'}])
    assert.equal(performTurn(p,s,cmd),false);
  assert.deepEqual(s,before);
  act(p,s,{type:'skill',id:'spark',target:'#1'});
  assert.deepEqual(b.foes.map(a=>a.hp),[33,1,16]);assert.equal(battleActor(s).id,'sui');
  assert.equal(unitOf(s,'@').mp,5);assert.equal(unitOf(s,'sui').mp,22);
  act(p,s,{type:'attack',target:'#1'});
  assert.equal(battleActor(s).id,'yura');
  assert.equal(performTurn(p,s,{type:'attack',target:'#1'}),false);
  finishBattle(p,s);
  assert.equal(s.gold,27);assert.equal(s.won.length,1);
  assert.equal(s.items.filter(id=>id==='bell').length,2);
  assert.deepEqual(s.units.map(a=>a.level),[2,2,1,2,1]);
  assert.deepEqual(s.units.map(a=>a.xp),[5,3,17,7,0]);
  act(p,s);assert.equal(s.gold,27);
});
test('Reserves enter next round and do not duplicate a turn or XP',()=>{
  const {p,s,b}=testBattle();
  act(p,s,{type:'swap',out:'sui',target:'nagi'});
  assert.equal(battleActor(s).id,'yura');assert.ok(!b.order.includes('nagi'));
  assert.ok(!b.order.includes('sui'));
  assert.equal(performTurn(p,s,{type:'swap',out:'@',target:'sui'}),false);
  finishBattle(p,s,'blade');
  assert.equal(unitOf(s,'sui').xp,0);assert.equal(unitOf(s,'nagi').level,2);
  assert.ok(swapParty(p,s,0,3));
  partyChange(p,s,'nagi',false);partyChange(p,s,'nagi',true);
  assert.equal(unitOf(s,'nagi').level,2);
  assert.ok(validUnits(p,s));
});
test('Targeted field healing, revival using a linked item, rest, KO and automatic reinforcement',()=>{
  const p=partyDemo(),s=begin(p),a=unitOf(s,'@'),k=unitOf(s,'kei');
  a.hp=0;k.hp=2;syncUnits(s);
  act(p,s,{type:'item',id:'薬草',target:'@'});
  assert.ok(s.items.includes('薬草'));assert.ok(!a.hp);
  act(p,s,{type:'skill',id:'dew',actor:'yura',target:'kei'});
  assert.equal(k.hp,14);assert.equal(unitOf(s,'yura').mp,16);
  act(p,s,{type:'item',id:'bell',target:'@'});assert.equal(a.hp,17);assert.ok(!s.items.includes('bell'));
  terrainHit(s,1000);
  assert.equal(s.hp,32);assert.equal(s.party[0],'nagi');
  assert.equal(s.units.filter(t=>t.hp>0).length,1);assert.ok(validUnits(p,s));
  p.scenario.rules=[{id:'rest',name:'休憩',once:true,when:[],trigger:'auto',at:'',actions:[{kind:'rest',key:'',num:0}]}];
  storyTick(p,s,'auto');assert.ok(s.units.every(t=>t.hp===unitStats(p,t).hp));
  terrainHit(s,1000);assert.ok(s.hp);terrainHit(s,1000);assert.equal(s.hp,0);
});
test('A fallen protagonist does not end the fight and cannot act or gain XP',()=>{
  const p=partyDemo(),s=begin(p),hero=unitOf(s,'@');hero.hp=0;syncUnits(s);
  travel(p,s,65);assert.equal(battleActor(s).id,'sui');
  assert.equal(performTurn(p,s,{type:'attack',actor:'@'}),false);
  finishBattle(p,s,'blade');assert.deepEqual([hero.hp,hero.xp],[0,0]);
  assert.ok(s.hp);assert.ok(validUnits(p,s));
  act(p,s,{type:'skill',actor:'yura',id:'dawn',target:'@'});assert.equal(hero.hp,17);
});
test('Poison ticks once per turn, sleep skips, cure clears and healing consumes a turn',()=>{
  const p=partyDemo(),s=begin(p),a=unitOf(s,'@'),mage=unitOf(s,'sui');
  Object.assign(a,{status:'poison',turns:3});
  Object.assign(mage,{status:'sleep',turns:1});
  const e={...p.enemy,hp:100,tactics:{...foePlan(),speed:0}};
  startSkirmish(p,s,e);assert.equal(a.hp,27);
  act(p,s,'attack');assert.equal(battleActor(s).id,'yura');assert.equal(mage.turns,0);
  act(p,s,{type:'skill',id:'spring',target:'@'});assert.equal(a.status,'healthy');
  assert.equal(battleActor(s).id,'kei');act(p,s,'attack');
  assert.equal(battleActor(s).id,'@');
  act(p,s,{type:'item',id:'薬草',target:'@'});assert.equal(battleActor(s).id,'sui');
  act(p,s,{type:'skill',id:'mist',target:'#0'});act(p,s,'attack');act(p,s,'attack');
  assert.equal(s.battle.round,3);assert.match(s.message,/眠っている/);
  act(p,s,'escape');assert.equal(s.battle,null);assert.equal(a.xp,0);
});
test('Multiple ordinary enemies can act first, KO is real, and boss escape is blocked',()=>{
  const p=partyDemo(),m=p.maps[0],c=m.cells[63],s=begin(p);
  m.gameplay.encounter_enabled=true;c.encounter_rate=255;
  p.enemy.tactics={...foePlan(),speed:100,escorts:['base','base','base']};
  step(p,s,63);assert.equal(s.battle.foes.length,4);assert.ok(s.hp<126);
  act(p,s,'escape');assert.equal(s.battle,null);
  travel(p,s,65);act(p,s,'escape');assert.ok(s.battle.boss);
  const q=project(newMap('room','部屋','town',3,1));
  q.growth=growthBook(q);q.enemy.tactics={...foePlan(),speed:50};q.enemy.attack=500;
  putEvent(q,q.maps[0],2,{type:'boss',battle_id:'巨人'});
  const x=begin(q);step(q,x,2);assert.equal(x.hp,0);assert.equal(x.won.length,0);
  assert.equal(simulate(q,q.maps[0],[1,2],{runs:1}).arrived,0);
});
test('Game slots preserve untouched v1 saves and reject forged individual state',()=>{
  const mem=new Map(),old=globalThis.localStorage;
  globalThis.localStorage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  try{
    for(const p of [postmark(),partyDemo()]){
      const serial=writeProject(p);assert.equal(writeProject(roundTrip(p)),serial);
      const s=begin(p),slots=gameSlots(p,serial,'game.html');
      if(s.units){travel(p,s,65);assert.throws(()=>slots.save(1,s));finishBattle(p,s);s.units[0].hp=0;syncUnits(s)}
      slots.save(1,s);assert.deepEqual(slots.list()[0].state,JSON.parse(JSON.stringify(s)));
      if(s.units){
        for(const mutate of [x=>x.units[2].hp=9999999,x=>x.units[0].status='bad',x=>x.units.pop(),x=>x.units[0].xp=9999,x=>x.mp=0,x=>x.units[1].weapon='sword']){
          const corrupt=structuredClone(s);mutate(corrupt);assert.throws(()=>slots.save(2,corrupt));
        }
      }
    }
    assert.equal(mem.size,2);
  }finally{globalThis.localStorage=old}
});
test('Project validation rejects broken job, member, enemy, drop, item, ability and equipment links',()=>{
  for(const mutate of [p=>p.members[0].growth.job='gone',p=>p.growth.hero.skills.push('gone'),
    p=>p.growth.jobs[2].skills.push('gone'),p=>p.combat.foes[0].tactics.drop='gone',
    p=>p.combat.foes[0].tactics.escorts.push('gone'),p=>p.goods.at(-1).skillId='gone',
    p=>p.growth.hero.armor='jacket',p=>p.growth.hero.xp=12,p=>p.growth.hero.startHP=31,
    p=>p.members[1].growth.base.mp=-1,p=>p.growth.hero.curve='invalid']){
    const p=partyDemo();mutate(p);assert.throws(()=>roundTrip(p));
  }
});
test('The same project switches back to legacy shared combat without losing profiles',()=>{
  const p=partyDemo();p.growth.mode='shared';
  const s=begin(roundTrip(p));travel(p,s,65);
  assert.ok(!s.units&&!s.battle.foes);assert.equal(s.hp,30);
  act(p,s,'assist:kei');assert.equal(s.battle.hp,25);act(p,s,'assist:kei');assert.equal(s.battle.hp,25);
  p.growth.mode='individual';assert.equal(begin(roundTrip(p)).units.length,5);
});
test('Multi-foe simulation, verification and replay are reproducible and preserve the project',()=>{
  const p=partyDemo(),m=p.maps[0],serial=writeProject(p),path=route(m,62,72,false);
  const t=simulate(p,m,path,{runs:10});
  assert.equal(t.battles,2);assert.equal(t.arrived,10);assert.equal(t.exp,17+25+4+4+4);
  assert.ok(forecast(p,m,path).expected>0);
  const r=verifyAdventure(p,{runs:10});
  assert.equal(r.status,'success');assert.deepEqual(replayAdventure(p,r,0),r.first);
  assert.equal(serial,writeProject(p));
});
for(const mode of ['shared','individual'])test('あしたの消印 ・ '+mode+' ・ both endings, recruitment and replay',()=>{
  const p=postmark();
  if(mode==='individual'){
    p.growth=growthBook(p);
    p.members[0].growth=growthProfile(p,p.members[0]);
    p.members[0].growth.skills=['dew'];p.members[0].growth.step=15;
  }
  const ends=adventureCatalog(p).goals.filter(g=>g.kind==='ending');assert.equal(ends.length,2);
  for(const g of ends){
    const r=verifyAdventure(p,{goals:[g.id],runs:1});
    assert.equal(r.status,'success');assert.equal(storyEnd(p,r.first.state).name,g.label);
    assert.deepEqual(replayAdventure(p,r,0),r.first);
    if(mode==='individual')assert.ok(unitOf(r.first.state,'riku').level>1);
  }
});
test('A boss escort can drop a delivery item required for solving the next quest',()=>{
  const m=newMap('island','島','town',5,1),p=project(m);
  p.growth=growthBook(p);p.growth.hero.base.attack=50;
  const herb={...partyDemo().goods.at(-1),id:'letter',name:'手紙',kind:'key',effect:'none',start:0};
  p.goods=[herb];p.enemy.tactics={...foePlan(),escorts:['wing']};
  p.combat.foes[0].tactics={...foePlan(),drop:herb.id};
  putEvent(p,m,3,{type:'boss',battle_id:'番獣'},{foe:'base'});
  putEvent(p,m,4,{type:'npc',npc_id:'受取人'},{need:'letter'});
  const r=verifyAdventure(roundTrip(p),{runs:1});
  assert.equal(r.status,'success');assert.equal(r.first.state.paid.length,1);
  assert.equal(r.first.state.won.length,1);assert.ok(!r.first.state.items.includes('letter'));
});
