import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const sourceManifest = JSON.parse(readFileSync("assets/monsters/manifest.json", "utf8"));
const largeManifest = JSON.parse(readFileSync("assets/monsters/large/manifest.json", "utf8"));
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function inspectPng(path) {
  const data = readFileSync(path);
  assert.ok(data.subarray(0, 8).equals(pngSignature), `${path} is not PNG`);
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = -1;
  let bitDepth = -1;
  let interlace = -1;
  const idat = [];
  let sawIend = false;

  while (offset + 12 <= data.length) {
    const length = data.readUInt32BE(offset);
    const typeStart = offset + 4;
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + length;
    const next = chunkEnd + 4;
    assert.ok(next <= data.length, `${path} has truncated PNG chunk`);
    const type = data.toString("ascii", typeStart, typeStart + 4);
    if (type === "IHDR") {
      width = data.readUInt32BE(chunkStart);
      height = data.readUInt32BE(chunkStart + 4);
      bitDepth = data[chunkStart + 8];
      colorType = data[chunkStart + 9];
      interlace = data[chunkStart + 12];
    } else if (type === "IDAT") {
      idat.push(data.subarray(chunkStart, chunkEnd));
    } else if (type === "IEND") {
      sawIend = true;
      break;
    }
    offset = next;
  }

  assert.ok(sawIend, `${path} missing IEND`);
  assert.ok(idat.length > 0, `${path} missing IDAT`);
  assert.doesNotThrow(() => inflateSync(Buffer.concat(idat)), `${path} has undecodable IDAT`);
  return { width, height, bitDepth, colorType, interlace };
}

test("640 monster derivative manifest covers the full approved set", () => {
  assert.equal(largeManifest.version, 1);
  assert.equal(largeManifest.role, "large-render-derivative");
  assert.deepEqual(largeManifest.target_size, [640, 640]);
  assert.equal(largeManifest.count, 40);
  assert.equal(largeManifest.monsters.length, 40);

  const sourceById = new Map(sourceManifest.monsters.map(monster => [monster.id, monster]));
  const ids = new Set();

  for (const entry of largeManifest.monsters) {
    assert.ok(!ids.has(entry.id), `duplicate large monster id: ${entry.id}`);
    ids.add(entry.id);
    const source = sourceById.get(entry.id);
    assert.ok(source, `large monster missing from source manifest: ${entry.id}`);
    assert.equal(source.status, "approved", `${entry.id} source must remain approved`);
    assert.equal(entry.source_path, source.approved_path, `${entry.id} source_path drift`);
    assert.equal(entry.source_revision, source.approved_revision, `${entry.id} source revision drift; rebuild 640 asset`);
    assert.equal(entry.source_revision_path, source.approved_revision_path, `${entry.id} revision path drift`);
    assert.equal(entry.source_sha256, sha256(source.approved_path), `${entry.id} approved PNG changed; rebuild 640 asset`);
    assert.ok(existsSync(entry.path), `missing 640 asset: ${entry.path}`);
    assert.equal(entry.sha256, sha256(entry.path), `${entry.id} 640 PNG hash drift`);
    assert.deepEqual(entry.size, [640, 640]);
    assert.equal(entry.scale_mode, "nearest-integer-centered");

    const png = inspectPng(entry.path);
    assert.deepEqual([png.width, png.height], [640, 640], `${entry.id} must be 640x640`);
    assert.equal(png.bitDepth, 8, `${entry.id} large PNG must be 8-bit`);
    assert.equal(png.colorType, 6, `${entry.id} large PNG must be RGBA`);
    assert.equal(png.interlace, 0, `${entry.id} large PNG must be non-interlaced`);

    const expectedFactor = Math.floor(640 / entry.source_size[0]);
    const expectedContent = entry.source_size[0] * expectedFactor;
    const expectedOffset = Math.floor((640 - expectedContent) / 2);
    assert.equal(entry.scale_factor, expectedFactor, `${entry.id} scale factor drift`);
    assert.deepEqual(entry.content_rect, [expectedOffset, expectedOffset, expectedContent, expectedContent]);
  }

  assert.equal(ids.size, sourceManifest.monsters.length, "640 manifest must cover every source monster exactly once");
});
