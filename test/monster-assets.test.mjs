import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const manifestPath = 'assets/monsters/manifest.json';
const pngSignature = Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);

function inspectPng(path) {
  const data = readFileSync(path);
  assert.ok(data.subarray(0, 8).equals(pngSignature), `${path} is not PNG`);

  let offset = 8;
  let width = 0;
  let height = 0;
  let sawIhdr = false;
  let sawIend = false;
  const idat = [];

  while (offset + 12 <= data.length) {
    const length = data.readUInt32BE(offset);
    const typeStart = offset + 4;
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + length;
    const next = chunkEnd + 4;
    assert.ok(next <= data.length, `${path} has truncated PNG chunk`);

    const type = data.toString('ascii', typeStart, typeStart + 4);
    if (type === 'IHDR') {
      assert.equal(length, 13, `${path} invalid IHDR length`);
      width = data.readUInt32BE(chunkStart);
      height = data.readUInt32BE(chunkStart + 4);
      sawIhdr = true;
    } else if (type === 'IDAT') {
      idat.push(data.subarray(chunkStart, chunkEnd));
    } else if (type === 'IEND') {
      sawIend = true;
      break;
    }
    offset = next;
  }

  assert.ok(sawIhdr, `${path} missing IHDR`);
  assert.ok(sawIend, `${path} missing IEND`);
  assert.ok(idat.length > 0, `${path} missing IDAT`);
  assert.doesNotThrow(
    () => inflateSync(Buffer.concat(idat)),
    `${path} has undecodable PNG image data`,
  );
  return [width, height];
}

test('monster manifest points to valid unique PNG assets', () => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.version, 1);
  assert.ok(Array.isArray(manifest.monsters));
  assert.ok(manifest.monsters.length > 0);

  const ids = new Set();
  const paths = new Set();
  for (const monster of manifest.monsters) {
    assert.match(monster.id, /^[a-z0-9]+(?:_[a-z0-9]+)*$/);
    assert.ok(!ids.has(monster.id), `duplicate monster id: ${monster.id}`);
    ids.add(monster.id);

    assert.equal(typeof monster.path, 'string');
    assert.ok(monster.path.startsWith('assets/monsters/'));
    assert.ok(!paths.has(monster.path), `duplicate monster path: ${monster.path}`);
    paths.add(monster.path);
    assert.ok(existsSync(monster.path), `missing asset: ${monster.path}`);

    const [width, height] = inspectPng(monster.path);
    assert.ok(width > 0 && height > 0);
    if (Array.isArray(monster.recommended_size)) {
      assert.deepEqual(monster.recommended_size, [width, height], `${monster.id} recommended_size must match PNG`);
    }
    assert.ok(['generated', 'approved'].includes(monster.status));
    assert.equal(typeof monster.family, 'string');
    assert.ok(Array.isArray(monster.tags));
  }
});
