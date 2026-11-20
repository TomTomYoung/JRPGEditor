import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const source=html.slice(html.indexOf("const eventMarkerLetters"),html.indexOf("function drawMap("));
function renderer(showEvents=true){
  const calls=[],state={ui:{showEvents}},ctx=vm.createContext({state,mapCtx:new Proxy({}, {
    get:(_,key)=>(...args)=>calls.push([key,...args])
  })});
  vm.runInContext(source,ctx);
  return {draw:vm.runInContext("drawMapEventMarker",ctx),calls,state};
}
test("event badges stay inside square, narrow and fractional cells and leave most artwork visible",()=>{
  const cell={event:{type:"quest_flag",flag_id:"gate",value:false}},before=structuredClone(cell);
  for(const [width,height] of [[.01,.01],[1,1],[2,4],[8,8],[16,16],[32,32],[64,32],[16,256],[256,1],[2048,1024]]){
    const {draw,calls}=renderer();draw(cell,7.25,11.5,width,height);
    const rectangles=calls.filter(c=>c[0]==="fillRect");assert.ok(rectangles.length);
    for(const [,x,y,w,h] of rectangles){
      assert.ok(w>0&&h>0);assert.ok(x>=7.25&&y>=11.5);
      assert.ok(x+w<=7.25+width+1e-10);assert.ok(y+h<=11.5+height+1e-10);
      assert.ok(w*h<=width*height/4);
    }
    assert.equal(calls[0][0],"save");assert.equal(calls.at(-1)[0],"restore");
    assert.deepEqual(cell,before);
  }
});
test("hiding marks and cells without events produce no drawing and retain their settings",()=>{
  const cell={event:{type:"chest",gold:0}},hidden=renderer(false),plain=renderer();
  hidden.draw(cell,0,0,32,32);plain.draw({tile_id:1},0,0,32,32);
  assert.deepEqual(hidden.calls,[]);assert.deepEqual(plain.calls,[]);
  assert.deepEqual(cell,{event:{type:"chest",gold:0}});
});
