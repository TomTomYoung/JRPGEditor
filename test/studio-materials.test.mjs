import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readArtwork,gameArtwork,artTime,artKey,missingArtwork,stageBase,registerRoster,includeMedia} from '../src/studio-library.mjs';
import {postmark,mailState} from '../src/studio-post.mjs';
import {begin,act,travel} from '../src/studio-play.mjs';
import {readProject,writeProject,byId,audit} from '../src/studio-world.mjs';
import {choose} from '../src/studio-logic.mjs';
import {verifyAdventure} from '../src/studio-adventure.mjs';

const read=path=>readFile(new URL('../'+path,import.meta.url));
const lib=await readArtwork(async path=>JSON.parse(await read(path)));

test('The entire catalog resolves real sheets, rectangles and animation frames',async()=>{
  assert.equal(lib.count,108);
  assert.equal(lib.roster.length,40);
  assert.equal(Object.keys(lib.entries).length,2516);
  const {media}=await includeMedia(lib,read);
  assert.equal(Object.keys(media).length,229);
  for(const [id,t] of Object.entries(lib.entries)){
    const b=media[t.path];
    assert.ok(b.length>20,id);
    if(t.rect){
      const [x,y,w,h]=t.rect;
      assert.ok(w>0&&h>0&&x+w<=b.readUInt32BE(16)&&y+h<=b.readUInt32BE(20),id);
    }
    if(t.frames){
      assert.equal(t.frames.length,t.ms.length);
      let clock=0;
      for(const [i,k] of t.frames.entries()){
        assert.equal(artTime(lib,id,clock),k);
        clock+=t.ms[i];
      }
      assert.equal(artTime(lib,id,clock),id);
      assert.equal(artTime(lib,id,clock,true),null);
    }
  }
});
test('Lookups preserve map rules, all monster variants and chosen high resolution art',()=>{
  const p=postmark(),m=p.maps[0],cells=JSON.stringify(m.cells);
  m.studioArt.props[22]=artKey('torch','torch_f0');
  p.enemy.art='render:ember_moth';p.combat.foes[0].art='large:moss_blob';
  p.maps[1].studioArt.events[0]='extra:plague_moth_shaman';
  const out=gameArtwork(lib,p);
  assert.deepEqual(missingArtwork(p,out),[]);
  assert.ok(!out.entries['render:rust_squire']);
  assert.equal(registerRoster(p,lib),40);
  assert.equal(registerRoster(p,lib),0);
  assert.equal(p.combat.foes.length,46);
  const copy=readProject(JSON.parse(writeProject(p)));
  assert.deepEqual(copy,p);
  assert.equal(JSON.stringify(copy.maps[0].cells),cells);
  copy.enemy.art='https://invalid.invalid/external.png';
  assert.throws(()=>readProject(copy),/素材/);
});
test('Postmark maps pass the audit. All ground tiles and assignments are resolvable',()=>{
  const p=readProject(postmark());
  assert.deepEqual(audit(p),[]);
  assert.deepEqual(missingArtwork(p,lib),[]);
  for(const m of p.maps)for(const [i] of m.cells.entries()){
    const key=stageBase(m,i);
    assert.ok(!key||lib.entries[key],key);
  }
  const r=verifyAdventure(p,{...p.adventure,runs:100});
  assert.equal(r.status,'success');
  assert.equal(r.summary.arrived,100);
  assert.equal(r.first.state.paid.length,2);
  assert.ok(mailState(p,r.first.state).ending);
});
test('Meeting a recipient without their parcel cannot grant a return letter or a ticket',()=>{
  const p=postmark(),s=begin(p,byId(p,'clock'),p.story.points.father[1]);
  act(p,s);assert.ok(!s.items.includes('父の返事'));
  s.items.push('青い封筒');act(p,s);act(p,s);
  assert.equal(s.items.filter(v=>v==='父の返事').length,1);
  assert.equal(s.paid.length,1);
  const boy=begin(p);travel(p,boy,p.story.points.boy[1]);assert.ok(!mailState(p,boy).ticket);
  boy.items.push('銀の笛');act(p,boy);assert.ok(mailState(p,boy).ticket);
});
for(const side of [false,true])test('Playable itinerary, optional errand '+side,()=>{
  const p=postmark(),s=begin(p);
  function go(i){
    for(let round=0;round<30;round++){
      travel(p,s,i);
      if(!s.battle)return;
      while(s.battle&&s.hp){
        if(s.hp<=10&&s.items.includes('薬草'))act(p,s,'heal');
        const a=p.combat.spells.filter(v=>v.kind==='strike'&&s.mp>=v.mp&&s.level>=v.level).sort((x,y)=>y.power-x.power)[0];
        act(p,s,a?'spell:'+a.id:'attack');
      }
      assert.ok(s.hp);
      if(s.i===i)return;
    }
    assert.fail('could not reach '+i);
  }
  go(123);go(80);go(49);choose(s,Number(side));go(82);go(151);
  if(side)go(49);
  go(114);go(166);go(165);act(p,s);go(48);go(71);go(32);go(123);
  go(172);go(114);go(148);
  if(side)go(175);
  go(123);
  const end=mailState(p,s);assert.equal(end.ending,true);assert.equal(end.ticket,side);
  assert.equal(end.stamp,side?'つばめの消印':'汽車の消印');
});
