import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { applyGameplayImportPlan, createGameplayMapFromImportPlan } from "../src/unified-gameplay-import.mjs";
import { createUnifiedImportPlan } from "../src/unified-import-plan.mjs";
import { migrateGameplayMap } from "../src/unified-map.mjs";

const fixture = name => JSON.parse(fs.readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"));
const current = { map: { map_id: "before", width: 2, height: 1 }, tileset: { image: "preserved" }, ui: { tool: "paint" }, visual: { sentinel: true } };
const options = { target: "gameplay", currentSize: { width: 2, height: 1 } };

test("constructs gameplay editor schema fields from a unified-v2 plan", () => {
  const plan = createUnifiedImportPlan(migrateGameplayMap(fixture("legacy-gameplay.json")), options), map = createGameplayMapFromImportPlan(plan);
  assert.equal(map.map_id, "test_map"); assert.equal(map.type, "town"); assert.equal(map.tileset, "fixture.png");
  assert.equal(map.cells[1].tile_id, 8); assert.equal(map.start_position.facing, "E");
});

test("atomically replaces only map state and preserves unrelated editor state", () => {
  const before = structuredClone(current), plan = createUnifiedImportPlan(fixture("legacy-gameplay.json"), options);
  const next = applyGameplayImportPlan(current, plan, { validateMap: () => true });
  assert.equal(next.map.map_id, "test_map"); assert.deepEqual(next.tileset, current.tileset); assert.deepEqual(next.ui, current.ui); assert.deepEqual(next.visual, current.visual);
  assert.deepEqual(current, before);
});

test("rejects non-applicable, cross-domain, and schema-invalid plans without mutation", () => {
  const before = structuredClone(current);
  const mismatch = createUnifiedImportPlan(fixture("legacy-gameplay.json"), { target: "gameplay", currentSize: { width: 1, height: 1 } });
  assert.throws(() => applyGameplayImportPlan(current, mismatch, { validateMap: () => true }), /not applicable/);
  const visual = createUnifiedImportPlan(fixture("legacy-visual.json"), options);
  assert.throws(() => applyGameplayImportPlan(current, visual, { validateMap: () => true }), /not applicable/);
  const validPlan = createUnifiedImportPlan(fixture("legacy-gameplay.json"), options);
  assert.throws(() => applyGameplayImportPlan(current, validPlan, { validateMap: () => ({ valid: false, errors: ["invalid terrain"] }) }), /invalid terrain/);
  assert.deepEqual(current, before);
});
