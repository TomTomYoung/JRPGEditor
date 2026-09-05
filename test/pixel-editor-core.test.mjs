import assert from "node:assert/strict";
import test from "node:test";
import { drawLine, drawRectangle, flipPixels, floodFill, getPixel, paintPixel, replaceColor, rotatePixels } from "../src/pixel-editor-core.mjs";

const blank = (width, height) => new Uint8ClampedArray(width * height * 4);
const red = [255, 0, 0, 255], blue = [0, 0, 255, 255];

test("pixel primitives are immutable and bounds-aware", () => {
  const source = blank(3, 2);
  const painted = paintPixel(source, 3, 2, 1, 1, red);
  assert.deepEqual(getPixel(painted, 3, 2, 1, 1), red);
  assert.deepEqual([...source], [...blank(3, 2)]);
  assert.equal(getPixel(painted, 3, 2, 3, 0), null);
});

test("line, rectangle, and fill produce deterministic pixels", () => {
  const line = drawLine(blank(3, 3), 3, 3, { x: 0, y: 0 }, { x: 2, y: 2 }, red);
  assert.deepEqual([0, 1, 2].map(i => getPixel(line, 3, 3, i, i)), [red, red, red]);
  const box = drawRectangle(blank(4, 4), 4, 4, { x: 0, y: 0 }, { x: 3, y: 3 }, red);
  const filled = floodFill(box, 4, 4, 1, 1, blue);
  assert.deepEqual(getPixel(filled, 4, 4, 1, 1), blue);
  assert.deepEqual(getPixel(filled, 4, 4, 0, 0), red);
});

test("transform and replacement helpers preserve exact RGBA values", () => {
  let pixels = paintPixel(blank(2, 3), 2, 3, 0, 0, red);
  assert.deepEqual(getPixel(flipPixels(pixels, 2, 3, "horizontal"), 2, 3, 1, 0), red);
  const rotated = rotatePixels(pixels, 2, 3);
  assert.deepEqual([rotated.width, rotated.height], [3, 2]);
  assert.deepEqual(getPixel(rotated.pixels, 3, 2, 2, 0), red);
  pixels = replaceColor(pixels, 2, 3, red, blue);
  assert.deepEqual(getPixel(pixels, 2, 3, 0, 0), blue);
});
