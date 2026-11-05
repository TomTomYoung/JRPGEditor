import assert from "node:assert/strict";
import test from "node:test";
import { buildAtlasPixels, moveTileRect, translateTileRects } from "../src/tileset-atlas.mjs";
import { createTileset } from "../src/tileset-model.mjs";
import { parseTileset, serializeTileset } from "../src/tileset-validation.mjs";

function fixture() {
  const doc = createTileset({ tilesetId: "group", tileWidth: 3, tileHeight: 2,
    atlasWidth: 17, atlasHeight: 8, margin: 1, spacing: 1, packing: "row-major" });
  doc.tiles = [[2,1,1], [9,5,1], [15,13,4]].map(([id,x,y]) => ({ id, name: `tile ${id}`, tags: ["ground"], rect: { x,y,w:3,h:2 } }));
  doc.last_tile_id = 40;
  doc.animations = [{ id: "water", name: "Water", frames: [2,9], durations_ms: [100,100], loop: true }];
  return doc;
}

test("group translation accepts positions vacated by the same selection in either ID order", () => {
  const source = fixture(), snapshot = structuredClone(source);
  assert.throws(() => moveTileRect(source, 2, { x: 5, y: 1 }), /overlaps/);
  for (const ids of [[2,9], [9,2]]) {
    const next = translateTileRects(source, ids, { dx: 4, dy: 0 });
    assert.deepEqual(next.tiles.map(t => [t.id,t.rect.x,t.rect.y]), [[2,5,1],[9,9,1],[15,13,4]]);
    assert.equal(next.last_tile_id,40);
    assert.deepEqual(next.animations,source.animations);
    assert.deepEqual(next.tiles[2],source.tiles[2]);
    assert.deepEqual(next.atlas,{...source.atlas,packing:"manual"});
    assert.deepEqual(translateTileRects(next, ids, { dx: -4, dy: 0 }).tiles,source.tiles);
  }
  assert.deepEqual(source,snapshot);
});

test("group translation is atomic for a collision affecting only one member and for all four bounds", () => {
  const source = fixture(), snapshot = structuredClone(source);
  assert.throws(() => translateTileRects(source,[2,9],{dx:8,dy:3}),/overlaps/);
  for (const delta of [{dx:-2,dy:0},{dx:12,dy:0},{dx:0,dy:-2},{dx:0,dy:6}]) {
    assert.throws(() => translateTileRects(source,[2,9],delta),/rect|bounds/);
    assert.deepEqual(source,snapshot);
  }
});

test("invalid group IDs and deltas cannot silently create a partial move", () => {
  const source = fixture(), snapshot = structuredClone(source);
  for (const ids of [[],[2,2],null,new Set([2,9])]) assert.throws(() => translateTileRects(source,ids,{dx:0,dy:3}),/distinct/);
  for (const ids of [[2,999],["2"],[-1],[NaN]]) assert.throws(() => translateTileRects(source,ids,{dx:0,dy:3}),/Unknown tile/);
  for (const delta of [{dx:0.5,dy:0},{dx:0,dy:NaN},{dx:Infinity,dy:0},{dx:"1",dy:0},{}]) {
    assert.throws(() => translateTileRects(source,[2,9],delta),/safe integers/);
  }
  assert.throws(() => translateTileRects(source,[2,9],{dx:Number.MAX_SAFE_INTEGER,dy:0}),/coordinate range/);
  assert.deepEqual(source,snapshot);
});

test("group movement preserves exact per-ID RGBA and geometry through JSON round-trip", () => {
  const source = fixture(), buffers = new Map(source.tiles.map((tile,i) => [tile.id,new Uint8ClampedArray(Array.from({length:24},(_,j) => (i*70+j*7)%256))]));
  const originals = new Map([...buffers].map(([id,p])=>[id,[...p]]));
  const next = parseTileset(serializeTileset(translateTileRects(source,[2,9],{dx:1,dy:3})));
  const atlas = buildAtlasPixels(next,buffers);
  for (const tile of next.tiles) {
    const actual=[];
    for(let y=0;y<2;y++) actual.push(...atlas.pixels.slice(((tile.rect.y+y)*17+tile.rect.x)*4,((tile.rect.y+y)*17+tile.rect.x+3)*4));
    assert.deepEqual(actual,originals.get(tile.id));
    assert.deepEqual([...buffers.get(tile.id)],originals.get(tile.id));
  }
  assert.deepEqual([...atlas.pixels.slice((17+1)*4,(17+4)*4)],Array(12).fill(0));
  assert.equal(next.last_tile_id,40);
});

test("zero and single-tile translations return independent validated manifests", () => {
  const source=fixture();
  const zero=translateTileRects(source,[2,9],{dx:0,dy:0});
  assert.deepEqual(zero.tiles,source.tiles);
  zero.tiles[0].tags.push("changed");
  assert.deepEqual(source.tiles[0].tags,["ground"]);
  assert.deepEqual(translateTileRects(source,[9],{dx:0,dy:3}).tiles[1].rect,{x:5,y:4,w:3,h:2});
});
