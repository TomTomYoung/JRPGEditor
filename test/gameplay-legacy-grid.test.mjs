import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const parser = html.slice(html.indexOf("function readLegacyGrid("), html.indexOf("function legacyGridPending("));
const context = vm.createContext({});
vm.runInContext(parser, context);
const read = vm.runInContext("readLegacyGrid", context);

test("legacy grid rejects empty, fractional, negative and excessive sizes before drawing", () => {
  for (const value of ["", " ", "1.5", "-1", "0", "257", "Infinity", "16px", "9007199254740993"]) {
    assert.throws(() => read(value), /1〜256の整数/);
  }
  assert.equal(read("1").size, 1);
  assert.equal(read(" 256 ").size, 256);
});
test("a whole square must fit both image dimensions", () => {
  for (const image of [{width:8,height:32}, {width:32,height:8}, {width:0,height:0}]) {
    const before = structuredClone(image);
    assert.throws(() => read("16",image), /1枚以上/);
    assert.deepEqual(image,before);
  }
});
test("partial edges never become usable tiles", () => {
  const grid = read("8",{width:18,height:10});
  assert.deepEqual(JSON.parse(JSON.stringify(grid)),{size:8,columns:2,rows:1,count:2});
});
test("palette rendering terminates even if an invalid size reaches runtime state", () => {
  const render = html.slice(html.indexOf("function drawTileset("),html.indexOf('tilesetCanvas.addEventListener("click"'));
  const noop = () => {};
  const ctx = vm.createContext({updatePaintControls:noop,tilesetCtx:new Proxy({}, {get:()=>noop}),
    tilesetCanvas:{width:288,height:288},state:{tileset:{image:{width:32,height:16},mode:"legacy"}}});
  vm.runInContext(render,ctx);
  for (const size of [0,-1,NaN,Infinity,1.5,16]) {
    ctx.state.tileset.tileSize=size;
    assert.doesNotThrow(()=>vm.runInContext("drawTileset()",ctx,{timeout:100}));
  }
});
