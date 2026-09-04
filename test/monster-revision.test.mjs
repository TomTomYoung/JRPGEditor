import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  applyMonsterRevisionMetadata,
  buildMonsterApprovalRecord,
  formatMonsterRevision,
  monsterApprovedPath,
  monsterRevisionPath,
  planMonsterRevision,
} from "../src/monster-revision.mjs";

const manifest = JSON.parse(readFileSync("assets/monsters/manifest.json", "utf8"));

test("revision labels and paths are canonical", () => {
  assert.equal(formatMonsterRevision(1), "r001");
  assert.equal(formatMonsterRevision(12), "r012");
  assert.equal(monsterApprovedPath("moss_blob"), "assets/monsters/approved/moss_blob.png");
  assert.equal(monsterRevisionPath("moss_blob", 2), "assets/monsters/revisions/r002/moss_blob.png");
  assert.throws(() => formatMonsterRevision(0), /invalid monster revision/);
  assert.throws(() => monsterRevisionPath("../escape", 2), /invalid monster id/);
});

test("plans exactly one next revision without mutating manifest", () => {
  const before = JSON.stringify(manifest);
  const plan = planMonsterRevision(manifest, "moss_blob");
  assert.equal(plan.current_revision, 1);
  assert.equal(plan.next_revision, 2);
  assert.equal(plan.next_revision_label, "r002");
  assert.equal(plan.working_path, "assets/monsters/generated/batch-001/moss_blob.png");
  assert.equal(plan.approved_path, "assets/monsters/approved/moss_blob.png");
  assert.equal(plan.current_revision_path, "assets/monsters/revisions/r001/moss_blob.png");
  assert.equal(plan.next_revision_path, "assets/monsters/revisions/r002/moss_blob.png");
  assert.equal(JSON.stringify(manifest), before);
});

test("metadata update advances only the selected monster by one revision", () => {
  const next = applyMonsterRevisionMetadata(manifest, "moss_blob", 2);
  const changed = next.monsters.find(item => item.id === "moss_blob");
  const untouched = next.monsters.find(item => item.id === "ember_moth");
  assert.equal(changed.status, "approved");
  assert.equal(changed.approved_revision, 2);
  assert.equal(changed.approved_revision_path, "assets/monsters/revisions/r002/moss_blob.png");
  assert.equal(untouched.approved_revision, 1);
  assert.equal(manifest.monsters.find(item => item.id === "moss_blob").approved_revision, 1);
  assert.throws(
    () => applyMonsterRevisionMetadata(manifest, "moss_blob", 3),
    /advance exactly once/,
  );
});

test("single-monster approval record preserves provenance", () => {
  const plan = planMonsterRevision(manifest, "moss_blob");
  const record = buildMonsterApprovalRecord({
    plan,
    approvedAt: "2026-09-04T12:00:00.000Z",
    note: "pixel cleanup",
    sourceSha256: "a".repeat(64),
    previousApprovedSha256: "b".repeat(64),
  });
  assert.equal(record.format, "dq1editor-monster-approval");
  assert.equal(record.scope, "single-monster-revision");
  assert.equal(record.approved_by, "user");
  assert.equal(record.id, "moss_blob");
  assert.equal(record.from_revision, 1);
  assert.equal(record.revision, 2);
  assert.equal(record.revision_path, "assets/monsters/revisions/r002/moss_blob.png");
  assert.equal(record.note, "pixel cleanup");
});
