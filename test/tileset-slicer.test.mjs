import assert from "node:assert/strict";
import test from "node:test";
import { assignSliceIds, sliceImageGrid } from "../src/tileset-slicer.mjs";

test("slices with offset, margin, and independent spacing", () => {
  const result = sliceImageGrid({ imageWidth: 43, imageHeight: 27, tileWidth: 8, tileHeight: 6, offsetX: 1, offsetY: 2, margin: 2, spacingX: 3, spacingY: 1 });
  assert.equal(result.columns, 3);
  assert.equal(result.rows, 3);
  assert.deepEqual(result.slices[0].rect, { x: 3, y: 4, w: 8, h: 6 });
  assert.deepEqual(result.slices.at(-1).rect, { x: 25, y: 18, w: 8, h: 6 });
});

test("rejects an explicitly oversized grid", () => {
  assert.throws(() => sliceImageGrid({ imageWidth: 16, imageHeight: 16, tileWidth: 8, columns: 3 }), /exceeds image bounds/);
});

test("assigns after existing IDs and can preserve skipped row-major indices", () => {
  const selected = [{ index: 0, rect: {} }, { index: 3, rect: {} }];
  assert.deepEqual(assignSliceIds(selected, { existingIds: [2, 7] }).map(slice => slice.id), [8, 9]);
  assert.deepEqual(assignSliceIds(selected, { firstId: 20, preserveIndexGaps: true }).map(slice => slice.id), [20, 23]);
});
