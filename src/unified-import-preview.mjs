import {
  migrateGameplayMap,
  migrateVisualMap,
  validateUnifiedMap,
} from "./unified-map.mjs";

function result(kind, input) {
  return {
    kind,
    format: input?.format || "legacy/unknown",
    version: Number.isInteger(input?.version) ? input.version : null,
    size: null,
    canImport: false,
    changes: [],
    warnings: [],
    errors: [],
    map: null,
  };
}

export function analyzeUnifiedImport(value) {
  let input = value;
  if (typeof value === "string") {
    try { input = JSON.parse(value); }
    catch (error) {
      const analysis = result("invalid-json", null);
      analysis.errors.push(`JSON parse failed: ${error.message}`);
      return analysis;
    }
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    const analysis = result("unknown", input);
    analysis.errors.push("Input must be a JSON object");
    return analysis;
  }

  if (input.format === "dq1editor-map") {
    const analysis = result("unified-v2", input);
    analysis.size = input.size && { width: input.size.width, height: input.size.height };
    analysis.errors.push(...validateUnifiedMap(input));
    analysis.canImport = analysis.errors.length === 0;
    if (analysis.canImport) analysis.map = structuredClone(input);
    else if (input.version !== 2) analysis.warnings.push("A newer or unsupported unified version cannot be migrated automatically");
    return analysis;
  }

  const looksLikeGameplay = Number.isInteger(input.width) && Number.isInteger(input.height) && Array.isArray(input.cells);
  const looksLikeVisual = input.version === 1 && Number.isInteger(input.cols) && Number.isInteger(input.rows) && Number.isInteger(input.n) && Array.isArray(input.cells);
  const analysis = result(looksLikeGameplay ? "legacy-gameplay" : looksLikeVisual ? "legacy-visual" : "unknown", input);
  try {
    if (looksLikeGameplay) {
      analysis.map = migrateGameplayMap(input);
      analysis.size = { width: input.width, height: input.height };
      analysis.changes.push("Move map metadata and gameplay settings into the version 2 structure");
      analysis.changes.push(`Create ${input.width * input.height} empty visual cells at 16px resolution`);
      analysis.warnings.push("No visual data exists; visual cells will be empty");
    } else if (looksLikeVisual) {
      analysis.map = migrateVisualMap(input);
      analysis.size = { width: input.cols, height: input.rows };
      analysis.changes.push("Move baked PNG cells into version 2 visual cells");
      analysis.changes.push(`Create ${input.cols * input.rows} default gameplay cells`);
      analysis.warnings.push("Gameplay fields are unavailable and will use safe defaults");
      analysis.warnings.push("Legacy visual JSON has no layer stack; only baked PNG data can be retained");
    } else {
      analysis.errors.push("Unknown map format; expected dq1editor-map v2, legacy gameplay, or legacy visual JSON");
      return analysis;
    }
    analysis.format = analysis.map.format;
    analysis.version = analysis.map.version;
    analysis.canImport = true;
  } catch (error) {
    analysis.errors.push(error.message);
  }
  return analysis;
}
