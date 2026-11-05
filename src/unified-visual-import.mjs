function clone(value) { return structuredClone(value); }

function assertVisualPlan(plan) {
  if (!plan || plan.target !== "visual") throw new Error("A visual import plan is required");
  if (!plan.applicable || plan.rejectedReasons?.length) throw new Error(`Visual import plan is not applicable${plan.rejectedReasons?.length ? `:\n- ${plan.rejectedReasons.join("\n- ")}` : ""}`);
  if (!plan.map || !plan.operations?.some(operation => operation.action === "replace" && operation.paths?.some(path => path.startsWith("visual.")))) throw new Error("Visual import plan does not authorize visual replacement");
}

async function decodeContent(content, decodePng) {
  if (content == null) return null;
  if (content.encoding !== "png-data-url") throw new Error(`Unsupported visual encoding ${content.encoding}`);
  return decodePng(content.data);
}

export async function buildVisualImportCandidate(plan, { decodePng } = {}) {
  assertVisualPlan(plan);
  if (typeof decodePng !== "function") throw new TypeError("decodePng callback is required");
  const visual = plan.map.visual;
  const cells = await Promise.all(visual.cells.map(async cell => ({
    x: cell.x,
    y: cell.y,
    currentLayerId: cell.current_layer_id,
    baked: await decodeContent(cell.baked, decodePng),
    layers: await Promise.all(cell.layers.map(async layer => ({
      id: layer.id,
      type: layer.type,
      name: layer.name ?? "",
      visible: layer.visible !== false,
      opacity: layer.opacity ?? 1,
      blendMode: layer.blend_mode ?? "source-over",
      affine: clone(layer.affine ?? [1, 0, 0, 1, 0, 0]),
      filters: clone(layer.filters ?? []),
      content: layer.type !== "text" || layer.content?.encoding ? await decodeContent(layer.content, decodePng) : null,
      text: layer.type === "text" ? (layer.text ? {
        text: layer.text.string ?? "", font: layer.text.font, color: layer.text.color,
      } : clone(layer.content ?? {})) : null,
    }))),
  })));
  return { cellResolution: visual.cell_resolution, background: visual.background, cells };
}

/** Decode fully before returning a replacement; current state is untouched on any async failure. */
export async function applyVisualImportPlan(currentState, plan, options) {
  if (!currentState || typeof currentState !== "object") throw new TypeError("currentState must be an object");
  const visual = await buildVisualImportCandidate(plan, options);
  return { ...currentState, visual };
}
