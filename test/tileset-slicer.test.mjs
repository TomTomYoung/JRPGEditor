import assert from "node:assert/strict";
import test from "node:test";
import { assignSliceIds, classifySliceTransparency, sliceImageGrid } from "../src/tileset-slicer.mjs";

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

test("only zero alpha is empty, including hidden RGB and a single faint corner pixel", () => {
  const { slices } = sliceImageGrid({ imageWidth:4, imageHeight:2, tileWidth:2 });
  const pixels = new Uint8ClampedArray(4 * 2 * 4);
  for (let i = 0; i < pixels.length; i += 4) pixels.set([100,150,200,0],i);
  pixels[(1 * 4 + 3) * 4 + 3] = 1;
  const before = structuredClone({ slices, pixels });
  const result = classifySliceTransparency(slices, { imageWidth:4, imageHeight:2, pixels });
  assert.deepEqual(result.map(s => s.transparent), [true,false]);
  assert.equal(result[1].index,1);
  assert.deepEqual({ slices, pixels }, before);
  assert.deepEqual(result.map(({ transparent, ...s }) => s),slices);
});

test("transparency checks only source rectangles, ignoring offsets, margins and spacing", () => {
  const options = { imageWidth:11, imageHeight:6, tileWidth:2, offsetX:1, offsetY:1, margin:1, spacingX:1 };
  const { slices } = sliceImageGrid(options);
  const pixels = new Uint8Array(11 * 6 * 4);
  for (const [x,y] of [[0,0],[4,2],[5,4],[9,3]]) pixels[(y * 11 + x) * 4 + 3] = 128;
  const result = classifySliceTransparency(slices, { ...options, pixels });
  assert.deepEqual(result.map(s => s.transparent), [true,true,false]);
  assert.deepEqual(result[2].rect, {x:8,y:2,w:2,h:2});
  assert.equal(result[2].index,2);
});

test("transparency classification rejects invalid RGBA or rectangles without reading outside the image", () => {
  const options = { imageWidth:2, imageHeight:2, pixels:new Uint8Array(16) };
  assert.deepEqual(classifySliceTransparency([], options), []);
  for (const pixels of [[],new Uint8Array(15),new Uint8Array(17),new Float32Array(16)]) {
    assert.throws(() => classifySliceTransparency([], {...options,pixels}), /RGBA bytes/);
  }
  for (const rect of [null,{x:-1,y:0,w:1,h:1},{x:0,y:0,w:0,h:1},{x:1,y:0,w:2,h:2}]) {
    assert.throws(() => classifySliceTransparency([{index:0,rect}],options), /integer|bounds/);
  }
});
