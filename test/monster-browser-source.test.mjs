import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const editor = readFileSync("editor.html", "utf8");

test("monster browser exposes approved, working, and 640 derivative source selection", () => {
  for (const token of [
    'id="monsterRepoSource"',
    'value="approved">現在採用版',
    'value="working">作業版 generated',
    'value="large640">640版',
    'function monsterRepoSourceMode()',
    'function monsterRepoSourceLabel(item, source = monsterRepoSourceMode())',
    'source === "large640"',
    'assets/monsters/large/640/${item?.id}.png',
    'loadMonsterRepoAsset(item, { source })',
    'current/approved · ${revision}',
    'working/generated',
    'large/640 · from approved ${revision}',
  ]) {
    assert.ok(editor.includes(token), `missing monster source UX token: ${token}`);
  }
});

test("monster identity snapshot preserves revision and three-way source provenance", () => {
  for (const token of [
    'approved_revision: Number.isInteger(item.approved_revision) ? item.approved_revision : null',
    'approved_revision_path: typeof item.approved_revision_path === "string" ? item.approved_revision_path : ""',
    'item.source_kind === "large640" ? "large640"',
    'monsterAsset: { ...item, source_kind: source }',
  ]) {
    assert.ok(editor.includes(token), `missing monster provenance token: ${token}`);
  }
});

test("repository monster browser shares the image editor scope", () => {
  const iifeStart = editor.indexOf("(() => {");
  const browserStart = editor.indexOf("// Repository monster asset browser.");
  const manifestLoad = editor.indexOf("loadMonsterRepoManifest();", browserStart);
  const iifeClose = editor.indexOf("})();", manifestLoad);
  const scriptClose = editor.indexOf("</script>", iifeClose);

  assert.ok(iifeStart >= 0, "image editor IIFE start missing");
  assert.ok(browserStart > iifeStart, "monster browser must be inside image editor IIFE");
  assert.ok(manifestLoad > browserStart, "monster manifest load must follow browser setup");
  assert.ok(iifeClose > manifestLoad, "image editor IIFE must close after monster browser setup");
  assert.ok(scriptClose > iifeClose, "script must close after image editor IIFE");
});
