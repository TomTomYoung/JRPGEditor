import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('assets/monsters/manifest.json', 'utf8'));
const review = JSON.parse(readFileSync('assets/monsters/reviews/review-2026-09-04.json', 'utf8'));

test('first-pass monster review covers the full manifest exactly once', () => {
  assert.equal(review.format, 'dq1editor-monster-review');
  assert.equal(review.version, 1);
  assert.equal(review.summary.total, 40);
  assert.equal(review.decisions.length, manifest.monsters.length);

  const manifestIds = new Set(manifest.monsters.map(monster => monster.id));
  const reviewedIds = new Set();
  for (const row of review.decisions) {
    assert.ok(manifestIds.has(row.id), `unknown reviewed monster: ${row.id}`);
    assert.ok(!reviewedIds.has(row.id), `duplicate review decision: ${row.id}`);
    reviewedIds.add(row.id);
    assert.ok(['candidate', 'needs-edit', 'hold'].includes(row.decision));
    assert.equal(typeof row.note, 'string');
    assert.ok(row.note.length > 0);
  }
  assert.deepEqual([...reviewedIds].sort(), [...manifestIds].sort());
});

test('review summary matches decision counts', () => {
  const counts = { candidate: 0, 'needs-edit': 0, hold: 0 };
  for (const row of review.decisions) counts[row.decision]++;
  assert.equal(review.summary.candidate, counts.candidate);
  assert.equal(review.summary.needs_edit, counts['needs-edit']);
  assert.equal(review.summary.hold, counts.hold);
  assert.equal(review.summary.unreviewed, 0);
  assert.deepEqual(counts, { candidate: 34, 'needs-edit': 5, hold: 1 });
});
