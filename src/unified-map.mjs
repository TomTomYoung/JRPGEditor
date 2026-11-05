export const UNIFIED_MAP_FORMAT = "dq1editor-map";
export const UNIFIED_MAP_VERSION = 2;

const MAP_TYPES = new Set(["overworld", "town", "castle", "dungeon", "interior"]);
const IMAGE_ENCODING = "png-data-url";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function coordinateKey(cell) {
  return `${cell.x},${cell.y}`;
}

function expectedCoordinateKeys(width, height) {
  const keys = new Set();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) keys.add(`${x},${y}`);
  }
  return keys;
}

function validateCoordinateCells(cells, width, height, path, errors) {
  if (!Array.isArray(cells)) {
    errors.push(`${path} must be an array`);
    return;
  }
  const expected = expectedCoordinateKeys(width, height);
  const seen = new Set();
  cells.forEach((cell, index) => {
    if (!cell || !Number.isInteger(cell.x) || !Number.isInteger(cell.y)) {
      errors.push(`${path}[${index}] must have integer x and y`);
      return;
    }
    const key = coordinateKey(cell);
    if (!expected.has(key)) errors.push(`${path}[${index}] has an out-of-range coordinate ${key}`);
    if (seen.has(key)) errors.push(`${path} has duplicate coordinate ${key}`);
    seen.add(key);
  });
  for (const key of expected) {
    if (!seen.has(key)) errors.push(`${path} is missing coordinate ${key}`);
  }
}

function validateImageContent(content, path, errors) {
  if (content == null) return;
  if (!content || content.encoding !== IMAGE_ENCODING || typeof content.data !== "string" || !content.data.startsWith("data:image/png;base64,")) {
    errors.push(`${path} must use ${IMAGE_ENCODING}`);
  }
}

export function validateUnifiedMap(value) {
  const errors = [];
  if (!value || typeof value !== "object" || Array.isArray(value)) return ["map must be an object"];
  if (value.format !== UNIFIED_MAP_FORMAT) errors.push(`format must be ${UNIFIED_MAP_FORMAT}`);
  if (value.version !== UNIFIED_MAP_VERSION) errors.push(`version must be ${UNIFIED_MAP_VERSION}`);
  if (!value.metadata || typeof value.metadata.map_id !== "string" || typeof value.metadata.name !== "string" || !MAP_TYPES.has(value.metadata.type)) errors.push("metadata is invalid");
  const width = value.size?.width;
  const height = value.size?.height;
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) {
    errors.push("size.width and size.height must be positive integers");
    return errors;
  }
  if (!value.gameplay || typeof value.gameplay !== "object") errors.push("gameplay must be an object");
  if (!value.visual || !isPositiveInteger(value.visual.cell_resolution) || typeof value.visual.background !== "string") errors.push("visual settings are invalid");
  validateCoordinateCells(value.cells, width, height, "cells", errors);
  validateCoordinateCells(value.visual?.cells, width, height, "visual.cells", errors);
  if (Array.isArray(value.cells)) value.cells.forEach((cell, index) => {
    if (!Number.isInteger(cell.tile_id) || typeof cell.terrain !== "string" || typeof cell.passable !== "boolean") errors.push(`cells[${index}] gameplay fields are invalid`);
  });
  if (Array.isArray(value.visual?.cells)) value.visual.cells.forEach((cell, cellIndex) => {
    validateImageContent(cell.baked, `visual.cells[${cellIndex}].baked`, errors);
    if (!Array.isArray(cell.layers)) errors.push(`visual.cells[${cellIndex}].layers must be an array`);
    else cell.layers.forEach((layer, layerIndex) => {
      if (!layer || !["raster", "grid", "text"].includes(layer.type)) errors.push(`visual.cells[${cellIndex}].layers[${layerIndex}] has an unsupported type`);
      if (layer?.type === "raster" || layer?.type === "grid" || (layer?.type === "text" && layer.content?.encoding)) validateImageContent(layer.content, `visual.cells[${cellIndex}].layers[${layerIndex}].content`, errors);
    });
  });
  return errors;
}

export function assertUnifiedMap(value) {
  const errors = validateUnifiedMap(value);
  if (errors.length) throw new Error(`Invalid unified map:\n- ${errors.join("\n- ")}`);
  return value;
}

function defaultGameplayCell(x, y) {
  return { x, y, tile_id: 0, terrain: "grass", passable: true };
}

function emptyVisualCells(width, height) {
  const cells = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells.push({ x, y, baked: null, layers: [] });
  }
  return cells;
}

export function migrateGameplayMap(legacy, { cellResolution = 16 } = {}) {
  if (!legacy || !isPositiveInteger(legacy.width) || !isPositiveInteger(legacy.height) || !Array.isArray(legacy.cells)) throw new Error("Invalid legacy gameplay map");
  const input = clone(legacy);
  const seen = new Set();
  input.cells.forEach((cell, index) => {
    if (!cell || !Number.isInteger(cell.x) || !Number.isInteger(cell.y) || cell.x < 0 || cell.y < 0 || cell.x >= input.width || cell.y >= input.height) throw new Error(`Invalid legacy gameplay cell at index ${index}`);
    const key = coordinateKey(cell);
    if (seen.has(key)) throw new Error(`Duplicate legacy gameplay coordinate ${key}`);
    seen.add(key);
  });
  const cellsByCoordinate = new Map(input.cells.map(cell => [coordinateKey(cell), cell]));
  const cells = emptyVisualCells(input.width, input.height).map(({ x, y }) => ({ ...defaultGameplayCell(x, y), ...(cellsByCoordinate.get(`${x},${y}`) || {}), x, y }));
  return assertUnifiedMap({
    format: UNIFIED_MAP_FORMAT,
    version: UNIFIED_MAP_VERSION,
    metadata: { map_id: input.map_id || "new_map", name: input.name || "", type: MAP_TYPES.has(input.type) ? input.type : "overworld", bgm_id: input.bgm_id || "" },
    size: { width: input.width, height: input.height },
    gameplay: { tileset: input.tileset || "", encounter_enabled: input.encounter_enabled !== false, default_encounter_rate: Number.isInteger(input.default_encounter_rate) ? input.default_encounter_rate : 24, encounter_tables: input.encounter_tables || {}, start_position: input.start_position || { x: 0, y: 0, facing: "S" } },
    visual: { cell_resolution: cellResolution, background: "#ffffff", cells: emptyVisualCells(input.width, input.height) },
    cells,
  });
}

export function migrateVisualMap(legacy) {
  if (!legacy || legacy.version !== 1 || !isPositiveInteger(legacy.cols) || !isPositiveInteger(legacy.rows) || !isPositiveInteger(legacy.n) || !Array.isArray(legacy.cells)) throw new Error("Invalid legacy visual map");
  const input = clone(legacy);
  // The original visual editor accepted row-major flat and rectangular row arrays.
  if (input.cells.length === input.rows && input.cells.every(row => Array.isArray(row) && row.length === input.cols)) {
    input.cells = input.cells.flat();
  }
  if (input.cells.length !== input.cols * input.rows) throw new Error("Legacy visual map cell count does not match its size");
  const visualCells = emptyVisualCells(input.cols, input.rows);
  input.cells.forEach((data, index) => {
    if (data != null && data !== "" && (typeof data !== "string" || !data.startsWith("data:image/png;base64,"))) throw new Error(`Invalid legacy visual cell at index ${index}`);
    if (data) visualCells[index].baked = { encoding: IMAGE_ENCODING, data };
  });
  return assertUnifiedMap({
    format: UNIFIED_MAP_FORMAT,
    version: UNIFIED_MAP_VERSION,
    metadata: { map_id: "visual_map", name: "Visual map", type: "overworld", bgm_id: "" },
    size: { width: input.cols, height: input.rows },
    gameplay: { tileset: "", encounter_enabled: true, default_encounter_rate: 24, encounter_tables: {}, start_position: { x: 0, y: 0, facing: "S" } },
    visual: { cell_resolution: input.n, background: input.backgroundColor || "#ffffff", cells: visualCells },
    cells: emptyVisualCells(input.cols, input.rows).map(({ x, y }) => defaultGameplayCell(x, y)),
  });
}

export function mergeLegacyMaps(gameplay, visual, options) {
  const gameplayMap = migrateGameplayMap(gameplay, options);
  const visualMap = migrateVisualMap(visual);
  if (gameplayMap.size.width !== visualMap.size.width || gameplayMap.size.height !== visualMap.size.height) throw new Error("Gameplay and visual map sizes do not match");
  gameplayMap.visual = visualMap.visual;
  return assertUnifiedMap(gameplayMap);
}

export function serializeUnifiedMap(value, space = 2) {
  return JSON.stringify(assertUnifiedMap(clone(value)), null, space);
}

export function parseUnifiedMap(text) {
  if (typeof text !== "string") throw new Error("Unified map JSON must be a string");
  return assertUnifiedMap(JSON.parse(text));
}
