import assert from "node:assert/strict";
import test from "node:test";
import { applyAutotileBrush, removeAutotile, upsertAutotile, validateAutotileDefinitions } from "../src/tileset-autotile.mjs";

const rule = { id: "water", mode: "bitmask-4", members: { "0": 10, "1": 11, "2": 12, "8": 18, "10": 20 } };

test("validates explicit bitmask rules and tile references", () => {
  assert.deepEqual(validateAutotileDefinitions([rule], new Set([10,11,12,18,20])), []);
  assert.match(validateAutotileDefinitions([{...rule,members:{"16":10}}],new Set([10])).join("\n"), /mask 0|invalid mask/);
  assert.match(validateAutotileDefinitions([{...rule,members:{"0":99}}],new Set([10])).join("\n"), /missing tile ID 99/);
});

test("applies a brush and reevaluates only target and four neighbors", () => {
  const cells=[];for(let y=0;y<3;y++)for(let x=0;x<3;x++)cells.push({x,y,tile_id:0,terrain:"grass"});
  cells.find(cell=>cell.x===0&&cell.y===1).tile_id=10;
  const output=applyAutotileBrush(cells,3,3,rule,1,1);
  assert.equal(output.find(cell=>cell.x===1&&cell.y===1).tile_id,18);
  assert.equal(output.find(cell=>cell.x===0&&cell.y===1).tile_id,12);
  assert.deepEqual(cells.find(cell=>cell.x===1&&cell.y===1),{x:1,y:1,tile_id:0,terrain:"grass"});
});

test("upserts and removes rules immutably",()=>{
  const source=[rule],updated=upsertAutotile(source,{...rule,id:"shore"},new Set([10,11,12,18,20]));
  assert.equal(source.length,1);assert.equal(updated.length,2);assert.equal(removeAutotile(updated,"water").length,1);
});
