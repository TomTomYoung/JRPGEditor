import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { mergeLegacyMaps } from "../src/unified-map.mjs";
import { createUnifiedPreviewModel } from "../src/unified-preview-model.mjs";

const fixture = name => JSON.parse(fs.readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"));

test("builds a coordinate-ordered read-only preview model", () => {
  const map = mergeLegacyMaps(fixture("legacy-gameplay.json"), fixture("legacy-visual.json"));
  map.visual.cells[0].layers.push({ id: "L1", type: "text", visible: true, opacity: 1, blend_mode: "source-over", affine: [1, 0, 0, 1, 0, 0], filters: [], text: { string: "A", font: "8px monospace", color: "#fff" } });
  const model = createUnifiedPreviewModel(map);
  assert.equal(model.title, "Fixture (test_map)");
  assert.deepEqual(model.cells.map(cell => [cell.x, cell.y]), [[0, 0], [1, 0]]);
  assert.equal(model.cells[0].bakedImage, "data:image/png;base64,AAAA");
  assert.equal(model.cells[0].layerCount, 1);
  assert.equal(model.cells[1].passable, false);
});

test("rejects invalid unified data before building a preview", () => {
  assert.throws(() => createUnifiedPreviewModel({ format: "dq1editor-map", version: 99 }), /Invalid unified map/);
});
