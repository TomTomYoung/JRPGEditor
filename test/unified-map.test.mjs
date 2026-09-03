import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  mergeLegacyMaps,
  migrateGameplayMap,
  migrateVisualMap,
  parseUnifiedMap,
  serializeUnifiedMap,
  validateUnifiedMap,
} from "../src/unified-map.mjs";

const fixture = name => JSON.parse(fs.readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8"));

test("migrates gameplay without mutating its legacy input", () => {
  const legacy = fixture("legacy-gameplay.json");
  const before = structuredClone(legacy);
  const migrated = migrateGameplayMap(legacy);
  assert.deepEqual(legacy, before);
  assert.equal(migrated.format, "dq1editor-map");
  assert.equal(migrated.version, 2);
  assert.equal(migrated.cells[1].passable, false);
  assert.equal(migrated.visual.cells.length, 2);
});

test("migrates baked visual cells without inventing layers", () => {
  const migrated = migrateVisualMap(fixture("legacy-visual.json"));
  assert.equal(migrated.visual.cell_resolution, 8);
  assert.equal(migrated.visual.background, "#123456");
  assert.equal(migrated.visual.cells[0].baked.data, "data:image/png;base64,AAAA");
  assert.deepEqual(migrated.visual.cells[0].layers, []);
  assert.equal(migrated.visual.cells[1].baked, null);
});

test("merges equal-sized legacy maps and round-trips version 2 JSON", () => {
  const merged = mergeLegacyMaps(fixture("legacy-gameplay.json"), fixture("legacy-visual.json"));
  const parsed = parseUnifiedMap(serializeUnifiedMap(merged));
  assert.deepEqual(parsed, merged);
  assert.deepEqual(validateUnifiedMap(parsed), []);
});

test("rejects mismatched sizes, duplicate coordinates, and unknown versions", () => {
  const gameplay = fixture("legacy-gameplay.json");
  const visual = fixture("legacy-visual.json");
  visual.cols = 1;
  visual.cells = [visual.cells[0]];
  assert.throws(() => mergeLegacyMaps(gameplay, visual), /sizes do not match/);

  const migrated = migrateGameplayMap(gameplay);
  migrated.cells[1] = { ...migrated.cells[0] };
  assert.match(validateUnifiedMap(migrated).join("\n"), /duplicate coordinate/);
  migrated.version = 99;
  assert.throws(() => parseUnifiedMap(JSON.stringify(migrated)), /version must be 2/);

  gameplay.cells.push({ ...gameplay.cells[0] });
  assert.throws(() => migrateGameplayMap(gameplay), /Duplicate legacy gameplay coordinate/);
});
