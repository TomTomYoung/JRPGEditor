import {
  assertUnifiedMap,
  migrateGameplayMap,
  migrateVisualMap,
} from "./unified-map.mjs";

const PNG_ENCODING = "png-data-url";

function pngContent(data, label) {
  if (typeof data !== "string" || !data.startsWith("data:image/png;base64,")) {
    throw new Error(`${label} did not serialize to a PNG data URL`);
  }
  return { encoding: PNG_ENCODING, data };
}

function affineArray(affine = {}) {
  return [affine.a, affine.b, affine.c, affine.d, affine.e, affine.f].map((value, index) =>
    Number.isFinite(value) ? value : index === 0 || index === 3 ? 1 : 0,
  );
}

function adaptLayer(layer, serializeCanvas, label) {
  if (!layer || !["raster", "grid", "text"].includes(layer.type)) {
    throw new Error(`${label} has an unsupported layer type`);
  }
  const adapted = {
    id: typeof layer.id === "string" ? layer.id : "",
    type: layer.type,
    name: typeof layer.name === "string" ? layer.name : "",
    visible: layer.visible !== false,
    opacity: Number.isFinite(layer.opacity) ? Math.max(0, Math.min(1, layer.opacity)) : 1,
    blend_mode: typeof layer.blendMode === "string" ? layer.blendMode : "source-over",
    affine: affineArray(layer.affine),
    filters: Array.isArray(layer.filters?.stack) ? structuredClone(layer.filters.stack) : [],
  };
  if (layer.type === "text") {
    adapted.text = {
      string: typeof layer.text?.str === "string" ? layer.text.str : "",
      font: typeof layer.text?.font === "string" ? layer.text.font : "",
      color: typeof layer.text?.color === "string" ? layer.text.color : "#000000",
    };
  }
  if (layer.type !== "text" || layer.canvas) {
    adapted.content = pngContent(serializeCanvas(layer.canvas), `${label}.canvas`);
  }
  return adapted;
}

export function adaptGameplayEditorState(state, options) {
  const map = state?.map || state;
  return migrateGameplayMap(map, options);
}

export function adaptVisualEditorState(state, { serializeCanvas } = {}) {
  if (!state || !Number.isInteger(state.n) || !Number.isInteger(state.cols) || !Number.isInteger(state.rows) || !Array.isArray(state.mapCells)) {
    throw new Error("Invalid visual editor state");
  }
  if (typeof serializeCanvas !== "function") throw new Error("serializeCanvas callback is required");
  if (state.mapCells.length !== state.cols * state.rows) throw new Error("Visual editor state cell count does not match its size");

  const baked = state.mapCells.map((cell, index) => pngContent(serializeCanvas(cell.canvas), `mapCells[${index}].canvas`).data);
  const adapted = migrateVisualMap({
    version: 1,
    n: state.n,
    cols: state.cols,
    rows: state.rows,
    backgroundColor: state.backgroundColor || "#ffffff",
    cells: baked,
  });
  adapted.visual.cells.forEach((cell, index) => {
    const layers = state.mapCells[index]?.layers;
    if (!Array.isArray(layers)) throw new Error(`mapCells[${index}].layers must be an array`);
    cell.current_layer_id = state.mapCells[index].cellCurrentId ?? null;
    cell.layers = layers.map((layer, layerIndex) => adaptLayer(layer, serializeCanvas, `mapCells[${index}].layers[${layerIndex}]`));
  });
  return assertUnifiedMap(adapted);
}

export function combineEditorStates(gameplayState, visualState, options = {}) {
  const gameplay = adaptGameplayEditorState(gameplayState, options);
  const visual = adaptVisualEditorState(visualState, options);
  if (gameplay.size.width !== visual.size.width || gameplay.size.height !== visual.size.height) {
    throw new Error("Gameplay and visual editor state sizes do not match");
  }
  gameplay.visual = visual.visual;
  return assertUnifiedMap(gameplay);
}
