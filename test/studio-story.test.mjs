import test from 'node:test';
import assert from 'node:assert/strict';
import { project,newMap,putEvent,spawn,readProject,writeProject,pair,note } from '../src/studio-world.mjs';
import { adventureCatalog,verifyAdventure,replayAdventure } from '../src/studio-adventure.mjs';
import { act,begin,storyDirection,travel } from '../src/studio-play.mjs';
import { choose } from '../src/studio-logic.mjs';
import { emptyScenario,storyEnd,storyGoal,storyIssues,storyPoint,storyTick,moveStoryEvent,storyNumber,storyGate } from '../src/studio-story.mjs';
import { harbor } from '../src/studio-harbor.mjs';
import { postmark } from '../src/studio-post.mjs';
import { readStudioFile,seedGame } from '../src/studio-pack.mjs';

const op=(kind,key='',num=0)=>({kind,key,num});
const rule=(id,at,actions,trigger='use',when=[])=>({id,name:id,trigger,at,once:true,actions,when});
function sample(){
  const m=newMap('start','起点','town',9,1),p=project(m);
  p.scenario=emptyScenario();
  return {p,m,sc:p.scenario,here:storyPoint(m,spawn(m))};
}

test('Read a v4 export as inert JSON, migrate once and retain custom text',()=>{
  const p=postmark();delete p.scenario;
  p.notes[0].text='</script><script>throw 1</script>';
  const html=seedGame('<!doctype html><script type="application/json" id="seed">null</script>',writeProject(p));
  const loaded=readProject(readStudioFile(html));
  assert.equal(loaded.notes[0].text,p.notes[0].text);
  assert.equal(loaded.scenario.goals.length,5);
  assert.equal(loaded.scenario.ends.length,2);
  loaded.scenario.ends[0].text='編集後';
  assert.deepEqual(readProject(readStudioFile(writeProject(loaded))),loaded);
  assert.throws(()=>readStudioFile('<html>no project</html>'));
  assert.throws(()=>readStudioFile('<script type="application/json" id="seed">null</script>'));
});

test('Failed exchanges are atomic, ordered conditions see the changes, and one-shot events stay complete',()=>{
  const {p,sc,here}=sample();
  sc.rules.push(rule('fee',here,[op('on','通行'),op('take','薬草'),op('gold','',-11)]),
    rule('thanks','',[op('add','回数',1),op('give','切符')],'auto',[op('flags','通行')]));
  const s=begin(p);act(p,s);
  assert.deepEqual(s.items,['薬草']);assert.equal(s.gold,10);assert.deepEqual(s.flags,[]);
  s.gold++;act(p,s);act(p,s);
  assert.equal(s.gold,0);assert.deepEqual(s.items,['切符']);
  assert.deepEqual(s.completed,['fee','thanks']);assert.equal(storyNumber(s,'回数'),1);
});

test('Touch scripts interrupt a long walk and start, enter and victory events use their own locations',()=>{
  const {p,m,sc}=sample(),to=newMap('to','隣町','town',4,1);
  p.maps.push(to);pair(p,m,8,to,0);
  sc.rules.push(rule('start','',[op('set','回数',4)],'start'),
    rule('stop',storyPoint(m,6),[op('say','一旦停止')],'touch'),
    rule('entry','to',[op('add','回数',2)],'enter'),
    rule('fight',storyPoint(to,2),[op('on','討伐')],'win'));
  putEvent(p,to,2,{type:'boss',battle_id:'番獣'});
  const s=begin(p);travel(p,s,8);assert.equal(s.i,6);assert.equal(s.message,'一旦停止');
  travel(p,s,8);assert.equal(s.map,'to');assert.equal(storyNumber(s,'回数'),6);
  travel(p,s,2);assert.ok(s.battle);assert.ok(!s.flags.length);
  s.battle.hp=1;act(p,s,'attack');assert.deepEqual(s.flags,['討伐']);
});

test('Travel guidance resolves coordinates with duplicate labels, blocked exits and moved event metadata',()=>{
  const {p,m,sc}=sample(),to=newMap('to','起点','town',6,1);
  p.maps.push(to);pair(p,m,1,to,1);pair(p,m,7,to,4);
  m.cells[2].passable=false;
  for(const i of [2,3])putEvent(p,to,i,{type:'npc',npc_id:'同じ名前'},{text:'人'+i});
  const key=storyPoint(to,3);
  to.studioArt={events:{3:'cast:1'}};
  sc.rules.push(rule('greet',key,[op('on','会話')]));
  sc.goals.push({name:'出会い',target:key,when:[op('met',key)]});
  moveStoryEvent(p,to,3,5);
  assert.equal(to.studioArt.events[5],'cast:1');assert.equal(note(p,to,5).text,'人3');
  moveStoryEvent(p,to,4,0);assert.equal(m.cells[7].event.to_x,0);
  assert.throws(()=>moveStoryEvent(p,to,5,2));
  const s=begin(p);
  assert.equal(storyDirection(p,s,storyGoal(p,s)),7);travel(p,s,7);
  assert.equal(storyDirection(p,s,storyGoal(p,s)),5);travel(p,s,5);
  assert.equal(storyGoal(p,s),undefined);assert.deepEqual(s.flags,['会話']);
  assert.deepEqual(storyIssues(p),[]);
});

test('Validation distinguishes warnings from broken references, contradictory terms and shadowed endings',()=>{
  const p=harbor(),sc=p.scenario;
  assert.deepEqual(storyIssues(p),[]);
  sc.ends.reverse();assert.throws(()=>storyGate(p),/先に選ばれます/);sc.ends.reverse();
  sc.rules[0].when.push({...sc.rules[0].when[0],no:true});
  assert.throws(()=>storyGate(p),/両方/);sc.rules[0].when.pop();
  sc.rules[0].when.push(op('flags','不明'));storyGate(p);
  assert.ok(storyIssues(p)[0].warning);
  sc.rules[0].at='missing';assert.throws(()=>storyGate(p),/マス/);
  sc.rules[0].actions[0].kind='constructor';assert.throws(()=>readProject(p));
});

test('Conversation, consumption, diary and order select different outcomes after loading',()=>{
  for(const i of [0,1]){
    const p=readProject(JSON.parse(writeProject(harbor()))),s=begin(p);
    const go=()=>travel(p,s,storyDirection(p,s,storyGoal(p,s)));
    go();assert.ok(s.dialog);assert.equal(storyEnd(p,s),undefined);
    choose(s,i,p);assert.equal(storyNumber(s,'合図'),i+1);go();
    assert.equal(storyEnd(p,s).name,['一度の合図','二度の合図'][i]);
    assert.ok(!s.items.includes('灯油'));assert.ok(s.completed.includes('light'));
    storyTick(p,s,'use');assert.equal(s.completed.filter(v=>v==='light').length,1);
  }
});
for(const game of [postmark,harbor])test(game.name+' endings are independently reachable and replayable',()=>{
  const p=game(),ends=adventureCatalog(p).goals.filter(g=>g.kind==='ending');
  assert.equal(ends.length,2);
  for(const g of ends){
    const r=verifyAdventure(p,{goals:[g.id],runs:1});
    assert.equal(r.status,'success');assert.equal(storyEnd(p,r.first.state)?.name,g.label);
    assert.deepEqual(replayAdventure(p,r,0),r.first);
  }
  assert.throws(()=>verifyAdventure(p,{goals:ends.map(g=>g.id)}),/1つずつ/);
});
