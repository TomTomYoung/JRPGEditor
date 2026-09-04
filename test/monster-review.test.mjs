import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const editor = readFileSync("editor.html", "utf8");

test("monster review queue is wired into image mode", () => {
  for (const token of [
    "monsterReviewPrev",
    "monsterReviewNext",
    "monsterReviewCandidate",
    "monsterReviewNeedsEdit",
    "monsterReviewHold",
    "monsterReviewClear",
    "monsterReviewExport",
    "MONSTER_REVIEW_STORAGE_KEY",
    "dq1editor-monster-review-v1",
    "exportMonsterReviewPlan",
    "decision: monsterReviewState.decisions[item.id]?.decision || \"unreviewed\"",
  ]) {
    assert.ok(editor.includes(token), `missing review queue token: ${token}`);
  }
});

test("review decisions are separate from manifest approval", () => {
  assert.ok(editor.includes('setMonsterReviewDecision("candidate")'));
  assert.ok(editor.includes('setMonsterReviewDecision("needs-edit")'));
  assert.ok(editor.includes('setMonsterReviewDecision("hold")'));
  assert.ok(editor.includes('status === "generated"'));
});
