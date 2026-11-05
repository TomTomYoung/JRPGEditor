import assert from "node:assert/strict";
import test from "node:test";
import { createTileset } from "../src/tileset-model.mjs";
import { parseTileset, serializeTileset } from "../src/tileset-validation.mjs";
import { indexAtlasSlots, emptyAtlasSlot, emptyAtlasSlotAtPoint, listEmptyAtlasSlots, moveTileToEmptySlot, appendTileAtEmptySlot } from "../src/tileset-atlas-slots.mjs";

function fixture() {
  return {...createTileset({tilesetId:'test',tileWidth:3,tileHeight:2,atlasWidth:13,atlasHeight:8,margin:1,spacing:1}),
    last_tile_id:20,tiles:[{id:2,name:'red',rect:{x:1,y:1,w:3,h:2}},{id:9,name:'blue',rect:{x:7,y:4,w:3,h:2}}]};
}
test("slot geometry excludes margins, spacing, partial edges and every overlapping manual rectangle", () => {
  const source=fixture(), before=structuredClone(source), index=indexAtlasSlots(source);
  assert.deepEqual([index.columns,index.rows,index.emptyCount],[3,2,3]);
  assert.deepEqual(listEmptyAtlasSlots(index).map(s=>[s.column,s.row,s.rect.x,s.rect.y]),[[1,0,5,1],[2,0,9,1],[0,1,1,4]]);
  assert.deepEqual(emptyAtlasSlotAtPoint(index,{x:5,y:1}),emptyAtlasSlot(index,{column:1,row:0}));
  for(const [x,y] of [[0,1],[4,1],[1,6],[1,7],[13,1],[1,1],[6,4],[9,4],[-1,1]]) {
    assert.equal(emptyAtlasSlotAtPoint(index,{x,y}),null,`${x},${y}`);
  }
  assert.deepEqual(source,before);
});
test("moving into a slot retains IDs, watermark, other rectangles and atlas dimensions", () => {
  const source=fixture(), before=structuredClone(source);
  const next=moveTileToEmptySlot(source,2,{column:2,row:0});
  assert.deepEqual(next.tiles.map(t=>[t.id,t.rect]),[[2,{x:9,y:1,w:3,h:2}],[9,source.tiles[1].rect]]);
  assert.equal(next.last_tile_id,20);
  assert.deepEqual(next.atlas,{...source.atlas,packing:'manual'});
  assert.ok(emptyAtlasSlot(indexAtlasSlots(next),{column:0,row:0}));
  assert.deepEqual(source,before);
});
test("blank or copied entries consume only new IDs and survive serialization without repacking", () => {
  const source=fixture(), before=structuredClone(source);
  const added=appendTileAtEmptySlot(source,{column:1,row:0},{name:'Blank'});
  const restored=parseTileset(serializeTileset(added));
  const copy=appendTileAtEmptySlot(restored,{column:0,row:1},{...source.tiles[0],name:'Copy'});
  assert.deepEqual(copy.tiles.map(t=>t.id),[2,9,21,22]);
  assert.deepEqual(copy.tiles.slice(0,2),source.tiles);
  assert.equal(copy.last_tile_id,22);
  assert.deepEqual(copy.tiles[3].rect,{x:1,y:4,w:3,h:2});
  assert.deepEqual(copy.atlas,{...source.atlas,packing:'manual'});
  assert.deepEqual(source,before);
});
test("occupied, stale and out-of-range targets fail before changing IDs or coordinates", () => {
  const source=fixture(), before=structuredClone(source);
  for(const position of [{column:0,row:0},{column:1,row:1},{column:-1,row:0},{column:3,row:0},{column:0,row:2}]) {
    assert.throws(()=>appendTileAtEmptySlot(source,position),/空き枠/);
    assert.throws(()=>moveTileToEmptySlot(source,2,position),/空き枠/);
  }
  const position={column:1,row:0}, added=appendTileAtEmptySlot(source,position);
  assert.throws(()=>appendTileAtEmptySlot(added,position),/空き枠/);
  assert.throws(()=>moveTileToEmptySlot(source,99,position),/Unknown tile/);
  assert.throws(()=>appendTileAtEmptySlot({...source,last_tile_id:Number.MAX_SAFE_INTEGER},position),/exhausted/);
  assert.deepEqual(source,before);
});
test("empty-slot overlays are bounded while hit tests cover slots beyond that limit", () => {
  const index=indexAtlasSlots(createTileset({tilesetId:'wide',tileWidth:1,atlasWidth:3000,atlasHeight:2}));
  assert.equal(index.emptyCount,6000);
  assert.equal(listEmptyAtlasSlots(index).length,2048);
  assert.deepEqual(listEmptyAtlasSlots(index,0),[]);
  assert.deepEqual(emptyAtlasSlotAtPoint(index,{x:2999,y:1}).rect,{x:2999,y:1,w:1,h:1});
  assert.throws(()=>listEmptyAtlasSlots(index,2049),/limit/);
});
