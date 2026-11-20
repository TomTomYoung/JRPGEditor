import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const helpers=html.slice(html.indexOf("function isTilesetTileAvailable("),html.indexOf("function hasPaintTile("));
const context=vm.createContext({});vm.runInContext(helpers,context);
const available=vm.runInContext("isTilesetTileAvailable",context),missing=vm.runInContext("missingTileCells",context);
const legacy={mode:"legacy",tileSize:8,tilesPerRow:2,image:{width:18,height:10}};

test("image-only tile IDs include complete cells only, never clipped edge pixels",()=>{
  for(const id of [0,1]) assert.equal(available(id,legacy),true);
  for(const id of [-1,.5,2,3,NaN,Infinity,"1",Number.MAX_SAFE_INTEGER+1]) assert.equal(available(id,legacy),false);
  for(const tileSize of [0,-1,1.5,NaN,Infinity]) assert.equal(available(0,{...legacy,tileSize}),false);
  assert.equal(available(0,{...legacy,image:null}),false);
  assert.equal(available(0,{...legacy,tilesPerRow:3}),false);
});
test("manifest IDs are sparse keys and do not fall back to atlas grid positions",()=>{
  const tileset={...legacy,mode:"manifest",tilesById:new Map([[0,{}],[800,{}]])};
  assert.equal(available(0,tileset),true);assert.equal(available(800,tileset),true);
  assert.equal(available(1,tileset),false);assert.equal(available(2,tileset),false);
});
test("diagnostics sort affected cells without changing IDs, events or input order",()=>{
  const cells=[{x:2,y:2,tile_id:3,event:{type:"quest_flag",value:false},passable:false},{x:1,y:1,tile_id:2},{x:0,y:1,tile_id:2},{x:0,y:0,tile_id:1}];
  const before=structuredClone(cells),result=missing(cells,legacy);
  assert.deepEqual(Array.from(result),[cells[2],cells[1],cells[0]]);assert.deepEqual(cells,before);
  assert.equal(missing(cells,{...legacy,tileSize:4,tilesPerRow:4}).length,0);
});

function render(tileset,ids){
  const draw=html.slice(html.indexOf("const eventMarkerLetters"),html.indexOf("function requestedMapSize("));
  const cells=ids.map((tile_id,x)=>({x,y:0,tile_id,passable:true}));
  const state={map:{width:ids.length,height:1,cells},tileset:{tileHeight:8,...tileset},ui:{zoom:2,showGrid:false}};
  const before=structuredClone(cells),images=[],marks=[],noop=()=>{};
  const ctx=vm.createContext({D:()=>({}),state,mapCanvas:{width:1,height:1},mapCtx:new Proxy({drawImage:(...args)=>images.push(args),fillText:(...args)=>marks.push(args)},{get:(o,k)=>o[k]||noop}),
    refreshMapSaveStatus:noop,refreshManifestReferenceStatus:noop,updatePaintControls:noop,refreshMapViewStatus:noop,mapTilesetMatches:()=>true,currentMapViewSize:()=>({width:ids.length*16,height:16}),mapViewBlocked:false,mapViewError:""});
  vm.runInContext(helpers+draw,ctx);vm.runInContext("drawMap()",ctx);
  assert.deepEqual(cells,before);return {images,marks};
}
test("rendering never draws outside the legacy atlas and marks every missing cell",()=>{
  const {images,marks}=render(legacy,[0,1,2,3]);
  assert.equal(images.length,2);assert.deepEqual(images.map(a=>a.slice(1,5)),[[0,0,8,8],[8,0,8,8]]);
  assert.deepEqual(marks.map(a=>a[0]),["?","?"]);
});
test("animation resolution cannot hide a missing logical ID",()=>{
  const tileset={...legacy,mode:"manifest",tilesById:new Map([[10,{rect:{x:0,y:0,w:8,h:8}}]]),resolveAnimatedId:()=>10};
  const {images,marks}=render(tileset,[10,11]);assert.equal(images.length,1);assert.equal(marks.length,1);
});
