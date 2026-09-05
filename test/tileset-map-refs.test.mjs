import assert from "node:assert/strict";
import test from "node:test";
import { createTileset } from "../src/tileset-model.mjs";
import { countTileReferences, validateMapTileReferences } from "../src/tileset-map-refs.mjs";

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
