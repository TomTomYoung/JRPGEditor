import test from 'node:test';
import assert from 'node:assert/strict';
import { valley } from '../src/studio-demo.mjs';
import { note,writeProject,readProject,audit,route } from '../src/studio-world.mjs';
import { blows,drawFoe,power,buy,equip,monster,spellHit } from '../src/studio-combat.mjs';
import { begin,step,act,travel,tileLoss,forecast } from '../src/studio-play.mjs';
import { simulate,compareRoutes } from '../src/studio-analysis.mjs';

test('Old studio projects keep custom basic enemy, progression and maps',()=>{
  const p=valley();delete p.combat;delete p.maps[0].gameplay.encounter_tables;
  for(const n of p.notes){delete n.gear;delete n.foe}
  p.enemy.attack=88;p.level=3;
  const copy=readProject(JSON.parse(writeProject(p)));
  assert.equal(monster(copy,'base').attack,88);assert.equal(begin(copy).level,3);
  assert.deepEqual(copy.maps,p.maps);
  assert.deepEqual(readProject(JSON.parse(writeProject(copy))),copy);
});
test('Bad gear, spells, bosses and weighted tables are rejected',()=>{
  for(const change of [p=>p.combat.weapon='coat',p=>p.combat.gear[0].power=-3,p=>p.combat.spells[0].mp=0,
    p=>p.combat.foes[0].resist=101,p=>p.combat.foes[0].id='base',p=>p.notes[0].foe='notFound',
    p=>p.maps[0].gameplay.encounter_tables.森.entries[0].weight=0]){
    const p=valley();change(p);assert.throws(()=>readProject(p));
  }
});
test('Shop purchase, ownership and loadout directly affect hits and defense',()=>{
  const p=valley(),s=begin(p);
  buy(p,s,'sword');assert.equal(s.gold,10);
  travel(p,s,165);buy(p,s,'axe');assert.equal(s.gold,10);
  buy(p,s,'sword');buy(p,s,'sword');assert.equal(s.gold,2);
  assert.deepEqual(s.owned,['sword']);assert.equal(power(p,1,s).attack,12);
  equip(p,s,'axe','weapon');assert.equal(s.weapon,'sword');
  equip(p,s,'sword','armor');assert.equal(s.armor,'');
  equip(p,s,'','weapon');assert.equal(power(p,1,s).attack,9);
  const c=begin(p,p.maps[2]);travel(p,c,72);act(p,c);
  assert.deepEqual(c.owned,['jacket']);equip(p,c,'jacket','armor');
  assert.equal(blows(p,1,p.enemy,c).hurt,3);
});
test('Boss snapshot uses its own rewards, spell resistance, MP and recovery limits',()=>{
  const p=valley(),m=p.maps[2],s=begin(p,m);
  assert.equal(note(p,m,131).foe,'warden');
  p.enemy.hp=1;monster(p,'warden').gold=55;
  travel(p,s,88);assert.equal(s.battle.hp,18);
  act(p,s,'spell:bolt');assert.equal(s.mp,8);
  act(p,s,'spell:spark');assert.equal(s.battle.hp,8);assert.equal(s.mp,5);assert.equal(s.hp,25);
  act(p,s,'spell:dew');assert.equal(s.hp,30);assert.equal(s.mp,2);
  act(p,s,'spell:spark');assert.equal(s.battle.hp,8);assert.equal(s.mp,2);
  act(p,s,'attack');act(p,s,'attack');assert.equal(s.gold,65);
  assert.equal(s.won.length,1);assert.equal(s.xp,8);
  assert.equal(spellHit(p.combat.spells[0],{resist:100}),0);
});
test('Regional weights drive damage, actual encounters and audit warnings',()=>{
  const p=valley(),m=p.maps[0],c=m.cells[175];c.encounter_rate=255;c.encounter_zone='森';
  const s=begin(p,m,174);
  assert.equal(drawFoe(p,m,c,s).id,'wing');
  assert.equal(tileLoss(p,m,175),2+blows(p,1,monster(p,'wing')).loss*.75+blows(p,1,monster(p,'moss')).loss*.25);
  step(p,s,175);assert.ok(['wing','moss'].includes(s.battle.id));
  c.encounter_zone='幻';assert.ok(audit(p).some(a=>a.text.includes('幻')));
  c.encounter_zone='沼';m.gameplay.encounter_tables.沼.entries[0].monster_id='unknown';
  assert.equal(drawFoe(p,m,c,s).id,'base');assert.ok(audit(p).some(a=>a.text.includes('未登録')));
});
test('Dungeon forecast includes mandatory fights and fixed terrain damage',()=>{
  const p=valley(),m=p.maps[2],path=route(m,256,88,false);
  assert.deepEqual(forecast(p,m,path),{damage:0,battles:1,expected:10});
  const t=simulate(p,m,path,{style:'blade',runs:1});
  assert.equal(t.hp,20);assert.equal(t.gold,6);
  assert.equal(simulate(p,m,path,{style:'magic',runs:1}).hp,25);
});
test('Reproducible swamp comparison uses real actions, changing tactics changes survival',()=>{
  const p=valley(),m=p.maps[0],data=writeProject(p),r={i:174,goal:178};
  const o={pass:false,level:1,weapon:'',armor:'',style:'blade',runs:100};
  const a=compareRoutes(p,m,r,o);
  assert.deepEqual(a,compareRoutes(p,m,r,o));
  assert.deepEqual(a.map(x=>[x.path.length-1,x.result.arrived]),[[4,76],[8,100]]);
  assert.equal(a[0].result.danger.reduce((n,e)=>n+e.count,0),24);
  assert.equal(compareRoutes(p,m,r,{...o,style:'survive'})[0].result.arrived,100);
  assert.equal(compareRoutes(p,m,r,{...o,armor:'coat'})[0].result.arrived,100);
  assert.equal(writeProject(p),data);
});
test('No route without a pass, zero steps and bounded simulations',()=>{
  const p=valley(),m=p.maps[0];
  assert.deepEqual(compareRoutes(p,m,p.routes[0],{pass:false}),[]);
  assert.equal(simulate(p,m,[210],{runs:10}).arrived,10);
  assert.throws(()=>simulate(p,m,[210],{runs:501}));
  assert.throws(()=>simulate(p,m,[210,222]));
});
