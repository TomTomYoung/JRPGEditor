import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const manifestPath = "assets/monsters/manifest.json";

function run(...args) {
  return spawnSync(process.execPath, ["scripts/monster-revision.mjs", ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

test("revision CLI status is read-only and covers all approved monsters", () => {
  const before = readFileSync(manifestPath, "utf8");
  const result = run("status");
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.total_approved, 40);
  assert.equal(output.changed_count + output.unchanged_count, 40);
  assert.equal(output.monsters.length, 40);
  for (const row of output.monsters) {
    assert.equal(typeof row.changed, "boolean");
    assert.equal(typeof row.working_sha256, "string");
    assert.equal(typeof row.approved_sha256, "string");
  }
  assert.equal(readFileSync(manifestPath, "utf8"), before);
});

test("revision CLI changed-only status returns exactly the pending subset", () => {
  const allResult = run("status");
  const changedResult = run("status", "--changed-only");
  assert.equal(allResult.status, 0, allResult.stderr);
  assert.equal(changedResult.status, 0, changedResult.stderr);
  const all = JSON.parse(allResult.stdout);
  const changed = JSON.parse(changedResult.stdout);
  assert.equal(changed.changed_only, true);
  assert.equal(changed.monsters.length, all.changed_count);
  assert.ok(changed.monsters.every(row => row.changed));
});

test("revision CLI plan is read-only and reports the next revision", () => {
  const before = readFileSync(manifestPath, "utf8");
  const result = run("plan", "moss_blob");
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.id, "moss_blob");
  assert.equal(output.current_revision, 1);
  assert.equal(output.next_revision, 2);
  assert.equal(output.next_revision_label, "r002");
  assert.equal(typeof output.working_sha256, "string");
  assert.equal(typeof output.approved_sha256, "string");
  assert.equal(readFileSync(manifestPath, "utf8"), before);
});

test("revision CLI refuses approve without explicit user approval", () => {
  const before = readFileSync(manifestPath, "utf8");
  const result = run("approve", "moss_blob");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /requires explicit --user-approved/);
  assert.equal(readFileSync(manifestPath, "utf8"), before);
});
