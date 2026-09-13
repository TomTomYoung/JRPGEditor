import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { loadDefaultGameplayBundle, validateDefaultGameplayBundle } from "../src/default-gameplay-assets.mjs";

const manifest = JSON.parse(fs.readFileSync(new URL("../assets/tilesets/overworld/manifest.json", import.meta.url)));
const map = JSON.parse(fs.readFileSync(new URL("../assets/maps/default-overworld.json", import.meta.url)));
const atlas = { width: manifest.atlas.width, height: manifest.atlas.height };
const validateMap = value => {
  validateMap.errors = [];
  return value && typeof value.map_id === "string" && value.type === "overworld" && Number.isInteger(value.width) && Number.isInteger(value.height)
    && Array.isArray(value.cells) && value.cells.every(cell => Number.isInteger(cell.x) && Number.isInteger(cell.y) && Number.isInteger(cell.tile_id) && typeof cell.terrain === "string" && typeof cell.passable === "boolean");
};

test("default gameplay map is complete and references only manifest tiles", () => {
  assert.equal(map.width, 30);
  assert.equal(map.height, 20);
  assert.equal(map.cells.length, 600);
  assert.deepEqual(validateDefaultGameplayBundle({ manifest, map, atlas }, validateMap), { manifest, map, atlas });
  for (const terrain of ["water", "mountain", "town", "castle", "cave", "bridge", "swamp"]) {
    assert.ok(map.cells.some(cell => cell.terrain === terrain), `missing ${terrain} demo cell`);
  }
});

test("bundle loader resolves repository assets beneath a GitHub Pages subpath", async () => {
  const requested = [];
  const fixtures = new Map([
    ["manifest.json", JSON.stringify(manifest)],
    ["default-overworld.json", JSON.stringify(map)]
  ]);
  const fetchImpl = async url => {
    requested.push(url);
    const name = url.split("/").at(-1);
    return { ok: true, text: async () => fixtures.get(name), blob: async () => ({ name }) };
  };
  const result = await loadDefaultGameplayBundle({ baseUrl: "https://example.test/DQ1Editor/index.html", fetchImpl, decodeAtlas: async () => atlas, validateMap });
  assert.deepEqual(requested, [
    "https://example.test/DQ1Editor/assets/tilesets/overworld/manifest.json",
    "https://example.test/DQ1Editor/assets/tilesets/overworld/atlas.png",
    "https://example.test/DQ1Editor/assets/maps/default-overworld.json"
  ]);
  assert.equal(result.map.map_id, "default_overworld");
});

test("bundle validation rejects bad references and atlas dimensions before application", () => {
  const badMap = structuredClone(map); badMap.cells[0].tile_id = 999999;
  assert.throws(() => validateDefaultGameplayBundle({ manifest, map: badMap, atlas }, validateMap), /存在しないtile ID/);
  assert.throws(() => validateDefaultGameplayBundle({ manifest, map, atlas: { width: 1, height: 1 } }, validateMap), /dimension mismatch/);
});

test("bundle loader rejects any failed request without invoking atlas decode", async () => {
  let decoded = false;
  const fetchImpl = async url => ({ ok: !url.endsWith("atlas.png"), status: 404, text: async () => "{}", blob: async () => ({}) });
  await assert.rejects(loadDefaultGameplayBundle({ baseUrl: "https://example.test/app/", fetchImpl, decodeAtlas: async () => { decoded = true; return atlas; }, validateMap }), /Atlasの読込に失敗/);
  assert.equal(decoded, false);
});
