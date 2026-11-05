import assert from "node:assert/strict";
import test from "node:test";
import {
  consumeUnifiedPreviewHandoff,
  downloadUnifiedJson,
  openUnifiedPreview,
  UNIFIED_PREVIEW_HANDOFF_KEY,
} from "../src/unified-export-browser.mjs";

test("downloads JSON through an injected browser boundary", () => {
  const events = [];
  const anchor = { click: () => events.push("click"), remove: () => events.push("remove") };
  const documentImpl = { createElement: () => anchor, body: { appendChild: () => events.push("append") } };
  const URLImpl = { createObjectURL: () => "blob:test", revokeObjectURL: url => events.push(`revoke:${url}`) };
  class BlobImpl { constructor(parts, options) { assert.deepEqual(parts, ["{}"]); assert.equal(options.type, "application/json"); } }
  downloadUnifiedJson("{}", "map.json", { documentImpl, URLImpl, BlobImpl });
  assert.equal(anchor.download, "map.json");
  assert.deepEqual(events, ["append", "click", "remove", "revoke:blob:test"]);
});

test("hands JSON to preview storage and consumes it once", () => {
  const values = new Map();
  const storage = { setItem: (key, value) => values.set(key, value), getItem: key => values.get(key) ?? null, removeItem: key => values.delete(key) };
  let opened = "";
  openUnifiedPreview("{\"version\":2}", { storage, openWindow: url => { opened = url; return {}; } });
  assert.equal(opened, "./unified-preview.html");
  assert.equal(values.get(UNIFIED_PREVIEW_HANDOFF_KEY), "{\"version\":2}");
  assert.equal(consumeUnifiedPreviewHandoff(storage), "{\"version\":2}");
  assert.equal(consumeUnifiedPreviewHandoff(storage), null);
});

test("reports a blocked preview window", () => {
  const values = new Map();
  const storage = { setItem: (k,v) => values.set(k,v), getItem: k => values.get(k), removeItem: k => values.delete(k) };
  assert.throws(() => openUnifiedPreview("{}", { storage, openWindow: () => null }), /blocked/);
  assert.equal(values.size, 0);
});
