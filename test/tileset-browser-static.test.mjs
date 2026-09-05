import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const html = fs.readFileSync(new URL("../tileset.html", import.meta.url), "utf8");
const browserModule = fs.readFileSync(new URL("../src/tileset-browser.mjs", import.meta.url), "utf8");

test("tileset C2 page exposes the required browser controls", () => {
  for (const id of [
    "tileLibrary", "tileSearch", "tileGroup", "atlasCanvas", "atlasZoom",
    "repackBtn", "sliceFile", "sliceCanvas", "importSlices", "manifestFile",
    "atlasFile", "exportManifest", "exportAtlas", "dirtyState", "propertiesForm",
    "chipCanvas", "chipTool", "chipUndo", "chipRedo", "chipRepeatCanvas",
    "chipCopy", "chipPaste", "chipSelectionCancel",
  ]) assert.match(html, new RegExp(`id=["']${id}["']`), `missing #${id}`);
});

test("tileset C2 delegates identity, slicing, packing, atlas changes, and validation to pure APIs", () => {
  for (const api of [
    "parseTileset", "serializeTileset", "validateTileset", "sliceImageGrid",
    "assignSliceIds", "packRowMajor", "moveTileRect", "swapTileRects",
    "applyAtlasLayout", "buildAtlasPixels",
  ]) assert.match(browserModule, new RegExp(`\\b${api}\\b`), `missing pure API ${api}`);
  assert.doesNotMatch(browserModule, /tile_id\s*=/, "C2 must not write gameplay map tile_id values");
});

test("tileset C3 exposes non-destructive chip editing through shared pixel primitives", () => {
  for (const api of ["drawLine", "drawRectangle", "floodFill", "flipPixels", "rotatePixels", "replaceColor"]) {
    assert.match(browserModule, new RegExp(`\\b${api}\\b`), `missing pixel primitive ${api}`);
  }
  assert.match(browserModule, /chipHistory/);
  assert.match(browserModule, /3×3 repeat preview|chipRepeatCanvas/);
});

test("tileset C2 keeps later tracks out of scope", () => {
  assert.doesNotMatch(html + browserModule, /BroadcastChannel|autotile brush|animation frame|terrain|passable/);
});
