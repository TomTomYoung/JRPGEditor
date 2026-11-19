import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("gameplay editor exposes manifest and atlas loading without removing legacy input", () => {
  for (const id of ["tilesetInput", "tilesetManifestInput", "tilesetAtlasInput", "tilesetModeStatus", "manifestTileSearch", "manifestTileGroup", "manifestTileList"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`), `missing #${id}`);
  }
  assert.match(html, /mode:"legacy"/);
  assert.match(html, /mode\s*=\s*"manifest"/);
});

test("manifest rendering resolves stable IDs to explicit rects", () => {
  assert.match(html, /tilesById\.get\(id\)/);
  assert.match(html, /tile\.rect\.x,tile\.rect\.y,tile\.rect\.w,tile\.rect\.h/);
  assert.match(html, /import\("\.\/src\/tileset-validation\.mjs"\)/);
  assert.match(html, /missingTileCells\(state\.map\.cells, state\.tileset\)/);
});

test("manifest mode saves the manifest reference rather than the atlas object URL", () => {
  assert.match(html, /currentTilesetReference/);
  assert.match(html, /state\.tileset\.manifestUrl/);
});

test("manifest animations resolve representative logical IDs at render time", () => {
  assert.match(html, /resolveAnimationFrame/);
  assert.match(html, /item\.frames\[0\]===id/);
  assert.match(html, /requestAnimationFrame\(tick\)/);
  assert.match(html, /const logicalId = cell\.tile_id;/);
  assert.doesNotMatch(html, /(?:cell\.tile_id|tileId)\s*\|\s*0/);
});

test("manifest autotile brush explicitly applies bitmask results to map cells", () => {
  for (const id of ["toolAutotile", "autotileBrush"]) assert.match(html,new RegExp(`id=["']${id}["']`));
  assert.match(html,/applyAutotileBrush/);
  assert.match(html,/state\.map\.cells\s*=\s*state\.tileset\.applyAutotile/);
});
