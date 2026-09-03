import { analyzeUnifiedImport } from "./unified-import-preview.mjs";

const TARGETS = new Set(["gameplay", "visual"]);

function validSize(size) {
  return !!size && Number.isInteger(size.width) && size.width > 0 && Number.isInteger(size.height) && size.height > 0;
}

export function createUnifiedImportPlan(value, { target, currentSize } = {}) {
  const analysis = analyzeUnifiedImport(value);
  const plan = {
    target,
    sourceKind: analysis.kind,
    applicable: false,
    inputSize: analysis.size,
    currentSize: validSize(currentSize) ? { width: currentSize.width, height: currentSize.height } : null,
    operations: [],
    preserved: [],
    warnings: [...analysis.warnings],
    rejectedReasons: [...analysis.errors],
    map: analysis.map,
  };
  if (!TARGETS.has(target)) plan.rejectedReasons.push("Import target must be gameplay or visual");
  if (!validSize(currentSize)) plan.rejectedReasons.push("Current editor size must contain positive integer width and height");
  if (!analysis.canImport) return plan;
  if (analysis.kind === "legacy-gameplay" && target === "visual") plan.rejectedReasons.push("Legacy gameplay JSON contains no visual data");
  if (analysis.kind === "legacy-visual" && target === "gameplay") plan.rejectedReasons.push("Legacy visual JSON contains no gameplay data");
  if (validSize(currentSize) && analysis.size && (analysis.size.width !== currentSize.width || analysis.size.height !== currentSize.height)) {
    plan.rejectedReasons.push("Input size does not match the current editor size; automatic resize is disabled");
  }
  if (plan.rejectedReasons.length) return plan;

  if (target === "gameplay") {
    plan.operations.push(
      { action: "replace", paths: ["metadata", "gameplay", "cells"] },
      { action: "select", path: "cells", key: ["x", "y"] },
    );
    plan.preserved.push("visual", "currentLayer", "selectedTool", "visualUndoHistory");
  } else {
    plan.operations.push(
      { action: "replace", paths: ["visual.cell_resolution", "visual.background", "visual.cells"] },
      { action: "decode", path: "visual.cells[].baked", encoding: "png-data-url" },
    );
    plan.preserved.push("metadata", "gameplay", "cells", "toolLayers", "selectedTool", "gameplayUndoHistory");
  }
  plan.preserved.push("currentCell");
  plan.applicable = true;
  return plan;
}
