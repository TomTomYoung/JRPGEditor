import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from "node:child_process";
import {valley} from '../src/studio-demo.mjs';
import {readProject,writeProject,checkMap,spawn,route,audit,pair,newMap,project,setGround,putEvent,indexAt,building} from '../src/studio-world.mjs';
import {begin,travel,step,act,forecast} from '../src/studio-play.mjs';
import {pack,bundleParts,seedGame} from '../src/studio-pack.mjs';

test('A southern shortcut invalidates the pass requirement and a gate restores it',()=>{
  const p=valley(),m=p.maps[0],r=p.routes[0],i=indexAt(m,11,9);
  const count=pass=>route(m,r.i,r.goal,pass).length-1;
  assert.deepEqual([count(false),count(true)],[-1,26]);assert.deepEqual(audit(p),[]);
  setGround(m.cells[i],'bridge');assert.equal(count(false),16);
  assert.match(audit(p)[0].text,/通行証/);
  putEvent(p,m,i,{type:'door',requires_item:'magic_key'});
  assert.deepEqual([count(false),count(true)],[-1,16]);assert.deepEqual(audit(p),[]);
});
test('Quest through three maps, battle, chest, round trip and reward exactly once',()=>{
  const p=valley(),original=writeProject(p),s=begin(p);
  const go=i=>travel(p,s,i);
  go(170);go(310);go(226);go(88);
  assert.equal(s.battle.name,'岩の番獣');
  for(let i=0;i<10&&s.battle;i++)act(p,s,'attack');
  assert.equal(s.battle,null);go(88);go(88);
  assert.equal(s.gold,28);assert.equal(s.opened.length,1);
  go(256);go(210);go(170);go(170);
  assert.equal(s.map,'town');assert.equal(s.gold,108);assert.equal(s.paid.length,1);
  assert.equal(s.items.includes('潮の鐘'),false);assert.equal(original,writeProject(p));
});
test('Movement blocks an unearned pass and a missing map',()=>{
  const p=valley(),s=begin(p);travel(p,s,310);travel(p,s,226);
  assert.match(s.message,/通行証/);assert.equal(s.map,'valley');
  p.maps.pop();assert.ok(audit(p).some(x=>x.text.includes('移動先')));
  s.items.push('通行証');travel(p,s,226);assert.match(s.message,/移動先/);
});
test('User-created maps, bidirectional links and unreachable chests',()=>{
  const a=newMap('a','A','town',3,3),b=newMap('b','B','dungeon',3,3),p=project(a);
  p.maps.push(b);pair(p,a,3,b,4);assert.throws(()=>pair(p,a,3,b,5));
  const s=begin(p);travel(p,s,3);assert.equal(s.map,'b');act(p,s);assert.equal(s.map,'a');
  putEvent(p,b,0,{type:'chest',gold:15});setGround(b.cells[1],'wall');setGround(b.cells[3],'wall');
  assert.ok(audit(p).some(x=>x.text.includes('宝箱')));
});
test('No edge wrapping, invalid positions or out-of-bounds one-step movement',()=>{
  const m=newMap('a','A','town',3,2),p=project(m),s=begin(p,m,2);
  assert.equal(step(p,s,3),false);assert.equal(route(m,2,3,false).length,4);
  assert.deepEqual(route(m,0,-1,false),[]);assert.equal(spawn(m),4);
  assert.throws(()=>newMap('a','A','town',2,257));
});
test('JSON round-trip preserves visual layers, events, optional zeros and custom images',()=>{
  const p=valley(),m=p.maps[0];m.visual.cells[0].layers.push({type:'text',text:'文字'});
  m.cells[0].encounter_rate=0;p.images.push({all:true,terrain:'forest',png:'data:image/png;base64,YQ=='});
  assert.deepEqual(readProject(JSON.parse(writeProject(p))),p);
  m.cells.reverse();assert.equal(checkMap(m).cells[0].x,0);
});
test('Reject malformed maps and projects before replacing a session',()=>{
  for(const bad of [p=>p.maps.push(p.maps[0]),p=>p.entry='bad',p=>p.maps[0].cells[0].x=1,p=>p.maps[1].gameplay.start_position.x=-1,p=>p.maps[0].cells[0].terrain='toString',p=>p.enemy.hp=0,p=>p.images.push({all:true,terrain:'grass',png:'http://example.org'}),p=>p.version=9]){
    const p=valley();bad(p);assert.throws(()=>readProject(p));
  }
  assert.throws(()=>checkMap({width:256,height:256,cells:[]}));
});
test('Battle forecast uses encounter rates and terrain damage, deterministic replay',()=>{
  const m=newMap('one','A','town',3,3),p=project(m),s=begin(p);
  m.gameplay.encounter_enabled=true;m.gameplay.default_encounter_rate=255;
  setGround(m.cells[5],'swamp');assert.deepEqual(forecast(p,m,[4,5]),{battles:1,damage:2,expected:12});
  const t=structuredClone(s);step(p,s,5);step(p,t,5);assert.deepEqual(s,t);
  assert.equal(s.hp,28);assert.ok(s.battle);act(p,s,'escape');assert.equal(s.battle,null);
});
test('Packaged editor and game are self-contained. Script-like dialogue remains data',async()=>{
  const files=await Promise.all(bundleParts.map(f=>readFile(new URL('../'+f,import.meta.url),f.endsWith('.png')?'base64':'utf8')));
  const html=pack(files),p=valley();p.notes[0].text='</script><script>alert(1)</script>$&';
  const game=seedGame(html,writeProject(p));
  for(const page of [html,game]){
    assert.doesNotMatch(page.split('<script type="module">')[0],/(?:src|href)="\.\//);
    const parts=[...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
    assert.equal(parts.length,2);
    const syntax=spawnSync(process.execPath,["--input-type=module","--check"],{input:parts[1][1],encoding:"utf8"});
    assert.equal(syntax.status,0,syntax.stderr);
    if(page===game)assert.deepEqual(JSON.parse(parts[0][1]),p);
  }
});

test('A built house links back to its own doorway, and protected footprints leave no edit',()=>{
  const m=newMap('start','Start','town',16,12),p=project(m);
  const original=writeProject(p);
  assert.throws(()=>building(p,m,0,spawn(m),true));
  assert.equal(writeProject(p),original);
  const i=building(p,m,0,3*16+4,true);
  assert.equal(p.maps.length,2);assert.equal(i,50);
  assert.deepEqual(audit(p),[]);const s=begin(p);
  travel(p,s,i);assert.equal(s.map,'room1');act(p,s);
  assert.equal(s.map,'start');assert.equal(s.i,i);
  putEvent(p,p.maps[1],spawn(p.maps[1]),null);
  assert.ok(audit(p).some(x=>x.text.includes('戻れません')));
});
test('A room has walls and a floor, including a walkable threshold',()=>{
  const m=newMap('start','Start','town',16,12),p=project(m);
  const i=building(p,m,3*16+4,0,false);
  assert.equal(p.maps.length,1);assert.equal(m.cells[0].passable,false);
  assert.equal(m.cells[i].terrain,'floor');assert.equal(m.cells[17].terrain,'floor');
  assert.ok(route(m,spawn(m),17,false).includes(i));
});

import {checkTree,answers,choose,unseenNodes} from '../src/studio-logic.mjs';
test('A choice unlocks a later branch, reaching a terminal scene without automatic loops',()=>{
  const p=valley(),s=begin(p),i=5*23+14;
  travel(p,s,i);assert.equal(answers(s).length,2);
  travel(p,s,310);assert.equal(s.i,i);
  choose(s,0);assert.deepEqual(s.flags,['古い橋の噂']);
  choose(s,0);assert.equal(answers(s).length,3);
  choose(s,2);assert.match(s.message,/両岸/);assert.equal(answers(s).length,0);
  choose(s,-1);assert.equal(s.dialog,null);
  travel(p,s,310);assert.equal(s.map,'valley');
});
test('Detect orphaned conversation nodes and reject invalid destinations',()=>{
  const a=[{say:'A',answers:[]},{say:'B',answers:[]}];
  assert.deepEqual(unseenNodes(checkTree(a)),[1]);
  a[0].answers=[{label:'bad',to:2,need:'',flag:''}];assert.throws(()=>checkTree(a));
});
