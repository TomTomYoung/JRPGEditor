import test from 'node:test';
import assert from 'node:assert/strict';
import { newMap,project,putEvent,readProject,writeProject } from '../src/studio-world.mjs';
import { power } from '../src/studio-combat.mjs';
import { activeParty,swapParty,partyChange } from '../src/studio-party.mjs';
import { begin,act,step,travel,storyDirection } from '../src/studio-play.mjs';
import { emptyScenario,storyPoint,storyGate,storyTick,matchesStory } from '../src/studio-story.mjs';
import { eventAt,planStage,takeScenes } from '../src/studio-stage.mjs';
import { seekStage } from '../src/studio-director.mjs';
import { postmark } from '../src/studio-post.mjs';
import { newGoods,collectGoods,goodsName } from '../src/studio-goods.mjs';
import { adventureCatalog,verifyAdventure,replayAdventure } from '../src/studio-adventure.mjs';
import { sceneStart } from '../src/studio-rehearsal.mjs';

function stage(){
  const m=newMap('port','港','town',9,1),p=project(m);
  p.scenario=emptyScenario();
  const point=i=>storyPoint(m,i);
  const set=(actions,at=point(4))=>p.scenario.rules.push({id:'show',name:'配達',at,trigger:'use',once:true,when:[],actions});
  return {p,m,point,set};
}
const op=(kind,key='',num=0,other={})=>({kind,key,num,...other});
const ally=(n,start=true)=>({id:'a'+n,name:'同行者'+n,look:'mage',start,attack:n,defense:n,skill:'strike',command:'流星',strength:5});

test('Formation, reserve bonuses and a single intervention per character per encounter',()=>{
  const {p,m}=stage();
  p.members=[1,2,3,4].map(n=>ally(n));
  putEvent(p,m,6,{type:'boss',battle_id:'番獣'});
  const s=begin(p);
  assert.deepEqual(activeParty(p,s).map(a=>a.id),['a1','a2','a3']);
  assert.ok(matchesStory(s,[op('member','a4'),op('active','a4',0,{no:true})]));
  const initial=power(p,s.level,s);
  assert.ok(swapParty(p,s,3,0));
  assert.deepEqual(power(p,s.level,s),{attack:initial.attack+3,defense:initial.defense+3});
  step(p,s,5);assert.deepEqual(s.trail,[{i:4,dir:'E'}]);
  step(p,s,6);const hp=s.battle.hp;
  assert.ok(!swapParty(p,s,0,1));act(p,s,'assist:a1');assert.equal(s.battle.hp,hp);
  act(p,s,'assist:a4');act(p,s,'assist:a4');assert.equal(s.battle.hp,hp-5);
});

test('The time cursor, final frame, no replay on restore and a party change all agree',()=>{
  const p=postmark(),r=p.scenario.rules[0],start=sceneStart(p,r,p.maps[0]);
  const s=begin(p,start.m,start.s.i);
  storyTick(p,s,'choice',r.at);
  const [plan]=takeScenes(s);
  assert.equal(plan.time,6060);assert.deepEqual(takeScenes(s),[]);
  assert.equal(seekStage(p,plan,0).current.kind,'emote');
  assert.equal(seekStage(p,plan,640).progress,0.5);
  assert.equal(seekStage(p,plan,1100).current.kind,'wait');
  assert.equal(seekStage(p,plan,1280).current.kind,'caption');
  assert.deepEqual(seekStage(p,plan,3479).view.party,[]);
  assert.deepEqual(seekStage(p,plan,3480).view.party,['riku']);
  assert.deepEqual(seekStage(p,plan,6060).view,plan.final);
  assert.equal(s.trail[0].i,61);assert.equal(s.trail[0].dir,'W');
  const saved=JSON.parse(JSON.stringify(s));
  storyTick(p,saved,'choice',r.at);
  assert.deepEqual(takeScenes(saved),[]);assert.deepEqual(saved.party,['riku']);
  partyChange(p,saved,'riku',false);assert.deepEqual(saved.trail,[]);
});

test('Move an NPC then complete its original request at its new location',()=>{
  const {p,m,point,set}=stage();
  putEvent(p,m,1,{type:'npc',npc_id:'船長'},{need:'薬草',text:'お願い',reward:5});
  set([op('move',point(1),100,{target:point(3)}),op('face',point(1),0,{dir:'E'}),op('move','hero',80,{target:point(5)})]);
  const s=begin(p);act(p,s);
  assert.equal(s.i,5);assert.equal(eventAt(m,s,3).npc_id,'船長');assert.ok(!eventAt(m,s,1));
  assert.equal(m.cells[1].event.npc_id,'船長');
  assert.equal(storyDirection(p,s,{target:point(1)}),3);
  travel(p,s,3);assert.deepEqual(s.met,[point(1)]);assert.deepEqual(s.paid,[point(1)]);
  assert.equal(s.gold,15);act(p,s);assert.equal(s.gold,15);
});

test('A blocked route or missing performer cannot consume payment or leave a partial scene',()=>{
  const {p,m,set,point}=stage();
  p.members=[ally(1,false)];m.cells[6].passable=false;
  set([op('take','薬草'),op('join','a1'),op('gold','',-6),op('move','hero',70,{target:point(7)})]);
  const s=begin(p);act(p,s);
  assert.match(s.message,/塞がれ/);assert.equal(s.gold,10);assert.deepEqual(s.items,['薬草']);
  assert.deepEqual(s.party,[]);assert.deepEqual(s.completed,[]);assert.deepEqual(takeScenes(s),[]);
  assert.match(planStage(p,s,[op('face','ally/a1',0,{dir:'E'})]).error,/いません/);
  m.cells[6].passable=true;act(p,s);assert.equal(s.i,7);assert.equal(s.gold,4);assert.deepEqual(s.party,['a1']);
});

test('Validate movement, duration, missing actors, duplicate and malformed database rows',()=>{
  const {p,set,point}=stage();
  set([op('move','hero',39,{target:point(4)})]);assert.throws(()=>storyGate(p),/40/);
  p.scenario.rules[0].actions=[op('caption','台詞',60001)];assert.throws(()=>storyGate(p),/60000/);
  p.scenario.rules[0].actions=[op('leave','unknown')];assert.throws(()=>storyGate(p),/仲間/);
  p.scenario.rules=[];p.members=[ally(1),ally(1)];assert.throws(()=>readProject(p),/ID/);
  p.members=[];p.goods=[{...newGoods('a','入場券'),start:2}];assert.throws(()=>readProject(p),/上限/);
});

test('Item ID survives renaming, full bags keep the chest intact and shop trades respect the cap',()=>{
  const {p,m}=stage();
  putEvent(p,m,5,{type:'chest',item_id:'dew',gold:1});putEvent(p,m,3,{type:'shop',shop_id:'道具屋'});
  p.goods=collectGoods(p);
  const dew=p.goods.find(a=>a.id==='dew');
  Object.assign(dew,{name:'朝露',kind:'consumable',effect:'mp',amount:3,sold:true,buy:5,sell:2,start:1});
  const s=begin(p);travel(p,s,5);
  assert.deepEqual(s.opened,[]);assert.equal(s.gold,10);assert.equal(goodsName(p,'dew'),'朝露');
  act(p,s,'item:dew');assert.ok(s.items.includes('dew'));
  s.mp-=1;act(p,s,'item:dew');assert.equal(s.mp,8);assert.ok(!s.items.includes('dew'));
  act(p,s);assert.equal(s.opened.length,1);assert.equal(s.gold,11);
  travel(p,s,3);act(p,s,'buyItem:dew');assert.equal(s.gold,11);
  act(p,s,'sellItem:dew');assert.equal(s.gold,13);act(p,s,'buyItem:dew');assert.equal(s.gold,8);
});

test('A battle-only consumable can finish a boss and fire its victory event',()=>{
  const {p,m,point,set}=stage();
  p.goods=[{...newGoods('star','星のかけら'),kind:'consumable',effect:'damage',amount:99,timing:'battle',start:1}];
  putEvent(p,m,5,{type:'boss',battle_id:'番獣'});
  set([op('on','突破')],point(5));p.scenario.rules[0].trigger='win';
  const s=begin(p);act(p,s,'item:star');assert.ok(s.items.includes('star'));
  travel(p,s,5);act(p,s,'item:star');assert.ok(!s.battle);assert.ok(!s.items.includes('star'));
  assert.deepEqual(s.won,[point(5)]);assert.deepEqual(s.flags,['突破']);
});

test('Automated verification can buy and use a reusable tool from the item database',()=>{
  const {p,m}=stage();
  putEvent(p,m,5,{type:'shop',shop_id:'売店'});
  p.goods=[{...newGoods('bell','呼び鈴'),kind:'tool',effect:'flag',flag:'船が来た',sold:true,buy:5}];
  const goal=adventureCatalog(p).goals.find(v=>v.key==='船が来た');
  const r=verifyAdventure(p,{goals:[goal.id],services:true,runs:1});
  assert.equal(r.status,'success');assert.deepEqual(replayAdventure(p,r),r.first);
  assert.ok(r.first.state.items.includes('bell'));assert.equal(r.first.state.gold,5);
});

test('Existing projects without members or goods still have the standard herb',()=>{
  const {p}=stage(),q=readProject(JSON.parse(writeProject(p)));
  const s=begin(q);s.hp=10;act(q,s,'heal');assert.equal(s.hp,30);assert.deepEqual(s.party,[]);
});
