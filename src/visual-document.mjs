/** Visual-only persistence. Composited canvases, TOOL layers and UI state are not documents. */
export const VISUAL_MAP_FORMAT = "dq1editor-visual-map";
export const VISUAL_CELL_FORMAT = "dq1editor-visual-cell";
const BLENDS = new Set(["source-over", "lighter", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"]);
const FILTERS = new Set(["grayscale", "binarize", "erosion", "dilation", "gaussian"]);
const fail = message => { throw new Error(message); };
const object = (v, label) => v && typeof v === "object" && !Array.isArray(v) ? v : fail(`${label}: object required`);
const string = (v, label) => typeof v === "string" ? v : fail(`${label}: string required`);
const integer = (v, min, max, label) => Number.isInteger(v) && v >= min && v <= max ? v : fail(`${label}: expected integer ${min}..${max}`);
const bool = (v, label) => typeof v === "boolean" ? v : fail(`${label}: boolean required`);
const png = (v, label) => typeof v === "string" && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : fail(`${label}: PNG data URL required`);

function layerRecord(input, label, ids) {
  const v = object(input, label);
  const id = string(v.id, `${label}.id`);
  if (!id || ids.has(id)) fail(`${label}: empty or duplicate layer ID ${id}`);
  ids.add(id);
  if (!["raster", "grid", "text"].includes(v.type)) fail(`${label}: unsupported layer type`);
  if (!Number.isFinite(v.opacity) || v.opacity < 0 || v.opacity > 1) fail(`${label}: invalid opacity`);
  if (!BLENDS.has(v.blendMode)) fail(`${label}: unsupported blend mode`);
  const affine = object(v.affine, `${label}.affine`), matrix = {};
  for (const key of ["a", "b", "c", "d", "e", "f"]) {
    if (!Number.isFinite(affine[key])) fail(`${label}.affine.${key}: finite number required`);
    matrix[key] = affine[key];
  }
  if (!Array.isArray(v.filters?.stack)) fail(`${label}: filter stack required`);
  const filterIds = new Set();
  const stack = v.filters.stack.map((f, i) => {
    object(f, `${label}.filters[${i}]`);
    if (!FILTERS.has(f.type)) fail(`${label}: unsupported filter`);
    const filter = { id: string(f.id, "filter.id"), type: f.type };
    if (!filter.id || filterIds.has(filter.id)) fail(`${label}: empty or duplicate filter ID`);
    filterIds.add(filter.id);
    if (f.type === "binarize") filter.threshold = integer(f.threshold, 0, 255, "threshold");
    if (f.type === "gaussian") filter.radius = integer(f.radius, 1, 4, "radius");
    return filter;
  });
  const layer = { id, type: v.type, name: string(v.name, `${label}.name`), visible: bool(v.visible, `${label}.visible`), opacity: v.opacity, blendMode: v.blendMode, affine: matrix, filters: { stack } };
  if (v.type === "text") {
    const t = object(v.text, `${label}.text`);
    layer.text = { str: string(t.str, "text.str"), font: string(t.font, "text.font"), color: string(t.color, "text.color") };
    if (!layer.text.font || !layer.text.color) fail(`${label}: font and color required`);
  }
  layer.data = png(v.data, `${label}.data`);
  return layer;
}

function cellRecord(input, label, ids) {
  const v = object(input, label);
  if (!Array.isArray(v.layers)) fail(`${label}: layers required`);
  const layers = v.layers.map((l, i) => layerRecord(l, `${label}.layers[${i}]`, ids));
  const cellCurrentId = v.cellCurrentId;
  if (cellCurrentId !== null && !layers.some(l => l.id === cellCurrentId)) fail(`${label}: current layer is missing`);
  return { layers, cellCurrentId };
}

function legacyCell(data, index) {
  if (data == null || data === "") return { layers: [], cellCurrentId: null };
  const id = `legacy-${index}`;
  return { cellCurrentId: id, layers: [{ id, type: "raster", name: "読込画像", visible: true, opacity: 1, blendMode: "source-over", affine: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, filters: { stack: [] }, data: png(data, `cells[${index}]`) }] };
}

/** Validate and detach first, including all references, before decoding any image. */
export function parseVisualDocument(input, kind) {
  if (!["map", "cell"].includes(kind)) fail("Unknown visual document kind");
  const v = object(typeof input === "string" ? JSON.parse(input) : input, "document");
  const legacy = v.version === 1 && v.format == null;
  const format = kind === "map" ? VISUAL_MAP_FORMAT : VISUAL_CELL_FORMAT;
  if (!legacy && (v.version !== 2 || v.format !== format)) fail(`Expected ${format} version 2 or legacy version 1`);
  const n = integer(v.n, 1, 512, "n");
  const doc = { format, version: 2, n };
  const ids = new Set();
  if (kind === "map") {
    doc.cols = integer(v.cols, 1, 256, "cols");
    doc.rows = integer(v.rows, 1, 256, "rows");
    if (n * doc.cols > 8192 || n * doc.rows > 8192) fail("Map canvas exceeds 8192px per side");
    doc.backgroundColor = string(legacy ? v.backgroundColor ?? "#ffffff" : v.backgroundColor, "backgroundColor");
    if (!/^#[0-9a-f]{6}$/i.test(doc.backgroundColor)) fail("Invalid background color");
    doc.showGrid = bool(legacy ? v.showGrid ?? true : v.showGrid, "showGrid");
    doc.showCellGrid = bool(legacy ? v.showCellGrid ?? false : v.showCellGrid, "showCellGrid");
    let cells = v.cells;
    if (legacy && Array.isArray(cells) && cells.length === doc.rows && cells.every(row => Array.isArray(row) && row.length === doc.cols)) cells = cells.flat();
    if (!Array.isArray(cells) || cells.length !== doc.cols * doc.rows) fail("Cell count does not match map size");
    doc.cells = cells.map((c, i) => cellRecord(legacy ? legacyCell(c, i) : c, `cells[${i}]`, ids));
  } else {
    // Source coordinates are informational; loading always targets the explicitly selected cell.
    doc.cx = integer(v.cx ?? 0, 0, 255, "cx");
    doc.cy = integer(v.cy ?? 0, 0, 255, "cy");
    doc.cell = cellRecord(legacy ? legacyCell(v.data ?? v.canvas ?? v.image ?? fail("Cell image is missing"), 0) : v.cell, "cell", ids);
  }
  return { document: doc, legacy };
}

function captureCell(cell, serializeCanvas) {
  return { cellCurrentId: cell.cellCurrentId, layers: cell.layers.map(layer => ({
    id: layer.id, type: layer.type, name: layer.name, visible: layer.visible,
    opacity: layer.opacity, blendMode: layer.blendMode, affine: layer.affine,
    filters: layer.filters,
    data: serializeCanvas(layer.canvas),
    ...(layer.type === "text" ? { text: layer.text } : {}),
  })) };
}

export function captureVisualMap(state, { serializeCanvas } = {}) {
  if (typeof serializeCanvas !== "function") fail("serializeCanvas callback required");
  return parseVisualDocument({ format: VISUAL_MAP_FORMAT, version: 2, n: state.n, cols: state.cols, rows: state.rows, backgroundColor: state.backgroundColor, showGrid: state.showGrid, showCellGrid: state.showCellGrid, cells: state.mapCells.map(c => captureCell(c, serializeCanvas)) }, "map").document;
}

export function captureVisualCell(state, index, { serializeCanvas } = {}) {
  if (typeof serializeCanvas !== "function") fail("serializeCanvas callback required");
  integer(index, 0, state.mapCells.length - 1, "cell index");
  return parseVisualDocument({ format: VISUAL_CELL_FORMAT, version: 2, n: state.n, cx: index % state.cols, cy: Math.floor(index / state.cols), cell: captureCell(state.mapCells[index], serializeCanvas) }, "cell").document;
}

export async function decodeVisualDocument(input, kind, { decodePng, targetResolution } = {}) {
  if (typeof decodePng !== "function") fail("decodePng callback required");
  const { document: doc, legacy } = parseVisualDocument(input, kind);
  if (kind === "cell" && !legacy && targetResolution !== undefined && doc.n !== targetResolution) fail("Cell resolution does not match the current map");
  const cells = kind === "map" ? doc.cells : [doc.cell];
  // Sequential decoding bounds temporary work; no editor state is touched here.
  for (const cell of cells) for (const layer of cell.layers) {
    layer.image = await decodePng(layer.data);
    if (!legacy && (layer.image.width !== doc.n || layer.image.height !== doc.n)) fail("Layer PNG dimensions do not match n");
  }
  return { document: doc, legacy };
}

/** Keep IDs where possible; remap copy/paste collisions and its current-layer reference together. */
export function remapVisualLayerIds(cells, reservedIds = []) {
  const used = new Set(reservedIds);
  const incoming = new Set(cells.flatMap(c => c.layers.map(l => l.id)));
  return cells.map(cell => {
    const mapping = new Map();
    const layers = cell.layers.map(layer => {
      let id = layer.id, suffix = 1;
      if (used.has(id)) {
        do { id = `${layer.id}-copy-${suffix++}`; } while (used.has(id) || incoming.has(id));
      }
      used.add(id); mapping.set(layer.id, id);
      return { ...layer, id };
    });
    return { layers, cellCurrentId: cell.cellCurrentId === null ? null : mapping.get(cell.cellCurrentId) };
  });
}
