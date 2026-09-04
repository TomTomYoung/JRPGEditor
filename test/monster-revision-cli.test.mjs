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
