import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const context=vm.createContext({});
vm.runInContext(html.slice(html.indexOf("function mapSettingsForSave"),html.indexOf("function hasPendingMapInputs")),context);
const SaveState=vm.runInContext("GameplaySaveState",context);
function map(){return {map_id:"a",name:"地図",type:"overworld",width:2,height:1,tileset:"tiles.png",
  cells:[{x:0,y:0,tile_id:0,passable:true,event:{type:"quest_flag",flag_id:"keep",value:false}},{x:1,y:0,tile_id:1,passable:true}]};}

test("loading optional defaults and changing object key order do not create unsaved work",()=>{
  const original=map(),record=new SaveState(original,"opened","map.json");
  const normalized={...original,bgm_id:"",encounter_enabled:true,default_encounter_rate:24,
    encounter_tables:{},start_position:{facing:"S",y:0,x:0}};
  assert.equal(record.isDirty(normalized),false);
  assert.equal(record.isDirty(Object.fromEntries(Object.entries(normalized).reverse())),false);
  assert.equal(record.origin,"opened");
});
test("actual tile, setting, start, size and reference edits are dirty and exact reversions are clean",()=>{
  const original=map();
  for(const change of [m=>m.cells[0].tile_id++,m=>m.cells[0].event.value=true,m=>m.start_position={x:1,y:0,facing:"S"},
    m=>m.width++,m=>m.name="変更",m=>m.tileset="other.png"]){
    const record=new SaveState(original),edited=structuredClone(original);
    change(edited);assert.equal(record.isDirty(edited),true);
    assert.equal(record.isDirty(original),false);
  }
});
test("a late export never marks later edits or a different map as exported",()=>{
  const current=map(),record=new SaveState(current);
  current.name="書き出す地図";
  const checkpoint=record.capture(current);
  current.cells[0].tile_id=5;
  assert.equal(record.exported(checkpoint,current,"old.json",false,false),true);
  assert.equal(record.isDirty(current),true);
  const replacement=structuredClone(current),next=new SaveState(replacement,"opened","next.json");
  assert.equal(next.exported(checkpoint,replacement,"old.json",true,true),false);
  assert.equal(next.lastExport,null);
  assert.equal(next.isDirty(replacement),false);
});
test("normal export clears gameplay-only edits but retained images require a combined export",()=>{
  const current=map(),record=new SaveState(current,"opened","images.json");
  current.name="変更";
  assert.equal(record.exported(record.capture(current),current,"map.json",false,true),true);
  assert.equal(record.isDirty(current),true);
  assert.equal(record.lastExport.partial,true);
  record.exported(record.capture(current),current,"combined.json",true,true);
  assert.equal(record.isDirty(current),false);
  assert.equal(record.lastExport.partial,false);
  current.name="変更2";
  record.exported(record.capture(current),current,"map.json",false,false);
  assert.equal(record.isDirty(current),false);
});
