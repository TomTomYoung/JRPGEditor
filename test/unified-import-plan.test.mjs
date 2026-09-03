import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { createUnifiedImportPlan } from "../src/unified-import-plan.mjs";
import { migrateGameplayMap } from "../src/unified-map.mjs";

const fixture = name => JSON.parse(fs.readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"));
const size = { width: 2, height: 1 };

test("plans an isolated gameplay import and preserves visual state", () => {
  const unified = migrateGameplayMap(fixture("legacy-gameplay.json"));
  const plan = createUnifiedImportPlan(unified, { target: "gameplay", currentSize: size });
  assert.equal(plan.applicable, true);
  assert.deepEqual(plan.operations[0], { action: "replace", paths: ["metadata", "gameplay", "cells"] });
  assert.ok(plan.preserved.includes("visual"));
  assert.ok(plan.preserved.includes("currentCell"));
});

test("plans an isolated visual import and preserves gameplay state", () => {
  const plan = createUnifiedImportPlan(fixture("legacy-visual.json"), { target: "visual", currentSize: size });
  assert.equal(plan.applicable, true);
  assert.equal(plan.operations[1].encoding, "png-data-url");
  assert.ok(plan.preserved.includes("gameplay"));
  assert.ok(plan.preserved.includes("toolLayers"));
});

test("rejects cross-domain legacy data and size changes", () => {
  const crossDomain = createUnifiedImportPlan(fixture("legacy-gameplay.json"), { target: "visual", currentSize: size });
  assert.equal(crossDomain.applicable, false);
  assert.match(crossDomain.rejectedReasons.join("\n"), /no visual data/);
  const mismatched = createUnifiedImportPlan(fixture("legacy-visual.json"), { target: "visual", currentSize: { width: 1, height: 1 } });
  assert.match(mismatched.rejectedReasons.join("\n"), /automatic resize is disabled/);
});

test("rejects invalid targets, sizes, and source JSON", () => {
  assert.equal(createUnifiedImportPlan("{", { target: "gameplay", currentSize: size }).applicable, false);
  assert.match(createUnifiedImportPlan(fixture("legacy-gameplay.json"), { target: "both", currentSize: size }).rejectedReasons.join("\n"), /target/);
  assert.match(createUnifiedImportPlan(fixture("legacy-gameplay.json"), { target: "gameplay" }).rejectedReasons.join("\n"), /Current editor size/);
});
