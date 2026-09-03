import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  adaptGameplayEditorState,
  adaptVisualEditorState,
  combineEditorStates,
} from "../src/unified-map-adapters.mjs";

const fixture = name => JSON.parse(fs.readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"));
const canvas = data => ({ data });
const serializeCanvas = value => value.data;

function visualState() {
  return {
    n: 8,
    cols: 2,
    rows: 1,
    backgroundColor: "#123456",
    mapCells: [
      {
        canvas: canvas("data:image/png;base64,CELL0"),
        layers: [
          {
            id: "L1",
            type: "raster",
            canvas: canvas("data:image/png;base64,LAYER1"),
            visible: true,
            opacity: 0.5,
            blendMode: "multiply",
            affine: { a: 1, b: 0, c: 0, d: 1, e: 2, f: 3 },
            filters: { stack: [{ type: "grayscale" }] },
          },
          {
            id: "L2",
            type: "text",
            visible: false,
            text: { str: "A", font: "8px monospace", color: "#ffffff" },
          },
        ],
      },
      { canvas: canvas("data:image/png;base64,CELL1"), layers: [] },
    ],
  };
}

test("adapts the gameplay editor state wrapper", () => {
  const state = { map: fixture("legacy-gameplay.json"), ui: { selectedCell: null } };
  const adapted = adaptGameplayEditorState(state);
  assert.equal(adapted.metadata.map_id, "test_map");
  assert.equal(adapted.cells[1].terrain, "wall");
});

test("adapts baked cells and serializable visual layers", () => {
  const state = visualState();
  const before = structuredClone(state);
  const adapted = adaptVisualEditorState(state, { serializeCanvas });
  assert.deepEqual(state, before);
  assert.equal(adapted.visual.cells[0].baked.data, "data:image/png;base64,CELL0");
  assert.deepEqual(adapted.visual.cells[0].layers[0].affine, [1, 0, 0, 1, 2, 3]);
  assert.equal(adapted.visual.cells[0].layers[0].content.data, "data:image/png;base64,LAYER1");
  assert.deepEqual(adapted.visual.cells[0].layers[1].text, { string: "A", font: "8px monospace", color: "#ffffff" });
});

test("combines editor snapshots only when their sizes match", () => {
  const combined = combineEditorStates({ map: fixture("legacy-gameplay.json") }, visualState(), { serializeCanvas });
  assert.equal(combined.metadata.map_id, "test_map");
  assert.equal(combined.visual.cell_resolution, 8);
  const mismatched = visualState();
  mismatched.cols = 1;
  mismatched.mapCells = mismatched.mapCells.slice(0, 1);
  assert.throws(() => combineEditorStates(fixture("legacy-gameplay.json"), mismatched, { serializeCanvas }), /sizes do not match/);
});

test("rejects unsupported layers and non-PNG canvas serialization", () => {
  const unsupported = visualState();
  unsupported.mapCells[0].layers[0].type = "video";
  assert.throws(() => adaptVisualEditorState(unsupported, { serializeCanvas }), /unsupported layer type/);
  assert.throws(() => adaptVisualEditorState(visualState(), { serializeCanvas: () => "not-an-image" }), /PNG data URL/);
});
