import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const editor = readFileSync("editor.html", "utf8");

test("monster browser exposes working-versus-approved difference state", () => {
  for (const token of [
    "monsterRepoChangedOnly",
    "monsterRepoDiffState",
    "monsterRepoDiffLabel",
    "monsterRepoBytesEqual",
    "compareMonsterRepoSources",
    "refreshMonsterRepoDiffState",
    "monsterRepoDiffSummary",
    "working≠approved",
    "working=approved",
  ]) {
    assert.ok(editor.includes(token), `missing monster diff token: ${token}`);
  }
});

test("changed-only filter is driven by binary working/approved comparison", () => {
  assert.ok(editor.includes('monsterRepoPath(item, "working")'));
  assert.ok(editor.includes('monsterRepoPath(item, "approved")'));
  assert.ok(editor.includes('fetch(workingUrl, { cache: "no-store" })'));
  assert.ok(editor.includes('fetch(approvedUrl, { cache: "no-store" })'));
  assert.ok(editor.includes('changedOnly && monsterRepoDiffState(item) !== "changed"'));
});

test("manifest reload refreshes diff state without changing approval metadata", () => {
  assert.ok(editor.includes("await refreshMonsterRepoDiffState();"));
  assert.ok(editor.includes("monsterRepoState.diffById.clear();"));
  assert.ok(!editor.includes("approved_revision++"));
});
