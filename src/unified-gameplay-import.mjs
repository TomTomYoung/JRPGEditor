function clone(value) { return structuredClone(value); }

function assertApplicableGameplayPlan(plan) {
  if (!plan || plan.target !== "gameplay") throw new Error("A gameplay import plan is required");
  if (!plan.applicable || plan.rejectedReasons?.length) throw new Error(`Gameplay import plan is not applicable${plan.rejectedReasons?.length ? `:\n- ${plan.rejectedReasons.join("\n- ")}` : ""}`);
  if (!plan.map || !plan.operations?.some(operation => operation.action === "replace" && operation.paths?.includes("gameplay"))) {
    throw new Error("Gameplay import plan does not authorize gameplay replacement");
  }
}

export function createGameplayMapFromImportPlan(plan) {
  assertApplicableGameplayPlan(plan);
  const source = plan.map;
  return {
    map_id: source.metadata.map_id,
    name: source.metadata.name,
    type: source.metadata.type,
    width: source.size.width,
    height: source.size.height,
    tileset: source.gameplay.tileset,
    bgm_id: source.metadata.bgm_id ?? "",
    encounter_enabled: source.gameplay.encounter_enabled,
    default_encounter_rate: source.gameplay.default_encounter_rate,
    encounter_tables: clone(source.gameplay.encounter_tables),
    start_position: clone(source.gameplay.start_position),
    cells: clone(source.cells),
  };
}

/** Return a detached editor state and never mutate currentState on rejection or validation failure. */
export function applyGameplayImportPlan(currentState, plan, { validateMap } = {}) {
  if (!currentState || typeof currentState !== "object") throw new TypeError("currentState must be an object");
  const map = createGameplayMapFromImportPlan(plan);
  if (typeof validateMap !== "function") throw new TypeError("validateMap callback is required");
  const validation = validateMap(clone(map));
  const valid = validation === true || validation?.valid === true;
  if (!valid) {
    const errors = Array.isArray(validation?.errors) ? validation.errors : [];
    throw new Error(`Imported gameplay does not satisfy the editor schema${errors.length ? `:\n- ${errors.join("\n- ")}` : ""}`);
  }
  return { ...currentState, map };
}
