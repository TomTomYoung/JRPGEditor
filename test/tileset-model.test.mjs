import assert from "node:assert/strict";
import test from "node:test";
import { createTileset, reorderTiles, withTileRects } from "../src/tileset-model.mjs";

function exampleTileset() {
  const tileset = createTileset({ tilesetId: "overworld", name: "Overworld", tileWidth: 16, atlasWidth: 48, atlasHeight: 16 });
  tileset.tiles = [0, 4, 9].map((id, x) => ({ id, name: `tile-${id}`, rect: { x: x * 16, y: 0, w: 16, h: 16 } }));
  return tileset;
}

test("creates an empty version 1 tileset manifest", () => {
  const tileset = createTileset({ tilesetId: "town", tileWidth: 8, tileHeight: 16, atlasWidth: 32, atlasHeight: 64 });
  assert.equal(tileset.format, "dq1editor-tileset");
  assert.equal(tileset.version, 1);
  assert.deepEqual(tileset.tile_size, { width: 8, height: 16 });
  assert.deepEqual(tileset.tiles, []);
  assert.deepEqual(tileset.animations, []);
});

test("reordering changes only library order and preserves stable logical IDs", () => {
  const original = exampleTileset();
  const reordered = reorderTiles(original, [9, 0, 4]);
  assert.deepEqual(reordered.tiles.map(tile => tile.id), [9, 0, 4]);
  assert.deepEqual(new Set(reordered.tiles.map(tile => tile.id)), new Set([0, 4, 9]));
  assert.deepEqual(original.tiles.map(tile => tile.id), [0, 4, 9]);
  assert.notEqual(reordered.tiles[0], original.tiles[2]);
});

test("changing atlas layout by ID neither renumbers tiles nor mutates input", () => {
  const original = exampleTileset();
  const moved = withTileRects(original, new Map([
    [0, { x: 32, y: 0, w: 16, h: 16 }],
    [9, { x: 0, y: 0, w: 16, h: 16 }],
  ]));
  assert.deepEqual(moved.tiles.map(tile => tile.id), [0, 4, 9]);
  assert.deepEqual(moved.tiles.map(tile => tile.rect.x), [32, 16, 0]);
  assert.deepEqual(original.tiles.map(tile => tile.rect.x), [0, 16, 32]);
  assert.throws(() => withTileRects(original, { 123: { x: 0, y: 0, w: 16, h: 16 } }), /Unknown tile ID 123/);
});

test("reorder requires each existing logical ID exactly once", () => {
  const tileset = exampleTileset();
  assert.throws(() => reorderTiles(tileset, [0, 4, 4]), /every tile ID exactly once/);
  assert.throws(() => reorderTiles(tileset, [0, 4]), /every tile ID exactly once/);
});
