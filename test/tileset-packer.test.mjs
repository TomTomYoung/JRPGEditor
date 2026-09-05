import assert from "node:assert/strict";
import test from "node:test";
import { packCompact, packRowMajor } from "../src/tileset-packer.mjs";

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

test("compact packing is deterministic, bounded, and preserves sparse IDs", () => {
  const tiles = [9, 2, 40, 7, 18].map(id => ({ id }));
  const options = { tileWidth: 8, tileHeight: 6, maxWidth: 30 };
  const layout = packCompact(tiles, options);
  assert.deepEqual(layout, packCompact(tiles, options));
  assert.deepEqual(layout.tiles.map(tile => tile.id), [9, 2, 40, 7, 18]);
  assert.ok(layout.width <= 30);
});

test("compact packing can expand atlas dimensions to powers of two", () => {
  const layout = packCompact([{ id: 1 }, { id: 3 }, { id: 8 }], { tileWidth: 7, maxWidth: 32, powerOfTwo: true });
  assert.equal((layout.width & (layout.width - 1)), 0);
  assert.equal((layout.height & (layout.height - 1)), 0);
  assert.throws(() => packCompact([{ id: 1 }], { tileWidth: 16, maxWidth: 8 }), /cannot fit/);
});
