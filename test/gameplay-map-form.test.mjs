import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes("const CELL_SCHEMA"));
const context=vm.createContext({document:{getElementById:()=>({getContext:()=>({})})}});
context.window=context;
vm.runInContext(fs.readFileSync(new URL("../vendor/ajv-8.17.1/ajv2020.min.js",import.meta.url),"utf8"),context);
vm.runInContext(script.slice(0,script.indexOf("initAjv();")+"initAjv();".length),context);
vm.runInContext(script.slice(script.indexOf("function readMapFormCandidate"),script.indexOf("function mapFormValues")),context);
const read=vm.runInContext("readMapFormCandidate",context);
const validate=vm.runInContext("state.validators.encounterTablesValidate",context);
const plain=value=>JSON.parse(JSON.stringify(value));
function fixture(){
  return {map_id:"before",name:"元の地図",type:"overworld",width:3,height:2,tileset:"tiles.png",
    bgm_id:"field",encounter_enabled:true,default_encounter_rate:24,start_position:{x:0,y:0,facing:"S"},
    encounter_tables:{old:{entries:[{monster_id:"slime",weight:2}]}},
    cells:[{x:0,y:0,tile_id:1,terrain:"grass",passable:false,event:{type:"quest_flag",flag_id:"kept",value:false}}]};
}
function inputs(){
  return {map_id:"map",map_name:"編集した地図",map_type:"town",tilesetPath:"folder/manifest.json",bgm_id:"",
    encounter_enabled:"false",default_encounter_rate:"0",start_x:"2",start_y:"1",start_facing:"W",
    encounter_tables:'{"plains":{"entries":[{"monster_id":"slime","weight":5},{"monster_id":"bat","weight":1}]}}'};
}
test("valid form preserves exact values, zeros, false and cells without changing the original",()=>{
  const map=fixture(),before=structuredClone(map),values=inputs(),result=read(map,values,validate);
  assert.deepEqual(plain(result.issues),[]);
  assert.deepEqual(map,before);
  assert.equal(result.candidate.cells,map.cells);
  assert.equal(result.candidate.map_id,"map");
  assert.equal(result.candidate.tileset,"folder/manifest.json");
  assert.equal(result.candidate.encounter_enabled,false);
  assert.equal(result.candidate.default_encounter_rate,0);
  assert.deepEqual(plain(result.candidate.start_position),{x:2,y:1,facing:"W"});
  assert.deepEqual(plain(result.candidate.encounter_tables),JSON.parse(values.encounter_tables));
});
test("empty, fractional and outside encounter rates never become truncated or default values",()=>{
  for(const value of [""," ","1.5","-1","256","NaN","Infinity","9007199254740993"]){
    const map=fixture(),before=structuredClone(map),result=read(map,{...inputs(),default_encounter_rate:value},validate);
    assert.equal(result.candidate,null);
    assert.ok(result.issues.some(i=>i.field==="default_encounter_rate"&&/0〜255.*整数/.test(i.message)),value);
    assert.deepEqual(map,before);
  }
});
test("each start coordinate is required, integral and bounded by the current map",()=>{
  for(const [field,values] of [["start_x",["","-1","0.5","3"]],["start_y",["","-1","0.5","2"]]]){
    for(const value of values){
      const map=fixture(),before=structuredClone(map),result=read(map,{...inputs(),[field]:value},validate);
      assert.equal(result.candidate,null);
      assert.ok(result.issues.some(i=>i.field===field&&/開始位置/.test(i.message)),field+value);
      assert.deepEqual(map,before);
    }
  }
});
test("malformed JSON rejects the entire candidate and retains the previous table and metadata",()=>{
  const map=fixture(),before=structuredClone(map),values={...inputs(),encounter_tables:"{broken",default_encounter_rate:"1.5"};
  const result=read(map,values,validate);
  assert.equal(result.candidate,null);
  assert.ok(result.issues.some(i=>i.field==="encounter_tables"&&/JSONの書き方/.test(i.message)));
  assert.ok(result.issues.some(i=>i.field==="default_encounter_rate"));
  assert.equal(values.encounter_tables,"{broken");
  assert.deepEqual(map,before);
});
test("parsed tables obey the real schema and expose Japanese correction messages",()=>{
  for(const [tables,message] of [
    [null,/囲んで/],[[],/囲んで/],[{plains:{}},/出現する敵が必要/],
    [{plains:{entries:[]}},/1件以上/],[{plains:{entries:[{weight:1}]}},/敵の識別名が必要/],
    [{plains:{entries:[{monster_id:"slime",weight:0}]}},/1以上/],
    [{plains:{entries:[{monster_id:"slime",weight:1.5}]}},/整数/],
    [{plains:{entries:[{monster_id:"slime",weight:"5"}]}},/整数/],
    [{plains:{entries:[{monster_id:5,weight:1}]}},/文字列/],
    [{plains:{entries:[{monster_id:"slime",weight:1}],unexpected:1}},/使えない項目/]
  ]){
    const map=fixture(),before=structuredClone(map),result=read(map,{...inputs(),encounter_tables:JSON.stringify(tables)},validate);
    assert.equal(result.candidate,null);
    assert.ok(result.issues.some(i=>i.field==="encounter_tables"&&message.test(i.message)),JSON.stringify(result.issues));
    assert.deepEqual(map,before);
  }
});
test("blank and empty-object tables explicitly clear only the candidate table",()=>{
  for(const value of [""," \n ","{}"]){
    const map=fixture(),before=structuredClone(map),result=read(map,{...inputs(),encounter_tables:value},validate);
    assert.deepEqual(plain(result.issues),[]);
    assert.deepEqual(plain(result.candidate.encounter_tables),{});
    assert.deepEqual(map,before);
  }
});
test("identifiers and display names are not silently replaced by defaults",()=>{
  const result=read(fixture(),{...inputs(),map_id:"",map_name:"",start_x:"0",start_y:"0"},validate);
  assert.deepEqual(plain(result.issues),[]);
  assert.equal(result.candidate.map_id,"");
  assert.equal(result.candidate.name,"");
  assert.equal(result.candidate.start_position.x,0);
  assert.equal(result.candidate.start_position.y,0);
});
