import assert from "node:assert/strict";
import test from "node:test";
import { resizeAtlas, applyAtlasLayout, buildAtlasPixels, moveTileRect, swapTileRects } from "../src/tileset-atlas.mjs";
import { createTileset } from "../src/tileset-model.mjs";
import { packRowMajor } from "../src/tileset-packer.mjs";

function manifest() {
  const value = createTileset({ tilesetId: "test", tileWidth: 1, atlasWidth: 2, atlasHeight: 1 });
  value.tiles = [{ id: 4, rect: { x: 0, y: 0, w: 1, h: 1 } }, { id: 9, rect: { x: 1, y: 0, w: 1, h: 1 } }];
  return value;
}

test("manual swap retains logical IDs and does not mutate input", () => {
  const source = manifest();
  const swapped = swapTileRects(source, 4, 9);
  assert.deepEqual(swapped.tiles.map(tile => [tile.id, tile.rect.x]), [[4, 1], [9, 0]]);
  assert.deepEqual(source.tiles.map(tile => tile.rect.x), [0, 1]);
  assert.throws(() => moveTileRect(source, 4, { x: 1, y: 0 }), /overlaps/);
});

test("applies a packed layout by ID without changing library order", () => {
  const source = manifest();
  const layout = packRowMajor([...source.tiles].reverse(), { tileWidth: 1, columns: 1 });
  const packed = applyAtlasLayout(source, layout);
  assert.deepEqual(packed.tiles.map(tile => tile.id), [4, 9]);
  assert.deepEqual(packed.tiles.map(tile => tile.rect.y), [1, 0]);
  assert.deepEqual([packed.atlas.width, packed.atlas.height, packed.atlas.packing], [1, 2, "row-major"]);
});

test("builds atlas RGBA pixels according to rects, not tile ID order", () => {
  const atlas = buildAtlasPixels(swapTileRects(manifest(), 4, 9), new Map([
    [4, new Uint8ClampedArray([255, 0, 0, 255])], [9, new Uint8ClampedArray([0, 0, 255, 255])],
  ]));
  assert.deepEqual([...atlas.pixels], [0, 0, 255, 255, 255, 0, 0, 255]);
  assert.throws(() => buildAtlasPixels(manifest(), { 4: new Uint8ClampedArray(4) }), /Tile ID 9/);
});

test("atlas resizing preserves tile rects and rejects clipping without changing the source", () => {
  const original = createTileset({ tilesetId: "map", tileWidth: 2, atlasWidth: 4, atlasHeight: 2 });
  original.tiles = [2, 9].map((id, i) => ({ id, rect: { x: i*2, y: 0, w: 2, h: 2 } }));
  const larger = resizeAtlas(original, 6, 4);
  assert.deepEqual(larger.tiles, original.tiles);
  const moved = moveTileRect(larger, 9, { x: 3, y: 2 });
  assert.deepEqual(moved.tiles.map(t => t.id), [2,9]);
  assert.throws(() => resizeAtlas(moved, 4, 4), /outside atlas bounds/);
  assert.throws(() => moveTileRect(moved, 9, { x: 1, y: 0 }), /overlaps/);
  assert.throws(() => resizeAtlas(moved, 1e9, 4), /pixel limit/);
  assert.deepEqual(original.tiles[1].rect, { x: 2, y: 0, w: 2, h: 2 });
});

test("packing and RGBA construction reject oversized canvas extents before allocation", () => {
  const original = manifest(), before = structuredClone(original);
  for (const [width,height] of [[16385,1],[16384,16384],[0,1],[1.5,2]]) {
    assert.throws(() => applyAtlasLayout(original,{tiles:original.tiles,width,height}),/pixel limit/);
  }
  const oversized = {...original,atlas:{...original.atlas,width:16384,height:16384}};
  assert.throws(() => buildAtlasPixels(oversized,new Map()),/pixel limit/);
  assert.deepEqual(original,before);
});
