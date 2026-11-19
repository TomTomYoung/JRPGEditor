import assert from 'node:assert/strict';
import test from 'node:test';
import { TilesetSaveState } from '../src/tileset-save-state.mjs';

test('separate definition and PNG exports preserve the other unsaved component', () => {
  const record = new TilesetSaveState({definition:'d0',pixels:'p0'});
  const current = {definition:'d1',pixels:'p1'}, shot = record.capture(current);
  record.exported(shot,'one-tile.png','chip');
  assert.deepEqual(record.changed(current),{definition:true,pixels:true});
  record.exported(shot,'manifest.json','definition');
  assert.deepEqual(record.changed(current),{definition:false,pixels:true});
  record.exported(shot,'atlas.png','pixels');
  assert.equal(record.dirty(current),false);
});

test('old bundle snapshots cannot clear newer edits or another opened tileset', () => {
  const record = new TilesetSaveState();
  const old = record.capture({definition:'old',pixels:'old'});
  record.exported(old,'old.zip','bundle');
  assert.equal(record.dirty({definition:'new',pixels:'new'}),true);
  record.reset({definition:'other',pixels:null});
  assert.equal(record.exported(old,'old.zip','bundle'),false);
  assert.equal(record.last,null);
});

test('opening the matching PNG preserves unsaved definitions and invalidates old exports', () => {
  const record = new TilesetSaveState({definition:'opened',pixels:null});
  const old = record.capture({definition:'edited',pixels:null});
  record.openedPixels('new PNG');
  assert.deepEqual(record.changed({definition:'edited',pixels:'new PNG'}),{definition:true,pixels:false});
  assert.equal(record.exported(old,'old.json','definition'),false);
  assert.equal(record.dirty({definition:'opened',pixels:'new PNG'}),false);
});
