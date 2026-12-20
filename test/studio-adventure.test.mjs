import test from 'node:test';
import assert from 'node:assert/strict';
import {valley,journeyChallenge} from '../src/studio-demo.mjs';
import {project,newMap,putEvent,pair,writeProject,readProject,spawn} from '../src/studio-world.mjs';
import {adventureCatalog,verifyAdventure,adventureWork,replayAdventure} from '../src/studio-adventure.mjs';
import {simulate} from '../src/studio-analysis.mjs';

function corridor(w=6){
  const m=newMap('road','一本道','town',w,1);
  m.gameplay.start_position={x:0,y:0,facing:'E'};
  return [project(m),m];
}
const flagGoal=(p,name)=>adventureCatalog(p).goals.find(g=>g.kind==='flags'&&g.key===name).id;
const finish=i=>({map:'road',i});
test('The entire sample quest is solved from a fresh player, then replayed without changing the work',()=>{
  const p=valley(),before=writeProject(p),cat=adventureCatalog(p);
  const r=verifyAdventure(p,{finish:cat.start});
  assert.equal(r.status,'success');
  assert.deepEqual([r.first.state.map,r.first.state.i],['town',spawn(p.maps[1])]);
  assert.deepEqual([r.summary.arrived,r.summary.hp,r.summary.mp,r.summary.gold,r.summary.steps,r.summary.battles],[100,25,2,108,148,1]);
  assert.deepEqual(r.first.timeline.filter(t=>t.type==='warp').map(t=>t.map),['valley','cave','valley','town']);
  assert.equal(r.first.timeline.filter(t=>t.type==='gate').length,2);
  const boss=r.first.timeline.find(t=>t.type==='fight');
  assert.equal(boss.state.battle.name,'岩の番獣');assert.equal(boss.state.battle.hp,18);
  assert.ok(r.first.timeline.find(t=>t.type==='chest').items.includes('潮の鐘'));
  assert.ok(!r.first.state.items.includes('潮の鐘'));assert.equal(r.first.state.paid.length,1);
  assert.deepEqual(replayAdventure(p,r,0),r.first);assert.equal(writeProject(p),before);
});
test('Every selected quest, chest, boss, dialogue flag and return must hold simultaneously',()=>{
  const p=valley(),cat=adventureCatalog(p);
  const r=verifyAdventure(p,{goals:cat.goals.map(g=>g.id),finish:cat.start,runs:1});
  assert.equal(r.status,'success');assert.ok(r.first.state.flags.includes('古い橋の噂'));
  assert.deepEqual([r.first.state.opened.length,r.first.state.won.length,r.first.state.gold],[2,1,114]);
  assert.ok(!r.first.state.dialog);
});
test('The gate can open only after a real grant. A consumed pass is lost on return',()=>{
  const [p,m]=corridor(5);
  putEvent(p,m,1,{type:'chest',item_id:'通行証'});
  putEvent(p,m,2,{type:'door'});
  putEvent(p,m,4,{type:'npc',npc_id:'門番'},{need:'通行証'});
  assert.equal(verifyAdventure(p,{runs:1}).status,'success');
  const r=verifyAdventure(p,{finish:finish(0)});
  assert.equal(r.status,'unresolved');assert.ok(r.issues.some(q=>q.i===2&&q.reason.includes('通行証')));
});
test('Two claims on a single consumable cannot be paid twice; two sources require the right order',()=>{
  const [p,m]=corridor(5);
  putEvent(p,m,1,{type:'chest',item_id:'星'});
  putEvent(p,m,2,{type:'npc',npc_id:'双子'},{need:'星',reward:2});
  putEvent(p,m,3,{type:'npc',npc_id:'双子'},{need:'星',reward:3});
  assert.equal(verifyAdventure(p).status,'unresolved');
  putEvent(p,m,4,{type:'chest',item_id:'星'});
  const r=verifyAdventure(p,{runs:1});
  assert.equal(r.status,'success');assert.equal(r.first.state.gold,15);
  assert.equal(r.first.state.paid.length,2);assert.equal(r.first.state.opened.length,2);
});
test('A one-way portal can deliver an objective but cannot satisfy a round trip',()=>{
  const [p,m]=corridor(2),n=newMap('island','離島','town',2,1);p.maps.push(n);
  pair(p,m,1,n,0);putEvent(p,n,0,null);
  putEvent(p,n,1,{type:'chest',item_id:'灯り'});
  assert.equal(verifyAdventure(p).status,'success');
  const r=verifyAdventure(p,{finish:finish(0)});
  assert.equal(r.status,'unresolved');assert.ok(r.issues.some(q=>q.reason.includes('戻')));
  m.cells[1].event.to_map='nowhere';
  assert.ok(verifyAdventure(p).issues.some(q=>q.reason.includes('移動先')));
});
test('Dialogue branches respect prerequisites and cycles, and flags cross map boundaries',()=>{
  const [p,m]=corridor(3),n=newMap('island','離島','town',2,1);
  p.maps.push(n);pair(p,m,2,n,0);
  const tree=[{say:'選ぶ',answers:[
    {label:'戻る',to:0,flag:'',need:''},{label:'合言葉',to:-1,flag:'達成',need:'証言'}]}];
  putEvent(p,n,1,{type:'npc',npc_id:'長老'},{tree});
  assert.equal(verifyAdventure(p,{goals:[flagGoal(p,'達成')]}).status,'unresolved');
  putEvent(p,m,1,{type:'quest_flag',flag_id:'証言',value:true});
  const r=verifyAdventure(p,{goals:[flagGoal(p,'達成')],finish:finish(0)});
  assert.equal(r.status,'success');assert.deepEqual(r.first.state.flags,['証言','達成']);
  assert.ok(r.first.timeline.some(t=>t.label.includes('合言葉')));
});
test('Shopping is optional and uses only money actually acquired on the journey',()=>{
  const [p,m]=corridor(4);
  p.combat.gear=[{id:'spear',name:'槍',slot:'weapon',power:20,price:15}];
  putEvent(p,m,1,{type:'shop',shop_id:'店'});putEvent(p,m,3,{type:'boss',battle_id:'壁'});
  p.enemy.attack=40;
  const style='blade';
  assert.equal(verifyAdventure(p,{style}).status,'unresolved');
  putEvent(p,m,2,{type:'chest',gold:5});
  assert.equal(verifyAdventure(p,{style,services:false}).status,'unresolved');
  const r=verifyAdventure(p,{style});
  assert.equal(r.status,'success');assert.equal(r.first.state.weapon,'spear');
  assert.equal(r.first.state.gold,p.enemy.gold);
  assert.equal(r.first.timeline.find(t=>t.type==='buy').gold,0);
});
test('A rest between lethal crossings charges the correct price and preserves terrain loss',()=>{
  const [p,m]=corridor(5);m.cells[1].damage_per_step=18;m.cells[3].damage_per_step=18;
  putEvent(p,m,2,{type:'inn',price:4});
  const o={finish:finish(4),style:'blade',runs:1};
  assert.equal(verifyAdventure(p,{...o,services:false}).status,'unresolved');
  const r=verifyAdventure(p,o);
  assert.equal(r.status,'success');assert.equal(r.first.state.hp,12);assert.equal(r.first.state.gold,6);
  assert.equal(r.first.timeline.filter(t=>t.type==='inn').length,1);
});
test('A lethal attack at full health terminates without an infinite healing loop',()=>{
  const [p,m]=corridor(2);putEvent(p,m,1,{type:'boss',battle_id:'大岩'});
  p.enemy.attack=99;
  const r=verifyAdventure(p);
  assert.equal(r.status,'unresolved');assert.equal(r.first.state.hp,0);
  assert.ok(r.issues[0].reason.includes('大岩'));assert.equal(r.first.state.items.length,1);
  assert.equal(simulate(p,m,[0,1],{runs:1}).arrived,0);
});
test('Seed-sensitive replay counts deaths by map and tile and exposes the actual failed trial',()=>{
  const [p,m]=corridor(3);m.gameplay.encounter_enabled=true;m.cells[1].encounter_rate=100;
  m.cells[2].encounter_rate=0;p.enemy.attack=99;
  const r=verifyAdventure(p,{finish:finish(2),runs:100});
  assert.equal(r.status,'success');assert.ok(r.summary.arrived>0&&r.summary.arrived<100);
  const f=r.summary.failures[0];
  assert.equal(f.count+r.summary.arrived,100);assert.equal(f.i,1);
  const t=replayAdventure(p,r,f.trial);
  assert.equal(t.state.hp,0);assert.equal(t.problem,f.reason);
  assert.throws(()=>replayAdventure(p,r,100));
});
test('Invalid goals, invalid spawn, missing sources, search limit and cancellation are distinct',()=>{
  const p=valley(),cat=adventureCatalog(p);
  assert.throws(()=>verifyAdventure(p,{goals:[],finish:cat.start}));
  assert.throws(()=>verifyAdventure(p,{goals:['deleted']}));
  assert.equal(verifyAdventure(p,{maxStates:1}).status,'limit');
  const before=writeProject(p),task=adventureWork(p);task.next();task.return();
  assert.equal(writeProject(p),before);
  p.notes.find(n=>n.need).need='月';
  assert.match(verifyAdventure(p).issues[0].reason,/月/);
  p.maps[1].cells[cat.start.i].passable=false;
  assert.match(verifyAdventure(p).issues[0].reason,/開始位置/);
});
test('A saved goal set survives JSON, and a warp into a boss starts a real fight',()=>{
  const [p,m]=corridor(2),n=newMap('fort','砦','castle',1,1);p.maps.push(n);
  putEvent(p,m,1,{type:'warp',to_map:'fort',to_x:0,to_y:0});
  putEvent(p,n,0,{type:'boss',battle_id:'番兵'});
  p.adventure={goals:adventureCatalog(p).defaults,runs:10,style:'blade',finish:null,services:false};
  const restored=readProject(JSON.parse(writeProject(p)));
  const r=verifyAdventure(restored,restored.adventure);
  assert.equal(r.status,'success');assert.equal(r.first.state.hp,20);assert.equal(r.first.state.won.length,1);
  assert.equal(r.first.battles,1);
});

test('The challenge has a reproducible failed return trip with the bell in hand',()=>{
  const p=journeyChallenge(),data=writeProject(p);
  const direct=verifyAdventure(p,p.adventure);
  assert.equal(direct.summary.arrived,38);assert.equal(direct.first.state.weapon,'sword');
  const recovered=verifyAdventure(p,{...p.adventure,style:'survive'});
  assert.equal(recovered.summary.arrived,86);
  const fail=replayAdventure(p,recovered,recovered.summary.failures[0].trial);
  assert.ok(fail.state.items.includes('潮の鐘'));
  assert.equal(fail.timeline.at(-2).state.battle.name,'潮騒の飛獣');
  assert.equal(fail.state.paid.length,0);
  assert.equal(writeProject(p),data);
});
test('The merchant can supply a quest herb even for a non-healing combat style',()=>{
  const [p,m]=corridor(4);
  putEvent(p,m,1,{type:'npc',npc_id:'甲'},{need:'薬草'});
  putEvent(p,m,2,{type:'shop',shop_id:'薬屋'});
  putEvent(p,m,3,{type:'npc',npc_id:'乙'},{need:'薬草'});
  const r=verifyAdventure(p,{style:'blade',runs:1});
  assert.equal(r.status,'success');assert.equal(r.first.state.gold,5);
  assert.equal(r.first.state.paid.length,2);
});
