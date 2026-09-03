import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const roster = JSON.parse(readFileSync('assets/monsters/roster.json', 'utf8'));
const manifest = JSON.parse(readFileSync('assets/monsters/manifest.json', 'utf8'));

test('monster roster is a complete five-batch 40-monster plan', () => {
  assert.equal(roster.version, 1);
  assert.equal(roster.target_count, 40);
  assert.equal(roster.batch_size, 8);
  assert.equal(roster.monsters.length, 40);

  const ids = new Set();
  const batches = new Map();
  for (const monster of roster.monsters) {
    assert.match(monster.id, /^[a-z0-9]+(?:_[a-z0-9]+)*$/);
    assert.ok(!ids.has(monster.id), `duplicate roster id: ${monster.id}`);
    ids.add(monster.id);
    assert.ok(['generated', 'planned', 'approved'].includes(monster.status));
    assert.ok(Number.isInteger(monster.tier) && monster.tier >= 1 && monster.tier <= 5);
    assert.ok(Array.isArray(monster.recommended_size) && monster.recommended_size.length === 2);
    assert.ok(Number.isInteger(monster.recommended_colors) && monster.recommended_colors > 0);
    assert.ok(Array.isArray(monster.tags));
    batches.set(monster.batch, (batches.get(monster.batch) || 0) + 1);
  }

  assert.deepEqual([...batches.keys()].sort(), ['batch-001','batch-002','batch-003','batch-004','batch-005']);
  for (const count of batches.values()) assert.equal(count, 8);
});

test('generated roster entries agree with the repository manifest', () => {
  const manifestById = new Map(manifest.monsters.map(monster => [monster.id, monster]));
  const generated = roster.monsters.filter(monster => monster.status === 'generated' || monster.status === 'approved');
  assert.equal(generated.length, manifest.monsters.length);

  for (const monster of generated) {
    const actual = manifestById.get(monster.id);
    assert.ok(actual, `generated roster entry missing from manifest: ${monster.id}`);
    assert.equal(actual.name, monster.name);
    assert.equal(actual.family, monster.family);
    assert.equal(actual.batch, monster.batch);
    assert.deepEqual(actual.recommended_size, monster.recommended_size);
    assert.equal(actual.recommended_colors, monster.recommended_colors);
    assert.deepEqual(actual.tags, monster.tags);
    assert.ok(['generated', 'approved'].includes(actual.status));
  }
});
