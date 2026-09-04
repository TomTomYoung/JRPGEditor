import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('assets/monsters/manifest.json', 'utf8'));
const initialApproval = JSON.parse(readFileSync('assets/monsters/approvals/approval-2026-09-04.json', 'utf8'));

test('all current monster assets are explicitly approved', () => {
  assert.equal(manifest.monsters.length, 40);
  for (const monster of manifest.monsters) {
    assert.equal(monster.status, 'approved', `${monster.id} must be approved`);
    assert.equal(typeof monster.approved_path, 'string');
    assert.ok(existsSync(monster.approved_path), `missing approved asset: ${monster.approved_path}`);
    assert.ok(Number.isInteger(monster.approved_revision) && monster.approved_revision >= 1);
    assert.equal(typeof monster.approved_revision_path, 'string');
    assert.ok(existsSync(monster.approved_revision_path), `missing revision snapshot: ${monster.approved_revision_path}`);

    const expectedRevision = `r${String(monster.approved_revision).padStart(3, '0')}`;
    assert.ok(
      monster.approved_revision_path.includes(`/revisions/${expectedRevision}/`),
      `${monster.id} revision path must match approved_revision`,
    );

    const approvedBytes = readFileSync(monster.approved_path);
    const revisionBytes = readFileSync(monster.approved_revision_path);
    assert.ok(
      approvedBytes.equals(revisionBytes),
      `${monster.id} approved asset must match its current revision snapshot`,
    );
  }
});

test('initial full-set approval records all forty manifest ids exactly once', () => {
  assert.equal(initialApproval.format, 'dq1editor-monster-approval');
  assert.equal(initialApproval.version, 1);
  assert.equal(initialApproval.approved_by, 'user');
  assert.equal(initialApproval.revision, 1);
  assert.equal(initialApproval.count, 40);
  assert.equal(initialApproval.approved_ids.length, 40);

  const ids = manifest.monsters.map(monster => monster.id).sort();
  const approvedIds = [...new Set(initialApproval.approved_ids)].sort();
  assert.equal(approvedIds.length, 40);
  assert.deepEqual(approvedIds, ids);
});
