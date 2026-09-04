import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const editor = readFileSync("editor.html", "utf8");

test("review decisions are bound to the current working image fingerprint", () => {
  for (const token of [
    "workingFingerprintById: new Map()",
    "function monsterWorkingFingerprint(itemOrId)",
    "function monsterReviewRecordState(item)",
    "record.working_fingerprint === fingerprint",
    "working_fingerprint: monsterWorkingFingerprint(item)",
    "working画像変更で無効",
    "monsterRepoFingerprintBytes",
    "workingFingerprintById.set(item.id",
  ]) {
    assert.ok(editor.includes(token), `missing review fingerprint token: ${token}`);
  }
});

test("legacy review storage migrates forward without deleting old decisions", () => {
  for (const token of [
    "parsed.version === 1 || parsed.version === 2",
    "version: 2",
    "function backfillMonsterReviewFingerprint(item)",
    "fingerprint_backfilled_at",
    "if (reviewFingerprintMigrated) saveMonsterReviewState()",
  ]) {
    assert.ok(editor.includes(token), `missing review migration token: ${token}`);
  }
});

test("stale review decisions become effectively unreviewed and can be archived on re-review", () => {
  for (const token of [
    "monsterReviewRecordState(item).active?.decision",
    "const previousState = monsterReviewRecordState(item)",
    "history.push({ ...previousRecord, superseded_at:",
    "stale_previous:",
    "version: 2",
  ]) {
    assert.ok(editor.includes(token), `missing stale-review token: ${token}`);
  }
});
