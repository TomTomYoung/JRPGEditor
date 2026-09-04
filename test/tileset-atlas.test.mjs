import assert from "node:assert/strict";
import test from "node:test";
import { applyAtlasLayout, buildAtlasPixels, moveTileRect, swapTileRects } from "../src/tileset-atlas.mjs";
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
