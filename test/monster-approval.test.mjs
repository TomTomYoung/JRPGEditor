import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const editor = readFileSync('editor.html', 'utf8');

test('image mode exposes monster approval export workflow', () => {
  for (const token of [
    'monsterEditTarget',
    'monsterApprovedPngExport',
    'monsterApprovedManifestExport',
    'exportApprovedMonsterPng',
    'buildApprovedMonsterManifest',
    'exportApprovedMonsterManifest',
    'monsterAsset: null',
    'approved_path: `assets/monsters/approved/${item.id}.png`',
  ]) {
    assert.ok(editor.includes(token), `missing approval workflow token: ${token}`);
  }
});

test('repository monster load preserves identity in image mode', () => {
  assert.ok(editor.includes('loadImageSource(file, { monsterAsset: item })'));
  assert.ok(editor.includes('monsterAsset:monsterMetadataSnapshot(imageState.monsterAsset)'));
  assert.ok(editor.includes('imageState.monsterAsset=importedMonster?monsterMetadataSnapshot(importedMonster):null'));
});
