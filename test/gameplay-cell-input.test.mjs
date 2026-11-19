import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const readers=html.slice(html.indexOf("function readCellInteger("),html.indexOf("function updateCellInputIssues("));
const apply=html.slice(html.indexOf("function applyCellSettings(){"),html.indexOf('D("applyCellBtn").addEventListener'));
const gather=html.slice(html.indexOf("function gatherEvent("),html.indexOf("/* =======================\n   ツール切替"));
const context=vm.createContext({});vm.runInContext(readers,context);
const read=vm.runInContext("readCellInteger",context);
const input=(id,value,{required=true,max="",type="number",badInput=false}={})=>({id,value,type,required,max,tagName:"INPUT",validity:{badInput},labels:[{textContent:id}],checkValidity:()=>!required||!!value});

test("required cell numbers reject empty input, fractions, negatives and unsafe integers",()=>{
  for(const value of [""," ","-1","1.5","1.0000000000000001","9007199254740991.1","1e-999","Infinity","NaN","1x","0x10","9007199254740992"]){
    assert.throws(()=>read(value,"絵番号"),/絵番号/);
  }
  assert.equal(read("0","絵番号"),0);assert.equal(read("9007199254740991","絵番号"),Number.MAX_SAFE_INTEGER);
  assert.equal(read("255","敵の出やすさ",true,255),255);assert.throws(()=>read("256","敵の出やすさ",true,255),/255/);
});
test("numeric notation keeps its full value and optional blank is distinct from explicit zero",()=>{
  assert.equal(read("1e3","料金"),1000);assert.equal(read("2.5e2","料金"),250);
  assert.equal(read("1.000","料金"),1);assert.equal(read("100e-2","料金"),1);assert.equal(read("0e-999","料金"),0);
  assert.equal(read("","お金",false),undefined);assert.equal(read("0","お金",false),0);
  assert.throws(()=>read("1e-2","お金",false),/整数/);
});
test("form inspection reports every bad field, including optional malformed numbers and whitespace-only required names",()=>{
  const inputs=[input("tile",""),input("rate","256",{max:"255"}),input("gold","",{required:false,badInput:true}),input("to_map","   ",{type:"text"}),input("flag","",{type:"text",required:false})];
  const ctx=vm.createContext({D:()=>({querySelectorAll:()=>inputs})});vm.runInContext(readers,ctx);
  assert.deepEqual(Array.from(vm.runInContext("readCellInputIssues()",ctx),x=>x.field),["tile","rate","gold","to_map"]);
});
test("rejected cell input never changes any part of the original cell",()=>{
  for(const field of ["cell_tile_id","cell_encounter_rate","cell_damage_per_step"]){
    const original={x:1,y:1,tile_id:25,terrain:"grass",passable:false,encounter_rate:37,damage_per_step:9,event:{type:"quest_flag",flag_id:"keep",value:false}};
    const before=structuredClone(original),elements={};
    for(const [id,value] of Object.entries({cell_tile_id:"25",cell_encounter_rate:"37",cell_damage_per_step:"9"})) elements[id]=input(id,id===field?"":value);
    const inputs=Object.values(elements);elements.cellSettings={querySelectorAll:()=>inputs};elements.cellDraftNotice={scrollIntoView:()=>{}};
    const ctx=vm.createContext({state:{ui:{selectedCell:original}},D:id=>elements[id],cellValidationAttempted:false,cellInputIssues:[],updateCellDraftStatus:()=>{}});
    ctx.updateCellInputIssues=issues=>{ctx.cellInputIssues=issues;};vm.runInContext(readers+apply,ctx);vm.runInContext("applyCellSettings()",ctx);
    assert.deepEqual(original,before);assert.equal(ctx.cellInputIssues[0].field,field);
  }
});
test("event serialization omits optional money, preserves zero and never truncates exponents",()=>{
  let elements={gold:input("gold","",{required:false}),item_id:input("item_id","herb",{type:"text",required:false})};
  const ctx=vm.createContext({D:id=>elements[id]});vm.runInContext(readers+gather,ctx);
  const event=type=>JSON.parse(JSON.stringify(vm.runInContext(`gatherEvent('${type}')`,ctx)));
  assert.deepEqual(event("chest"),{type:"chest",item_id:"herb"});
  elements.gold.value="0";assert.equal(event("chest").gold,0);
  elements.gold.value="2e2";assert.equal(event("chest").gold,200);
  elements={to_x:input("to_x","1e2"),to_y:input("to_y","0"),to_map:input("to_map","town",{type:"text"})};
  assert.deepEqual(event("stairs"),{type:"stairs",to_map:"town",to_x:100,to_y:0});
  elements.to_x.value="";assert.throws(()=>event("stairs"),/入力必須/);
});
