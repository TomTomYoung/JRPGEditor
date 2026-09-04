#!/usr/bin/env node

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";

const SOURCE_MANIFEST = "assets/monsters/manifest.json";
const OUTPUT_DIR = "assets/monsters/large/640";
const OUTPUT_MANIFEST = "assets/monsters/large/manifest.json";
const TARGET_SIZE = 640;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngRgba8(data, label) {
  if (!data.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`${label}: invalid PNG signature`);

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let compression = -1;
  let filterMethod = -1;
  let interlace = -1;
  const idat = [];

  while (offset + 12 <= data.length) {
    const length = data.readUInt32BE(offset);
    const typeStart = offset + 4;
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + length;
    const next = chunkEnd + 4;
    if (next > data.length) throw new Error(`${label}: truncated PNG chunk`);
    const type = data.toString("ascii", typeStart, typeStart + 4);
    if (type === "IHDR") {
      if (length !== 13) throw new Error(`${label}: invalid IHDR length`);
      width = data.readUInt32BE(chunkStart);
      height = data.readUInt32BE(chunkStart + 4);
      bitDepth = data[chunkStart + 8];
      colorType = data[chunkStart + 9];
      compression = data[chunkStart + 10];
      filterMethod = data[chunkStart + 11];
      interlace = data[chunkStart + 12];
    } else if (type === "IDAT") {
      idat.push(data.subarray(chunkStart, chunkEnd));
    } else if (type === "IEND") {
      break;
    }
    offset = next;
  }

  if (!width || !height || !idat.length) throw new Error(`${label}: incomplete PNG`);
  if (bitDepth !== 8 || colorType !== 6 || compression !== 0 || filterMethod !== 0 || interlace !== 0) {
    throw new Error(`${label}: expected non-interlaced 8-bit RGBA PNG, got bitDepth=${bitDepth} colorType=${colorType} interlace=${interlace}`);
  }

  const bytesPerPixel = 4;
  const stride = width * bytesPerPixel;
  const inflated = inflateSync(Buffer.concat(idat));
  const expected = (stride + 1) * height;
  if (inflated.length !== expected) throw new Error(`${label}: unexpected inflated byte length ${inflated.length}, expected ${expected}`);

  const rgba = Buffer.alloc(width * height * bytesPerPixel);
  let inputOffset = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[inputOffset++];
    const rowStart = y * stride;
    const prevStart = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const raw = inflated[inputOffset++];
      const left = x >= bytesPerPixel ? rgba[rowStart + x - bytesPerPixel] : 0;
      const up = y > 0 ? rgba[prevStart + x] : 0;
      const upLeft = y > 0 && x >= bytesPerPixel ? rgba[prevStart + x - bytesPerPixel] : 0;
      let value;
      if (filter === 0) value = raw;
      else if (filter === 1) value = raw + left;
      else if (filter === 2) value = raw + up;
      else if (filter === 3) value = raw + Math.floor((left + up) / 2);
      else if (filter === 4) value = raw + paethPredictor(left, up, upLeft);
      else throw new Error(`${label}: unsupported PNG filter ${filter}`);
      rgba[rowStart + x] = value & 0xff;
    }
  }

  return { width, height, rgba };
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, payload = Buffer.alloc(0)) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, payload])), 0);
  return Buffer.concat([length, typeBuffer, payload, crc]);
}

function encodePngRgba8(width, height, rgba) {
  const stride = width * 4;
  const scanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const target = y * (stride + 1);
    scanlines[target] = 0;
    rgba.copy(scanlines, target + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(scanlines, { level: 9 })),
    pngChunk("IEND"),
  ]);
}

function scaleIntegerCentered(source) {
  if (source.width !== source.height) throw new Error(`source must be square: ${source.width}x${source.height}`);
  const factor = Math.floor(TARGET_SIZE / source.width);
  if (factor < 1) throw new Error(`source is larger than ${TARGET_SIZE}px: ${source.width}`);
  const contentSize = source.width * factor;
  const offset = Math.floor((TARGET_SIZE - contentSize) / 2);
  const out = Buffer.alloc(TARGET_SIZE * TARGET_SIZE * 4);

  for (let sy = 0; sy < source.height; sy++) {
    for (let sx = 0; sx < source.width; sx++) {
      const srcIndex = (sy * source.width + sx) * 4;
      for (let dy = 0; dy < factor; dy++) {
        const ty = offset + sy * factor + dy;
        for (let dx = 0; dx < factor; dx++) {
          const tx = offset + sx * factor + dx;
          const dstIndex = (ty * TARGET_SIZE + tx) * 4;
          source.rgba.copy(out, dstIndex, srcIndex, srcIndex + 4);
        }
      }
    }
  }

  return {
    width: TARGET_SIZE,
    height: TARGET_SIZE,
    rgba: out,
    factor,
    content_rect: [offset, offset, contentSize, contentSize],
  };
}

const manifest = JSON.parse(readFileSync(SOURCE_MANIFEST, "utf8"));
if (!Array.isArray(manifest.monsters) || manifest.monsters.length !== 40) {
  throw new Error(`expected 40 monsters in ${SOURCE_MANIFEST}`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
const entries = [];

for (const monster of manifest.monsters) {
  if (monster.status !== "approved") throw new Error(`${monster.id}: expected approved status`);
  if (!monster.approved_path || !existsSync(monster.approved_path)) throw new Error(`${monster.id}: approved_path missing`);
  if (!Number.isInteger(monster.approved_revision) || monster.approved_revision < 1) throw new Error(`${monster.id}: approved_revision missing`);

  const sourceBytes = readFileSync(monster.approved_path);
  const source = decodePngRgba8(sourceBytes, monster.id);
  const scaled = scaleIntegerCentered(source);
  const outputBytes = encodePngRgba8(scaled.width, scaled.height, scaled.rgba);
  const outputPath = `${OUTPUT_DIR}/${monster.id}.png`;
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, outputBytes);

  entries.push({
    id: monster.id,
    name: monster.name,
    source_path: monster.approved_path,
    source_revision: monster.approved_revision,
    source_revision_path: monster.approved_revision_path,
    source_size: [source.width, source.height],
    source_sha256: sha256(sourceBytes),
    path: outputPath,
    size: [TARGET_SIZE, TARGET_SIZE],
    scale_mode: "nearest-integer-centered",
    scale_factor: scaled.factor,
    content_rect: scaled.content_rect,
    sha256: sha256(outputBytes),
  });
}

const largeManifest = {
  version: 1,
  role: "large-render-derivative",
  target_size: [TARGET_SIZE, TARGET_SIZE],
  source: SOURCE_MANIFEST,
  source_policy: "current approved assets only",
  scaling: "integer nearest-neighbor centered on transparent 640x640 canvas",
  count: entries.length,
  monsters: entries,
};

mkdirSync(dirname(OUTPUT_MANIFEST), { recursive: true });
writeFileSync(OUTPUT_MANIFEST, `${JSON.stringify(largeManifest, null, 2)}\n`, "utf8");
console.log(`built ${entries.length} monster assets at ${TARGET_SIZE}x${TARGET_SIZE}`);
