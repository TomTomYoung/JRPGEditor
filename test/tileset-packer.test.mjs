import assert from "node:assert/strict";
import test from "node:test";
import { packRowMajor } from "../src/tileset-packer.mjs";

test("row-major packing is deterministic and preserves sparse IDs", () => {
  const tiles = [{ id: 9, name: "nine" }, { id: 2 }, { id: 40 }];
  const options = { tileWidth: 8, tileHeight: 6, columns: 2, margin: 1, spacing: 2 };
  const first = packRowMajor(tiles, options);
  assert.deepEqual(first, packRowMajor(tiles, options));
  assert.deepEqual(first.tiles.map(tile => tile.id), [9, 2, 40]);
  assert.deepEqual(first.tiles.map(tile => tile.rect), [
    { x: 1, y: 1, w: 8, h: 6 }, { x: 11, y: 1, w: 8, h: 6 }, { x: 1, y: 9, w: 8, h: 6 },
  ]);
  assert.deepEqual({ width: first.width, height: first.height }, { width: 20, height: 16 });
  assert.equal("rect" in tiles[0], false);
});

test("row-major packing rejects duplicate IDs", () => {
  assert.throws(() => packRowMajor([{ id: 1 }, { id: 1 }], { tileWidth: 8, columns: 2 }), /Duplicate tile ID/);
});
