import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const html = fs.readFileSync(new URL("../tileset.html", import.meta.url), "utf8");
const browserModule = fs.readFileSync(new URL("../src/tileset-browser.mjs", import.meta.url), "utf8");

test("tileset C2 page exposes the required browser controls", () => {
  for (const id of [
    "tileLibrary", "tileSearch", "tileGroup", "atlasCanvas", "atlasZoom",
    "repackBtn", "sliceFile", "sliceCanvas", "importSlices", "manifestFile",
    "atlasFile", "exportManifest", "exportAtlas", "dirtyState", "propertiesForm", "skipTransparentSlices", "sliceSummary",
    "chipCanvas", "chipTool", "chipUndo", "chipRedo", "chipRepeatCanvas",
    "chipCopy", "chipPaste", "chipSelectionCancel",
    "seamPanel", "seamCanvas", "seamNW", "seamN", "seamNE", "seamW", "seamE", "seamSW", "seamS", "seamSE",
    "seamCenter", "seamZoom", "seamGrid", "resetSeamNeighbors", "seamStatus",
    "selectionMoveX", "selectionMoveY", "moveSelectedTiles", "clearTileSelection", "atlasSelectionStatus",
    "showEmptySlots", "atlasSlotStatus", "moveTileToSlot", "duplicateTileToSlot", "addBlankAtSlot", "clearAtlasSlot",
    "compactBtn", "compactMaxWidth", "usageMapFile", "duplicateTile", "deleteTile", "exportTile", "arrangeSelected", "exportBundle",
    "animationList", "animationId", "animationFrames", "animationDurations", "saveAnimation", "playAnimation", "animationPreview",
    "autotileList", "autotileId", "autotileMembers", "saveAutotile", "deleteAutotile",
  ]) assert.match(html, new RegExp(`id=["']${id}["']`), `missing #${id}`);
});

test("tileset C7 exposes explicit autotile rule editing", () => {
  assert.match(browserModule, /\bupsertAutotile\b/);
  assert.match(browserModule, /\bremoveAutotile\b/);
  assert.match(browserModule, /mode:"bitmask-4"/);
});

test("tileset C6 exposes validated animation editing and playback", () => {
  for (const api of ["upsertAnimation", "removeAnimation", "resolveAnimationFrame"]) assert.match(browserModule, new RegExp(`\\b${api}\\b`));
  assert.match(browserModule, /requestAnimationFrame\(animationTick\)/);
});

test("tileset C2 delegates identity, slicing, packing, atlas changes, and validation to pure APIs", () => {
  for (const api of [
    "parseTileset", "serializeTileset", "validateTileset", "sliceImageGrid", "classifySliceTransparency", "buildSeamPreview",
    "appendTiles", "packRowMajor", "translateTileRects", "moveTileRect", "swapTileRects",
    "applyAtlasLayout", "buildAtlasPixels",
    "indexAtlasSlots", "moveTileToEmptySlot", "appendTileAtEmptySlot",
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

test("tileset C5 exposes compact packing and reference-safe tile operations", () => {
  assert.match(browserModule, /\bpackCompact\b/);
  assert.match(browserModule, /readUsageMaps/);
  assert.match(browserModule, /deleteUnusedTile/);
  assert.doesNotMatch(browserModule, /Math\.max\(\.\.\.manifest\.tiles\.map/);
  assert.match(browserModule, /buildTilesetBundle/);
  assert.match(browserModule, /selectedIds/);
});

test("tileset C2 keeps later tracks out of scope", () => {
  assert.doesNotMatch(html + browserModule, /BroadcastChannel|autotile brush|animation frame|terrain|passable/);
});
