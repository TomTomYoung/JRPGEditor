import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const review = JSON.parse(readFileSync('assets/monsters/reviews/review-2026-09-04.json', 'utf8'));
const manifest = JSON.parse(readFileSync('assets/monsters/manifest.json', 'utf8'));
const sheet = readFileSync('doc/monster-candidate-sheet-2026-09-04.md', 'utf8');

const manifestById = new Map(manifest.monsters.map(monster => [monster.id, monster]));

function candidateSection(text) {
  const holdHeading = '\n## Hold — candidate外\n';
  const index = text.indexOf(holdHeading);
  assert.notEqual(index, -1, 'candidate sheet must contain the Hold section');
  return text.slice(0, index);
}

test('candidate review sheet lists every current candidate asset', () => {
  const candidates = review.decisions.filter(row => row.decision === 'candidate');
  assert.equal(candidates.length, 39);

  const candidateText = candidateSection(sheet);
  for (const row of candidates) {
    const monster = manifestById.get(row.id);
    assert.ok(monster, `candidate missing from manifest: ${row.id}`);
    assert.match(candidateText, new RegExp(`\\`${row.id}\\``), `candidate id missing from sheet: ${row.id}`);
    assert.ok(candidateText.includes(`../${monster.path}`), `candidate image missing from sheet: ${row.id}`);
  }
});

test('hold entries are separated from the candidate section', () => {
  const holds = review.decisions.filter(row => row.decision === 'hold');
  assert.equal(holds.length, 1);

  const candidateText = candidateSection(sheet);
  const holdText = sheet.slice(candidateText.length);

  for (const row of holds) {
    const monster = manifestById.get(row.id);
    assert.ok(monster, `hold entry missing from manifest: ${row.id}`);
    assert.ok(!candidateText.includes(`\`${row.id}\``), `hold id leaked into candidate section: ${row.id}`);
    assert.ok(holdText.includes(`\`${row.id}\``), `hold id missing from Hold section: ${row.id}`);
    assert.ok(holdText.includes(`../${monster.path}`), `hold image missing from Hold section: ${row.id}`);
  }
});
