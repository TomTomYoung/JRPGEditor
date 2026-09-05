import { serializeTileset } from "./tileset-validation.mjs";

const encoder = new TextEncoder();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function write16(view, offset, value) { view.setUint16(offset, value, true); }
function write32(view, offset, value) { view.setUint32(offset, value, true); }

function bytesOf(value) {
  if (typeof value === "string") return encoder.encode(value);
  if (value instanceof Uint8Array) return value;
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  throw new TypeError("ZIP entry data must be text or bytes");
}

/** Build a deterministic, uncompressed ZIP archive without browser or Node dependencies. */
export function buildStoredZip(entries) {
  if (!Array.isArray(entries) || !entries.length) throw new TypeError("entries must be a non-empty array");
  const names = new Set(), records = [], localParts = [];
  let localOffset = 0;
  for (const entry of entries) {
    if (typeof entry?.name !== "string" || !entry.name || entry.name.startsWith("/") || entry.name.includes("..")) throw new TypeError("ZIP entry name must be a safe relative path");
    if (names.has(entry.name)) throw new Error(`Duplicate ZIP entry ${entry.name}`);
    names.add(entry.name);
    const name = encoder.encode(entry.name), data = bytesOf(entry.data), checksum = crc32(data);
    const header = new Uint8Array(30 + name.length), view = new DataView(header.buffer);
    write32(view, 0, 0x04034b50); write16(view, 4, 20); write16(view, 6, 0x0800);
    write16(view, 8, 0); write32(view, 14, checksum); write32(view, 18, data.length); write32(view, 22, data.length);
    write16(view, 26, name.length); header.set(name, 30);
    localParts.push(header, data); records.push({ name, data, checksum, offset: localOffset });
    localOffset += header.length + data.length;
  }
  const centralParts = []; let centralSize = 0;
  for (const record of records) {
    const header = new Uint8Array(46 + record.name.length), view = new DataView(header.buffer);
    write32(view, 0, 0x02014b50); write16(view, 4, 20); write16(view, 6, 20); write16(view, 8, 0x0800);
    write16(view, 10, 0); write32(view, 16, record.checksum); write32(view, 20, record.data.length); write32(view, 24, record.data.length);
    write16(view, 28, record.name.length); write32(view, 42, record.offset); header.set(record.name, 46);
    centralParts.push(header); centralSize += header.length;
  }
  const end = new Uint8Array(22), endView = new DataView(end.buffer);
  write32(endView, 0, 0x06054b50); write16(endView, 8, records.length); write16(endView, 10, records.length);
  write32(endView, 12, centralSize); write32(endView, 16, localOffset);
  const output = new Uint8Array(localOffset + centralSize + end.length); let offset = 0;
  for (const part of [...localParts, ...centralParts, end]) { output.set(part, offset); offset += part.length; }
  return output;
}

export function buildTilesetBundle(tileset, atlasPng, chips = []) {
  const entries = [
    { name: "manifest.json", data: serializeTileset(tileset) },
    { name: tileset.atlas.image.split("/").pop() || "atlas.png", data: atlasPng },
    ...chips.map(chip => ({ name: `chips/${chip.id}.png`, data: chip.png })),
  ];
  return buildStoredZip(entries);
}
