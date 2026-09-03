import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { analyzeUnifiedImport } from "../src/unified-import-preview.mjs";
import { migrateGameplayMap } from "../src/unified-map.mjs";

const fixture = name => JSON.parse(fs.readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"));

test("reports a valid v2 map without migration changes", () => {
  const analysis = analyzeUnifiedImport(migrateGameplayMap(fixture("legacy-gameplay.json")));
  assert.equal(analysis.kind, "unified-v2");
  assert.equal(analysis.canImport, true);
  assert.deepEqual(analysis.size, { width: 2, height: 1 });
  assert.deepEqual(analysis.changes, []);
});

test("previews legacy gameplay and visual information loss", () => {
  const gameplay = analyzeUnifiedImport(fixture("legacy-gameplay.json"));
  assert.equal(gameplay.kind, "legacy-gameplay");
  assert.match(gameplay.changes.join("\n"), /empty visual cells/);
  assert.match(gameplay.warnings.join("\n"), /No visual data/);
  const visual = analyzeUnifiedImport(fixture("legacy-visual.json"));
  assert.equal(visual.kind, "legacy-visual");
  assert.match(visual.changes.join("\n"), /default gameplay cells/);
  assert.match(visual.warnings.join("\n"), /no layer stack/);
});

test("reports malformed JSON, unknown formats, and unsupported versions", () => {
  assert.equal(analyzeUnifiedImport("{").kind, "invalid-json");
  assert.match(analyzeUnifiedImport({ hello: "world" }).errors[0], /Unknown map format/);
  const unsupported = migrateGameplayMap(fixture("legacy-gameplay.json"));
  unsupported.version = 99;
  const analysis = analyzeUnifiedImport(unsupported);
  assert.equal(analysis.canImport, false);
  assert.match(analysis.errors.join("\n"), /version must be 2/);
  assert.match(analysis.warnings.join("\n"), /unsupported unified version/);
});
