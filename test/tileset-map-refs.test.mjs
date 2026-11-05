import assert from "node:assert/strict";
import test from "node:test";
import { appendTiles, createTileset } from "../src/tileset-model.mjs";
import { parseTileset, serializeTileset } from "../src/tileset-validation.mjs";
import { countTileReferences, validateMapTileReferences, readUsageMaps, deleteUnusedTile } from "../src/tileset-map-refs.mjs";

function manifest() {
  const value = createTileset({ tilesetId: "map", tileWidth: 16, atlasWidth: 32, atlasHeight: 16 });
  value.tiles = [{ id: 2, rect: { x: 0, y: 0, w: 16, h: 16 } }, { id: 9, rect: { x: 16, y: 0, w: 16, h: 16 } }];
  return value;
}

test("reports missing and unused stable tile IDs without changing map cells", () => {
  const cells = [{ x: 0, y: 0, tile_id: 2 }, { x: 1, y: 0, tile_id: 40 }], before = structuredClone(cells);
  const result = validateMapTileReferences(cells, manifest());
  assert.equal(result.valid, false);
  assert.deepEqual(result.missingIds, [40]);
  assert.deepEqual(result.unusedIds, [9]);
  assert.deepEqual(cells, before);
});

test("counts gameplay references by logical ID", () => {
  const result = countTileReferences([{ tile_id: 2 }, { tile_id: 2 }, { tile_id: 9 }], manifest());
  assert.deepEqual([...result.counts], [[2, 2], [9, 1]]);
});

test("accepts sparse logical IDs and rejects malformed cell references", () => {
  assert.equal(validateMapTileReferences([{ x: 0, y: 0, tile_id: 9 }], manifest()).valid, true);
  assert.deepEqual(validateMapTileReferences([{ x: 0, y: 0, tile_id: -1 }], manifest()).invalidCells[0].reason, "invalid");
});

test("usage covers every selected map and refuses unknown or conflicting input", () => {
  const tileset = manifest();
  const town = { width: 2, height: 1, tileset: "map", cells: [
    { x: 0, y: 0, tile_id: 2 }, { x: 1, y: 0, tile_id: 9 }
  ] };
  const unified = { format: "dq1editor-map", version: 2, size: { width: 1, height: 1 },
    gameplay: { tileset: "./assets/maps/map.json" }, cells: [town.cells[0]] };
  const usage = readUsageMaps([town, unified], tileset, ["assets/maps/map.json"]);
  assert.equal(usage.mapCount, 2);
  assert.deepEqual([...usage.counts], [[2, 2], [9, 1]]);
  assert.throws(() => deleteUnusedTile(tileset, 9, usage), /referenced by 1/);
  assert.throws(() => deleteUnusedTile(tileset, 9, null), /unknown/);
  for (const bad of [
    { ...town, tileset: "other" }, { ...town, tileset: null }, { ...town, cells: [town.cells[0]] },
    { ...town, cells: [town.cells[0], town.cells[0]] },
    { ...town, cells: [town.cells[0], { x: 1, y: 0, tile_id: 17 }] },
    { ...town, cells: [town.cells[0], { x: 1, y: 0 }] },
    { ...unified, version: 99 },
  ]) assert.throws(() => readUsageMaps([town, bad], tileset));
});

test("deleting the maximum legacy ID before the first allocation preserves its history", () => {
  const original = manifest();
  const usage = readUsageMaps([{ width: 1, height: 1, tileset: "map", cells: [{ x: 0, y: 0, tile_id: 2 }] }], original);
  const kept = deleteUnusedTile(original, 9, usage);
  assert.equal(kept.last_tile_id, 9);
  assert.deepEqual(kept.tiles.map(tile => tile.id), [2]);
  assert.deepEqual(original.tiles.map(tile => tile.id), [2,9]);
  const reloaded = parseTileset(serializeTileset(kept));
  const next = appendTiles(reloaded, [original.tiles[1]]);
  assert.deepEqual(next.tiles.map(tile => tile.id), [2,10]);
  assert.equal(parseTileset(serializeTileset(next)).last_tile_id, 10);
  assert.throws(() => deleteUnusedTile(kept, 2, usage), /final tile/);
  const protectedAnimation = { ...original, animations: [{ id: "spark", frames: [9] }] };
  assert.throws(() => deleteUnusedTile(protectedAnimation, 9, usage), /animation spark/);
  const protectedRule = { ...original, autotiles: [{ id: "edge", members: { 0: 9 } }] };
  assert.throws(() => deleteUnusedTile(protectedRule, 9, usage), /autotile edge/);
});
