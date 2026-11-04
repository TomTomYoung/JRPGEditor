import test from "node:test";
import assert from "node:assert/strict";
import { captureVisualMap, captureVisualCell, parseVisualDocument, decodeVisualDocument, remapVisualLayerIds } from "../src/visual-document.mjs";

const PNG = "data:image/png;base64,UE5H";
const serializeCanvas = c => c.png;
const options = { serializeCanvas };
function state() {
  const layer = (id, type) => ({ id, type, name: `名前 ${id}`, visible: type !== "text", opacity: 0.37, blendMode: "multiply", affine: { a: -1, b: 0.2, c: 0.3, d: 2, e: 3, f: -4 }, filters: { stack: [{ id: "F5", type: "binarize", threshold: 122 }, { id: "F2", type: "gaussian", radius: 2 }] }, canvas: { png: PNG }, text: type === "text" ? { str: "", font: "12px monospace", color: "#ff0000" } : null, ctx: {}, filterCache: { dirty: true }, scope: "cell" });
  return { n: 16, cols: 2, rows: 1, backgroundColor: "#123456", showGrid: false, showCellGrid: true, mapCells: [{ layers: [layer("L1", "raster"), layer("L2", "grid"), layer("L3", "text")], cellCurrentId: "L2", canvas: { png: "composite must not be saved" } }, { layers: [], cellCurrentId: null }], toolLayers: [layer("L99", "raster")], globalCurrent: { scope: "tool", id: "L99" }, selection: { x: 1 }, history: [1] };
}

test("map round-trip keeps all layer metadata, order, raw pixels and current IDs", async () => {
  const current = state(), before = structuredClone(current);
  const saved = captureVisualMap(current, options);
  assert.deepEqual(parseVisualDocument(JSON.stringify(saved), "map").document, saved);
  const { document: decoded } = await decodeVisualDocument(saved, "map", { decodePng: async png => ({ width: 16, height: 16, png }) });
  const restored = { ...decoded, mapCells: decoded.cells.map(c => ({ ...c, layers: c.layers.map(l => ({ ...l, canvas: l.image })) })) };
  assert.deepEqual(captureVisualMap(restored, options), saved);
  assert.deepEqual(current, before);
  assert.equal(saved.cells[0].layers[2].text.str, "");
  for (const excluded of ["toolLayers", "globalCurrent", "selection", "history", "canvas", "filterCache", "ctx", "scope"]) assert.ok(!JSON.stringify(saved).includes(`"${excluded}"`));
});

test("cell document carries its source coordinates and an independent layer stack", () => {
  const current = state();
  const doc = captureVisualCell(current, 0, options);
  assert.equal(doc.format, "dq1editor-visual-cell");
  assert.equal(doc.cx, 0); assert.equal(doc.cy, 0);
  assert.deepEqual(doc.cell, captureVisualMap(current, options).cells[0]);
  doc.cell.layers[0].affine.e = 999;
  assert.equal(current.mapCells[0].layers[0].affine.e, 3);
  assert.throws(() => captureVisualCell(current, 2, options));
});

test("legacy flat and nested maps migrate each composite once into a raster layer", () => {
  for (const cells of [[PNG, null], [[PNG, null]]]) {
    const result = parseVisualDocument({ version: 1, n: 16, cols: 2, rows: 1, cells }, "map");
    assert.equal(result.legacy, true);
    assert.equal(result.document.cells[0].layers.length, 1);
    assert.equal(result.document.cells[0].layers[0].data, PNG);
    assert.deepEqual(result.document.cells[1], { layers: [], cellCurrentId: null });
  }
});

test("legacy cell aliases remain readable and may be scaled to the current cell", async () => {
  for (const field of ["data", "canvas", "image"]) {
    const result = await decodeVisualDocument({ version: 1, n: 8, [field]: PNG }, "cell", { targetResolution: 16, decodePng: async () => ({ width: 8, height: 8 }) });
    assert.equal(result.legacy, true);
    assert.equal(result.document.cell.layers[0].image.width, 8);
  }
});

test("rejects wrong formats, future versions, invalid dimensions and truncated cell arrays", () => {
  const original = captureVisualMap(state(), options);
  for (const update of [{ version: 3 }, { format: "dq1editor-map" }, { n: 0 }, { cols: 1.5 }, { rows: 999 }, { cells: [] }, { n: 512, cols: 256 }, { backgroundColor: "bad" }, { showGrid: "true" }]) assert.throws(() => parseVisualDocument({ ...original, ...update }, "map"));
  assert.throws(() => parseVisualDocument(original, "cell"));
  assert.throws(() => parseVisualDocument("{", "map"));
});

test("rejects invalid layers and current-layer references before decode", async () => {
  const mutations = [
    d => d.cells[0].layers[0].id = "L2",
    d => d.cells[0].cellCurrentId = "missing",
    d => d.cells[0].layers[0].type = "video",
    d => d.cells[0].layers[0].opacity = 2,
    d => d.cells[0].layers[0].affine.a = Infinity,
    d => d.cells[0].layers[0].blendMode = "bogus",
    d => d.cells[0].layers[0].data = "https://example.org/image.png",
    d => d.cells[0].layers[0].filters.stack[0].type = "unknown",
    d => d.cells[0].layers[0].filters.stack[0].threshold = -1,
    d => d.cells[0].layers[0].filters.stack[1].id = "F5",
    d => d.cells[0].layers[2].text.str = null,
  ];
  for (const mutate of mutations) {
    const doc = captureVisualMap(state(), options); mutate(doc);
    await assert.rejects(decodeVisualDocument(doc, "map", { decodePng: () => assert.fail("must not decode invalid input") }));
  }
});

test("late image failure leaves input and current editor state unchanged", async () => {
  const current = state(), before = structuredClone(current), doc = captureVisualMap(current, options), saved = structuredClone(doc);
  let count = 0;
  await assert.rejects(decodeVisualDocument(doc, "map", { decodePng: async () => { if (++count === 2) throw new Error("broken PNG"); return { width: 16, height: 16 }; } }), /broken PNG/);
  assert.equal(count, 2); assert.deepEqual(doc, saved); assert.deepEqual(current, before);
});

test("v2 rejects image size and destination resolution mismatches", async () => {
  await assert.rejects(decodeVisualDocument(captureVisualMap(state(), options), "map", { decodePng: async () => ({ width: 8, height: 16 }) }), /dimensions/);
  await assert.rejects(decodeVisualDocument(captureVisualCell(state(), 0, options), "cell", { targetResolution: 8, decodePng: () => assert.fail("must reject before decode") }), /resolution/);
});

test("cell copy remaps only collisions and carries the current ID to the copied layer", () => {
  const doc = captureVisualMap(state(), options), before = structuredClone(doc.cells);
  const cells = remapVisualLayerIds(doc.cells, ["L2", "L2-copy-1"]);
  assert.equal(cells[0].layers[0].id, "L1");
  assert.equal(cells[0].layers[1].id, "L2-copy-2");
  assert.equal(cells[0].cellCurrentId, "L2-copy-2");
  assert.deepEqual(doc.cells, before);
  assert.deepEqual(remapVisualLayerIds(doc.cells), doc.cells);
});

test("ID remapping does not take another incoming layer's ID", () => {
  const cells = [{ layers: [{ id: "x" }, { id: "x-copy-1" }], cellCurrentId: "x" }];
  const [copy] = remapVisualLayerIds(cells, ["x"]);
  assert.deepEqual(copy.layers.map(l => l.id), ["x-copy-2", "x-copy-1"]);
  assert.equal(copy.cellCurrentId, "x-copy-2");
});
