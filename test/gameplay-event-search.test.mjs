import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const context=vm.createContext({});
vm.runInContext(html.slice(html.indexOf("function searchMapEvents("),html.indexOf("function resetMapEventSearch(")),context);
const search=vm.runInContext("searchMapEvents",context);
const cells=[{x:2,y:1,event:{type:"chest",gold:0}},{x:0,y:0,event:{type:"quest_flag",value:false}},
  {x:0,y:1,event:{type:"chest",gold:9}},{x:3,y:0}];
test("event search treats blank coordinates as any position and zero as an exact coordinate without mutating data",()=>{
  const before=structuredClone(cells);
  assert.deepEqual(Array.from(search(cells,"").cells),[cells[1],cells[2],cells[0]]);
  assert.deepEqual(Array.from(search(cells,"chest","０","").cells),[cells[2]]);
  assert.deepEqual(Array.from(search(cells,"","",0).cells),[cells[1]]);
  assert.deepEqual(Array.from(search(cells,"chest","02","1").cells),[cells[0]]);
  assert.equal(search(cells,"chest","0","0").cells.length,0);
  assert.equal(search(cells,"","999","").cells.length,0);
  assert.deepEqual(cells,before);
});
test("invalid coordinates report an error rather than broadening to every event or truncating the value",()=>{
  for(const value of ["-1","1.5","1e2","Infinity","NaN","x","9007199254740992"]){
    for(const coordinates of [[value,""],["",value]]){
      const result=search(cells,"",...coordinates);assert.equal(result.cells.length,0);assert.match(result.error,/整数/);
    }
  }
  assert.equal(search(cells,""," ","\t").cells.length,3);
});
