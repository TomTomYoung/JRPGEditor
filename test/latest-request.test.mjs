import assert from "node:assert/strict";
import test from "node:test";
import { createLatestRequestCoordinator } from "../src/latest-request.mjs";

test("latest request invalidates and aborts every older request synchronously", () => {
  const coordinator = createLatestRequestCoordinator();
  const first = coordinator.begin();
  assert.equal(first.isCurrent(), true);
  assert.equal(first.signal.aborted, false);

  const second = coordinator.begin();
  assert.equal(first.isCurrent(), false);
  assert.equal(first.signal.aborted, true);
  assert.equal(second.isCurrent(), true);
  assert.equal(second.signal.aborted, false);
});

test("a slow older completion cannot become current after the latest completion", async () => {
  const coordinator = createLatestRequestCoordinator();
  const applied = [];
  const run = async (name, delay) => {
    const request = coordinator.begin();
    await new Promise(resolve => setTimeout(resolve, delay));
    if (request.isCurrent()) applied.push(name);
  };

  await Promise.all([run("old", 20), run("latest", 0)]);
  assert.deepEqual(applied, ["latest"]);
});
