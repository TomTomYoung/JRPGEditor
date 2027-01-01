function cloneAnimationData(value) { return structuredClone(value); }

export function validateAnimationDefinitions(animations, tileIds) {
  const errors = [];
  if (!Array.isArray(animations)) return ["animations must be an array"];
  const knownTiles = tileIds instanceof Set ? tileIds : new Set(tileIds ?? []), ids = new Set();
  animations.forEach((animation, index) => {
    const path = `animations[${index}]`;
    if (!animation || typeof animation !== "object" || Array.isArray(animation)) { errors.push(`${path} must be an object`); return; }
    if (typeof animation.id !== "string" || !animation.id) errors.push(`${path}.id must be a non-empty string`);
    else if (ids.has(animation.id)) errors.push(`animations has duplicate ID ${animation.id}`);
    else ids.add(animation.id);
    if (!Array.isArray(animation.frames) || !animation.frames.length || animation.frames.some(id => !Number.isInteger(id) || id < 0)) errors.push(`${path}.frames must contain non-negative tile IDs`);
    else for (const id of animation.frames) if (!knownTiles.has(id)) errors.push(`${path}.frames references missing tile ID ${id}`);
    if (!Array.isArray(animation.durations_ms) || animation.durations_ms.length !== animation.frames?.length || animation.durations_ms.some(duration => !Number.isInteger(duration) || duration <= 0)) errors.push(`${path}.durations_ms must contain one positive integer per frame`);
    if (typeof animation.loop !== "boolean") errors.push(`${path}.loop must be a boolean`);
  });
  return errors;
}

export function upsertAnimation(animations, animation, tileIds) {
  const output = cloneAnimationData(animations ?? []), index = output.findIndex(item => item.id === animation?.id);
  if (index < 0) output.push(cloneAnimationData(animation)); else output[index] = cloneAnimationData(animation);
  const errors = validateAnimationDefinitions(output, tileIds);
  if (errors.length) throw new Error(`Invalid animations:\n- ${errors.join("\n- ")}`);
  return output;
}

export function removeAnimation(animations, animationId) {
  if (!Array.isArray(animations)) throw new TypeError("animations must be an array");
  if (!animations.some(animation => animation.id === animationId)) throw new Error(`Unknown animation ID ${animationId}`);
  return cloneAnimationData(animations.filter(animation => animation.id !== animationId));
}

export function resolveAnimationFrame(animation, elapsedMs) {
  const errors = validateAnimationDefinitions([animation], new Set(animation?.frames ?? []));
  if (errors.length) throw new Error(`Invalid animation:\n- ${errors.join("\n- ")}`);
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) throw new TypeError("elapsedMs must be non-negative");
  const total = animation.durations_ms.reduce((sum, duration) => sum + duration, 0);
  let remaining = animation.loop ? elapsedMs % total : Math.min(elapsedMs, total - 1);
  for (let index = 0; index < animation.frames.length; index++) {
    if (remaining < animation.durations_ms[index]) return animation.frames[index];
    remaining -= animation.durations_ms[index];
  }
  return animation.frames.at(-1);
}
