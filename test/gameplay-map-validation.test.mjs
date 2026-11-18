import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

// Execute the actual browser schemas and validator, with the vendored Ajv.
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).find(s => s.includes("const CELL_SCHEMA"));
const context = vm.createContext({ document: { getElementById: () => ({ getContext: () => ({}) }) } });
context.window = context;
vm.runInContext(fs.readFileSync(new URL("../vendor/ajv-8.17.1/ajv2020.min.js", import.meta.url), "utf8"), context);
vm.runInContext(script.slice(0, script.indexOf("initAjv();") + "initAjv();".length), context);
const validate = vm.runInContext("state.validators.mapValidate", context);

function fixture() {
  return { map_id:"test", name:"地図", type:"overworld", tileset:"assets/test.png", width:2, height:2,
    start_position:{x:1,y:1,facing:"W"}, cells:Array.from({length:4}, (_,i) =>
      ({x:i%2,y:Math.floor(i/2),tile_id:0,terrain:"grass",passable:true})) };
}
const messages = () => validate.errors.map(e => e.message).join("\n");

test("complete shuffled maps retain coordinates, false flags and original data", () => {
  const map = fixture();
  map.cells[0].event = {type:"quest_flag",flag_id:"kept",value:false};
  map.cells[0].passable = false;
  map.cells.reverse();
  const before = structuredClone(map);
  assert.equal(validate(map),true);
  assert.deepEqual(map,before);
  assert.equal(validate.errors.length,0);
});
test("missing cells, including an empty cell list, cannot be opened as a full map", () => {
  const map = fixture(); map.cells.pop();
  assert.equal(validate(map),false); assert.match(messages(),/1個不足/);
  map.cells = [];
  assert.equal(validate(map),false); assert.match(messages(),/4個不足/);
});
test("duplicates are rejected even when the array length matches the dimensions", () => {
  const map = fixture(); map.cells[3] = structuredClone(map.cells[0]);
  assert.equal(validate(map),false);
  assert.match(messages(),/1件重複/); assert.match(messages(),/1個不足/);
  const extra = fixture(); extra.cells.push(structuredClone(extra.cells[0]));
  assert.equal(validate(extra),false); assert.match(messages(),/1件重複/);
});
test("outside, negative, fractional and missing cell coordinates are rejected", () => {
  for (const x of [2,-1,0.5,undefined,Number.MAX_SAFE_INTEGER+1]) {
    const map = fixture(); map.cells[0].x=x;
    const before = structuredClone(map);
    assert.equal(validate(map),false);
    assert.match(messages(),/範囲外|整数の座標/);
    assert.deepEqual(map,before);
  }
});
test("only this map's start must be inside; optional starts and remote destinations stay compatible", () => {
  const map = fixture();
  for (const point of [{x:2,y:0},{x:0,y:2},{x:-1,y:0}]) {
    map.start_position={...point,facing:"S"};
    assert.equal(validate(map),false); assert.match(messages(),/開始位置/);
  }
  delete map.start_position;
  map.cells[0].event={type:"stairs",to_map:"another_map",to_x:1000,to_y:1000};
  assert.equal(validate(map),true);
});
test("dimensions must be safe integers within the editor's supported range", () => {
  for (const value of [0,-1,1.5,257,Number.MAX_SAFE_INTEGER+1,"2",null]) {
    const map = fixture(); map.width=value;
    assert.equal(validate(map),false); assert.match(messages(),/1〜256/);
  }
});
test("the existing schema still rejects invalid top-level, terrain and event data", () => {
  for (const input of [null,[],{}, {...fixture(),cells:null}, {...fixture(),cells:[null]}]) assert.equal(validate(input),false);
  const map = fixture(); map.cells[0].event={type:"quest_flag",flag_id:"wrong",value:"false"};
  assert.equal(validate(map),false);
  delete map.cells[0].event; map.cells[0].terrain="unknown";
  assert.equal(validate(map),false);
});
