import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const helpers=html.slice(html.indexOf("const MAP_VIEW_MAX_EDGE"),html.indexOf("function refreshMapViewStatus("));
const context=vm.createContext({});vm.runInContext(helpers,context);
const read=vm.runInContext("readMapZoom",context),size=vm.runInContext("mapViewSize",context),fit=vm.runInContext("fitMapZoom",context);

test("zoom rejects missing, nonpositive, nonfinite and excessive values without truncating fractions",()=>{
  for(const value of [""," ","0","-1","8.1","Infinity","NaN","1x"]) assert.throws(()=>read(value),/0より大きく8以下/);
  for(const value of [.5,1.5,2,8]) assert.equal(read(String(value)),value);
});
test("both edge and area limits are checked including rounded pixel dimensions",()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(size(256,256,16,16,.5))),{width:2048,height:2048});
  assert.doesNotThrow(()=>size(256,64,16,16,1));
  assert.throws(()=>size(256,65,16,16,1),/表示が大きすぎ/);
  assert.throws(()=>size(256,1,32,16,1),/表示が大きすぎ/);
  assert.throws(()=>size(256,256,16,16,.500001),/表示が大きすぎ/);
  for(const value of [0,-1,1.5,Infinity,Number.MAX_SAFE_INTEGER+1]) assert.throws(()=>size(value,16,16,16,1),/大きさを確認/);
});
test("recovery fits square and narrow maps, including large manifest tiles",()=>{
  for(const dims of [[16,12,256,256],[256,256,256,256],[256,1,16384,1],[256,256,16384,16384]]) {
    const zoom=fit(...dims),result=size(...dims,zoom);
    assert.ok(zoom>0 && zoom<=2);
    assert.ok(result.width<=4096 && result.height<=4096 && result.width*result.height<=4194304);
  }
  assert.equal(fit(16,12,16,16),2);
});
test("blocked rendering never assigns oversized canvas dimensions or mutates map data",()=>{
  const render=html.slice(html.indexOf("const eventMarkerLetters"),html.indexOf("function requestedMapSize("));
  const state={map:{width:256,height:256,cells:[],start_position:{x:0,y:0}},tileset:{tileSize:256,tileHeight:256},ui:{zoom:2,rectStart:{x:1,y:1}}};
  const before=structuredClone(state.map),assigned=[];
  const canvas=new Proxy({width:512,height:384},{set(target,key,value){if(key==="width"||key==="height"){assert.ok(value<=4096);assigned.push(value);}target[key]=value;return true;}});
  const noop=()=>{},ctx=vm.createContext({D:()=>({}),state,mapCanvas:canvas,mapViewBlocked:false,mapViewError:"",mouseDown:true,refreshMapSaveStatus:noop,refreshManifestReferenceStatus:noop,updatePaintControls:noop,refreshMapViewStatus:noop});
  vm.runInContext(helpers+render,ctx);vm.runInContext("drawMap()",ctx,{timeout:100});
  assert.deepEqual(assigned,[1,1]);assert.equal(canvas.hidden,true);assert.equal(ctx.mapViewBlocked,true);
  assert.equal(ctx.mouseDown,false);assert.equal(state.ui.rectStart,null);assert.deepEqual(state.map,before);
});
test("cell picking accounts for canvas borders, CSS scaling and fractional zoom",()=>{
  const pick=html.slice(html.indexOf("function cellAtCanvasPoint("),html.indexOf("function paintCell("));
  const cell={x:2,y:3,tile_id:9};
  const ctx=vm.createContext({mapViewBlocked:false,state:{tileset:{tileSize:16,tileHeight:8},ui:{zoom:.5},map:{width:32,height:32,cells:[cell]}},
    mapCanvas:{width:256,height:128,clientWidth:128,clientHeight:64,clientLeft:1,clientTop:1,getBoundingClientRect:()=>({left:100,top:200})}});
  vm.runInContext(pick,ctx);assert.equal(vm.runInContext("cellAtCanvasPoint(111,208)",ctx),cell);
  assert.equal(vm.runInContext("cellAtCanvasPoint(100.5,208)",ctx),null);
  ctx.mapViewBlocked=true;assert.equal(vm.runInContext("cellAtCanvasPoint(111,208)",ctx),null);
});
test("tall-to-wide resizing also bounds every intermediate Canvas allocation",()=>{
  const render=html.slice(html.indexOf("const eventMarkerLetters"),html.indexOf("function requestedMapSize("));
  const state={map:{width:256,height:64,cells:[]},tileset:{tileSize:16,tileHeight:16,tilesPerRow:1},ui:{zoom:1,showGrid:false}};
  const allocations=[];
  const canvas=new Proxy({width:1024,height:4096},{set(target,key,value){target[key]=value;if(key==="width"||key==="height"){allocations.push([target.width,target.height]);assert.ok(target.width*target.height<=4194304);}return true;}});
  const noop=()=>{},ctx=vm.createContext({D:()=>({}),state,mapCanvas:canvas,mapCtx:new Proxy({}, {get:()=>noop}),mapViewBlocked:false,mapViewError:"",mouseDown:false,refreshMapSaveStatus:noop,refreshManifestReferenceStatus:noop,updatePaintControls:noop,refreshMapViewStatus:noop,mapTilesetMatches:()=>false});
  vm.runInContext(helpers+render,ctx);vm.runInContext("drawMap()",ctx,{timeout:100});
  assert.deepEqual(allocations,[[1024,1],[4096,1],[4096,1024]]);
});
