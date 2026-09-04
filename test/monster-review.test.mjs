import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const editor = readFileSync("editor.html", "utf8");

test("monster review queue is wired into image mode", () => {
  for (const token of [
    "monsterReviewPrev",
    "monsterReviewNext",
    "monsterReviewNextUnreviewed",
    "monsterReviewCandidate",
    "monsterReviewNeedsEdit",
    "monsterReviewHold",
    "monsterReviewClear",
    "monsterReviewExport",
    "monsterReviewImportFile",
    "MONSTER_REVIEW_STORAGE_KEY",
    "dq1editor-monster-review-v1",
    "exportMonsterReviewPlan",
    "importMonsterReviewPlan",
    "openNextUnreviewedMonster",
  ]) {
    assert.ok(editor.includes(token), `missing review queue token: ${token}`);
  }
});

test("review decisions remain separate from manifest approval", () => {
  assert.ok(editor.includes('setMonsterReviewDecision("candidate")'));
  assert.ok(editor.includes('setMonsterReviewDecision("needs-edit")'));
  assert.ok(editor.includes('setMonsterReviewDecision("hold")'));
  assert.ok(editor.includes('return monsterRepoState.items.filter(item => item && item.id);'));
});

test("direct repository asset load synchronizes review target regardless of approval status", () => {
  assert.ok(editor.includes('if (item?.id)'));
  assert.ok(editor.includes('monsterReviewState.currentId = item.id'));
});

test("review JSON import validates format and decision vocabulary", () => {
  assert.ok(editor.includes('payload.format !== "dq1editor-monster-review"'));
  assert.ok(editor.includes('row.decision !== "candidate"'));
  assert.ok(editor.includes('row.decision !== "needs-edit"'));
  assert.ok(editor.includes('row.decision !== "hold"'));
});
