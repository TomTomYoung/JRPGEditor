import assert from "node:assert/strict";
import test from "node:test";
import { adaptLegacyGridTileset } from "../src/tileset-legacy-adapter.mjs";
import { validateTileset } from "../src/tileset-validation.mjs";

test("converts a legacy grid while exactly preserving row-major tile IDs", () => {
  const manifest = adaptLegacyGridTileset({
    imageWidth: 48,
    imageHeight: 32,
    tileSize: 16,
    tilesetId: "legacy-overworld",
    atlasImage: "overworld.png",
  });
  assert.deepEqual(manifest.tiles.map(tile => tile.id), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(manifest.tiles.map(tile => tile.rect), [
    { x: 0, y: 0, w: 16, h: 16 },
    { x: 16, y: 0, w: 16, h: 16 },
    { x: 32, y: 0, w: 16, h: 16 },
    { x: 0, y: 16, w: 16, h: 16 },
    { x: 16, y: 16, w: 16, h: 16 },
    { x: 32, y: 16, w: 16, h: 16 },
  ]);
  assert.deepEqual(validateTileset(manifest), []);
});

test("legacy conversion ignores incomplete edge pixels like the existing floor-based grid", () => {
  const manifest = adaptLegacyGridTileset({ imageWidth: 35, imageHeight: 18, tileSize: 16, tilesetId: "legacy" });
  assert.deepEqual(manifest.tiles.map(tile => tile.id), [0, 1]);
  assert.equal(manifest.atlas.width, 35);
  assert.equal(manifest.atlas.height, 18);
});

test("legacy conversion is data-only and cannot rewrite existing map cells", () => {
  const map = { cells: [{ x: 0, y: 0, tile_id: 3, terrain: "forest", passable: false }] };
  const before = structuredClone(map);
  const manifest = adaptLegacyGridTileset({ imageWidth: 32, imageHeight: 32, tileSize: 16, tilesetId: "legacy" });
  assert.deepEqual(map, before);
  assert.equal(manifest.tiles[3].id, map.cells[0].tile_id);
  assert.equal("suggested_gameplay" in manifest.tiles[3], false);
});

test("legacy conversion rejects images without a complete tile", () => {
  assert.throws(
    () => adaptLegacyGridTileset({ imageWidth: 15, imageHeight: 16, tileSize: 16, tilesetId: "legacy" }),
    /at least one complete tile/,
  );
});
