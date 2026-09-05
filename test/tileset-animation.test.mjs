import assert from "node:assert/strict";
import test from "node:test";
import { removeAnimation, resolveAnimationFrame, upsertAnimation, validateAnimationDefinitions } from "../src/tileset-animation.mjs";

const animation = { id: "water", frames: [2, 4, 6], durations_ms: [100, 200, 100], loop: true };

test("validates animation IDs, frame references, durations, and loop metadata", () => {
  assert.deepEqual(validateAnimationDefinitions([animation], new Set([2, 4, 6])), []);
  assert.match(validateAnimationDefinitions([{ ...animation, frames: [2, 9], durations_ms: [100] }], new Set([2, 4, 6])).join("\n"), /missing tile ID 9|one positive integer per frame/);
  assert.match(validateAnimationDefinitions([animation, animation], new Set([2, 4, 6])).join("\n"), /duplicate ID water/);
});

test("resolves looping and non-looping frames deterministically", () => {
  assert.equal(resolveAnimationFrame(animation, 0), 2);
  assert.equal(resolveAnimationFrame(animation, 100), 4);
  assert.equal(resolveAnimationFrame(animation, 399), 6);
  assert.equal(resolveAnimationFrame(animation, 400), 2);
  assert.equal(resolveAnimationFrame({ ...animation, loop: false }, 999), 6);
});

test("upserts and removes definitions without mutating inputs", () => {
  const source = [animation], updated = upsertAnimation(source, { ...animation, durations_ms: [50, 50, 50] }, new Set([2, 4, 6]));
  assert.deepEqual(source[0].durations_ms, [100, 200, 100]);
  assert.deepEqual(updated[0].durations_ms, [50, 50, 50]);
  assert.deepEqual(removeAnimation(updated, "water"), []);
});
