import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const review = JSON.parse(readFileSync('assets/monsters/reviews/review-2026-09-04.json', 'utf8'));
const manifest = JSON.parse(readFileSync('assets/monsters/manifest.json', 'utf8'));
const sheet = readFileSync('doc/monster-candidate-sheet-2026-09-04.md', 'utf8');

const manifestById = new Map(manifest.monsters.map(monster => [monster.id, monster]));

function sectionBounds(text) {
  const candidateStart = text.indexOf('\n## Batch 001\n');
  const holdStart = text.indexOf('\n## Hold — candidate外\n');
  assert.notEqual(candidateStart, -1, 'candidate sheet must contain Batch 001');
  assert.notEqual(holdStart, -1, 'candidate sheet must contain the Hold section');
  assert.ok(candidateStart < holdStart, 'candidate batches must precede the Hold section');
  return { candidateStart, holdStart };
}

function candidateSection(text) {
  const { candidateStart, holdStart } = sectionBounds(text);
  return text.slice(candidateStart, holdStart);
}

function holdSection(text) {
  const { holdStart } = sectionBounds(text);
  return text.slice(holdStart);
}

test('candidate review sheet lists every current candidate asset', () => {
  const candidates = review.decisions.filter(row => row.decision === 'candidate');
  assert.equal(candidates.length, 39);

  const candidateText = candidateSection(sheet);
  for (const row of candidates) {
    const monster = manifestById.get(row.id);
    assert.ok(monster, `candidate missing from manifest: ${row.id}`);
    assert.ok(candidateText.includes(`\`${row.id}\``), `candidate id missing from sheet: ${row.id}`);
    assert.ok(candidateText.includes(`../${monster.path}`), `candidate image missing from sheet: ${row.id}`);
  }
});

test('hold entries are separated from the candidate section', () => {
  const holds = review.decisions.filter(row => row.decision === 'hold');
  assert.equal(holds.length, 1);

  const candidateText = candidateSection(sheet);
  const holdText = holdSection(sheet);

  for (const row of holds) {
    const monster = manifestById.get(row.id);
    assert.ok(monster, `hold entry missing from manifest: ${row.id}`);
    assert.ok(!candidateText.includes(`\`${row.id}\``), `hold id leaked into candidate section: ${row.id}`);
    assert.ok(holdText.includes(`\`${row.id}\``), `hold id missing from Hold section: ${row.id}`);
    assert.ok(holdText.includes(`../${monster.path}`), `hold image missing from Hold section: ${row.id}`);
  }
});
