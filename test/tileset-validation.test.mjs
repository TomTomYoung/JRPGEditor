import assert from "node:assert/strict";
import test from "node:test";
import { appendTiles, createTileset } from "../src/tileset-model.mjs";
import { parseTileset, serializeTileset, validateTileset } from "../src/tileset-validation.mjs";

function validTileset() {
  const tileset = createTileset({ tilesetId: "overworld", name: "Overworld", tileWidth: 16, atlasWidth: 32, atlasHeight: 16 });
  tileset.tiles = [
    { id: 12, name: "grass", tags: ["field"], group: "terrain", rect: { x: 0, y: 0, w: 16, h: 16 } },
    { id: 27, name: "water", tags: ["water"], group: "terrain", rect: { x: 16, y: 0, w: 16, h: 16 } },
  ];
  return tileset;
}

test("accepts and semantically round-trips a valid manifest", () => {
  const tileset = validTileset();
  assert.deepEqual(validateTileset(tileset), []);
  assert.deepEqual(parseTileset(serializeTileset(tileset)), tileset);
});

test("rejects duplicate and invalid logical tile IDs", () => {
  const tileset = validTileset();
  tileset.tiles[1].id = 12;
  assert.match(validateTileset(tileset).join("\n"), /duplicate ID 12/);
  tileset.tiles[1].id = -1;
  assert.match(validateTileset(tileset).join("\n"), /non-negative integer/);
});

test("rejects overlap, out-of-bounds rectangles, and non-logical sizes", () => {
  const overlapping = validTileset();
  overlapping.tiles[1].rect.x = 8;
  assert.match(validateTileset(overlapping).join("\n"), /overlaps tile ID 12/);

  const outside = validTileset();
  outside.tiles[1].rect.x = 32;
  assert.match(validateTileset(outside).join("\n"), /outside atlas bounds/);

  const wrongSize = validTileset();
  wrongSize.tiles[0].rect.w = 8;
  assert.match(validateTileset(wrongSize).join("\n"), /size must equal the logical tile size/);
});

test("validates PNG atlas metadata and required extension arrays", () => {
  const tileset = validTileset();
  tileset.atlas.image = "atlas.jpg";
  tileset.atlas.margin = -1;
  delete tileset.animations;
  const errors = validateTileset(tileset).join("\n");
  assert.match(errors, /reference a PNG/);
  assert.match(errors, /margin and spacing must be non-negative/);
  assert.match(errors, /animations must be an array/);
});

test("v1 allocator metadata cannot go backwards or lose integer precision", () => {
  const original = validTileset();
  for (const value of [null, 26, 0, -2, "30", 30.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.match(validateTileset({ ...original, last_tile_id: value }).join("\n"), /last_tile_id/);
  }
  assert.deepEqual(validateTileset({ ...original, last_tile_id: 27 }), []);
  const end = { ...original, last_tile_id: Number.MAX_SAFE_INTEGER - 1 };
  assert.equal(appendTiles(end, [{}]).last_tile_id, Number.MAX_SAFE_INTEGER);
  assert.throws(() => appendTiles(end, [{}, {}]), /exhausted/);
  assert.throws(() => appendTiles({ ...end, last_tile_id: Number.MAX_SAFE_INTEGER }, [{}]), /exhausted/);
});
