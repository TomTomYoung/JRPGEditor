import assert from "node:assert/strict";
import test from "node:test";
import { buildStoredZip, buildTilesetBundle } from "../src/tileset-io.mjs";
import { createTileset } from "../src/tileset-model.mjs";

test("builds deterministic stored ZIP files with central directory", () => {
  const entries = [{ name: "a.txt", data: "hello" }, { name: "nested/b.bin", data: new Uint8Array([1, 2, 3]) }];
  const zip = buildStoredZip(entries);
  assert.deepEqual(zip, buildStoredZip(entries));
  assert.deepEqual([...zip.subarray(0, 4)], [0x50, 0x4b, 0x03, 0x04]);
  assert.ok(new TextDecoder().decode(zip).includes("nested/b.bin"));
  assert.throws(() => buildStoredZip([{ name: "../bad", data: "" }]), /safe relative path/);
});

test("tileset bundle includes validated manifest, atlas, and chip sources", () => {
  const manifest = createTileset({ tilesetId: "town", tileWidth: 1, atlasWidth: 1, atlasHeight: 1 });
  manifest.tiles = [{ id: 7, rect: { x: 0, y: 0, w: 1, h: 1 } }];
  const text = new TextDecoder().decode(buildTilesetBundle(manifest, new Uint8Array([137, 80]), [{ id: 7, png: new Uint8Array([1]) }]));
  assert.match(text, /manifest\.json/); assert.match(text, /atlas\.png/); assert.match(text, /chips\/7\.png/);
});
