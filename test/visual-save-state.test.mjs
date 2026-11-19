import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const html=fs.readFileSync(new URL('../editor.html',import.meta.url),'utf8');
const context=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('class VisualSaveRecord'),html.indexOf('// Canvas encodings are reused')),context);
const Record=vm.runInContext('VisualSaveRecord',context);

test('PNG and one-cell exports keep document edits pending until a complete export',()=>{
  const record=new Record('original','opened.json');
  const shot=record.capture('edited');
  assert.equal(record.dirty('edited'),true);
  record.exported(shot,'cell.json',true);
  assert.equal(record.dirty('edited'),true);
  record.exported(shot,'map.json');
  assert.equal(record.dirty('edited'),false);
  record.exported(shot,'map.png',true);
  assert.equal(record.dirty('edited'),false);
  assert.equal(record.lastFull,'map.json');
  assert.equal(record.last.filename,'map.png');
});

test('a delayed export cannot clear later edits or label a replacement document saved',()=>{
  const record=new Record('original');
  const old=record.capture('earlier edit');
  record.exported(old,'old.json');
  assert.equal(record.dirty('later edit'),true);
  record.reset('replacement','new.json');
  assert.equal(record.exported(old,'old.json'),false);
  assert.equal(record.last,null);
  assert.equal(record.dirty('replacement'),false);
});

test('map and single-image edits are independent and reverting content clears the change',()=>{
  const map=new Record('map'),image=new Record('pixels');
  image.exported(image.capture('new pixels'),'image.json');
  assert.equal(image.dirty('new pixels'),false);
  assert.equal(map.dirty('new map'),true);
  assert.equal(map.dirty('map'),false);
});
