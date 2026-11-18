import test from "node:test";
import assert from "node:assert/strict";
import { resizeGameplayMap, resizeUnifiedDocument, validateMapSize } from "../src/gameplay-map-resize.mjs";

function fixture() {
  return { map_id: "town", name: "町", width: 2, height: 2,
    start_position: { x: 1, y: 1, facing: "W" },
    cells: [
      { x: 0, y: 0, tile_id: 7, terrain: "wall", passable: false, event: {type: "quest_flag", flag_id: "door", value: false} },
      { x: 1, y: 0, tile_id: 3, terrain: "floor", passable: true },
      { x: 0, y: 1, tile_id: 5, terrain: "forest", passable: true },
      { x: 1, y: 1, tile_id: 9, terrain: "floor", passable: false, event: {type: "stairs", to_map: "upper", to_x: 8, to_y: 9} },
    ] };
}

test("expansion preserves coordinate data and adds independent editable cells", () => {
  const original = fixture(), before = structuredClone(original);
  const next = resizeGameplayMap(original, 3, 3, 17);
  assert.equal(next.cells.length, 9);
  for (const old of original.cells) assert.deepEqual(next.cells.find(c => c.x === old.x && c.y === old.y), old);
  assert.deepEqual(next.cells.find(c => c.x === 2 && c.y === 2), {
    x: 2, y: 2, tile_id: 17, terrain: "grass", passable: true, encounter_rate: 0, damage_per_step: 0
  });
  next.cells[0].event.value = true;
  assert.deepEqual(original, before);
});

test("cropping removes out-of-bounds cells and clamps only this map's start", () => {
  const original = fixture();
  const next = resizeGameplayMap(original, 2, 1);
  assert.deepEqual(next.cells, original.cells.slice(0, 2));
  assert.deepEqual(next.start_position, { x: 1, y: 0, facing: "W" });
  const wide = resizeGameplayMap(original, 3, 2);
  assert.deepEqual(wide.cells.find(c => c.x === 1 && c.y === 1).event, original.cells[3].event);
  assert.deepEqual(original.start_position, { x: 1, y: 1, facing: "W" });
});

test("invalid dimensions and duplicate coordinates fail without changing the input", () => {
  const original = fixture(), before = structuredClone(original);
  for (const [w, h] of [[0, 1], [-1, 2], [1.5, 2], [1, NaN], [Infinity, 1], [257, 1]]) {
    assert.throws(() => resizeGameplayMap(original, w, h), /1〜256/);
  }
  validateMapSize(256, 256);
  assert.throws(() => resizeGameplayMap({...original, cells: [original.cells[0], original.cells[0]]}, 1, 1), /重複/);
  assert.deepEqual(original, before);
});

test("coordinate ordering and missing cells are normalized without moving existing data", () => {
  const original = fixture();
  original.cells = [original.cells[3], original.cells[0]];
  const next = resizeGameplayMap(original, 2, 2, 13);
  assert.deepEqual(next.cells.map(c => [c.x, c.y, c.tile_id]), [[0, 0, 7], [1, 0, 13], [0, 1, 13], [1, 1, 9]]);
});

test("unified resizing retains image layers and metadata and fills only new positions", () => {
  const gameplay = fixture();
  const source = { format: "dq1editor-map", version: 2, size: {width: 2, height: 2},
    metadata: { extension: {keep: true} }, gameplay: {start_position: gameplay.start_position, extra: "keep"},
    cells: gameplay.cells, visual: { cell_resolution: 16, background: "#123456",
      cells: gameplay.cells.map(({x, y}) => ({x, y, baked: "pixels-"+x+y, current_layer_id: "L"+x+y, layers: [{id: "L"+x+y, type: "text", text: {string: "字"}}]})) } };
  const before = structuredClone(source);
  const expanded = resizeUnifiedDocument(source, 3, 3, 2);
  for (const cell of source.visual.cells) assert.deepEqual(expanded.visual.cells.find(c => c.x === cell.x && c.y === cell.y), cell);
  assert.deepEqual(expanded.visual.cells[8], {x: 2, y: 2, baked: null, layers: []});
  assert.deepEqual(expanded.metadata, source.metadata);
  assert.equal(expanded.gameplay.extra, "keep");
  const cropped = resizeUnifiedDocument(expanded, 1, 1, 2);
  assert.deepEqual(cropped.visual.cells, [source.visual.cells[0]]);
  assert.deepEqual(source, before);
});
