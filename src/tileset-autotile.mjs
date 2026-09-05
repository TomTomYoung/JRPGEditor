function clone(value) { return structuredClone(value); }

export function validateAutotileDefinitions(autotiles, tileIds) {
  if (!Array.isArray(autotiles)) return ["autotiles must be an array"];
  const errors = [], known = tileIds instanceof Set ? tileIds : new Set(tileIds ?? []), ids = new Set();
  autotiles.forEach((rule, index) => {
    const path = `autotiles[${index}]`;
    if (!rule || typeof rule !== "object" || Array.isArray(rule)) { errors.push(`${path} must be an object`); return; }
    if (typeof rule.id !== "string" || !rule.id) errors.push(`${path}.id must be a non-empty string`);
    else if (ids.has(rule.id)) errors.push(`autotiles has duplicate ID ${rule.id}`); else ids.add(rule.id);
    if (rule.mode !== "bitmask-4") errors.push(`${path}.mode must be bitmask-4`);
    if (!rule.members || typeof rule.members !== "object" || Array.isArray(rule.members) || !("0" in rule.members)) errors.push(`${path}.members must contain mask 0`);
    else for (const [mask, tileId] of Object.entries(rule.members)) {
      if (!/^(?:[0-9]|1[0-5])$/.test(mask)) errors.push(`${path}.members has invalid mask ${mask}`);
      if (!Number.isInteger(tileId) || !known.has(tileId)) errors.push(`${path}.members.${mask} references missing tile ID ${tileId}`);
    }
  });
  return errors;
}

export function upsertAutotile(autotiles, rule, tileIds) {
  const output = clone(autotiles ?? []), index = output.findIndex(item => item.id === rule?.id);
  if (index < 0) output.push(clone(rule)); else output[index] = clone(rule);
  const errors = validateAutotileDefinitions(output, tileIds);
  if (errors.length) throw new Error(`Invalid autotiles:\n- ${errors.join("\n- ")}`);
  return output;
}

export function removeAutotile(autotiles, ruleId) {
  if (!Array.isArray(autotiles)) throw new TypeError("autotiles must be an array");
  if (!autotiles.some(rule => rule.id === ruleId)) throw new Error(`Unknown autotile ID ${ruleId}`);
  return clone(autotiles.filter(rule => rule.id !== ruleId));
}

export function applyAutotileBrush(cells, width, height, rule, x, y) {
  if (!Array.isArray(cells) || !Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) throw new TypeError("valid cells, width, and height are required");
  const ruleErrors = validateAutotileDefinitions([rule], new Set(Object.values(rule?.members ?? {})));
  if (ruleErrors.length) throw new Error(`Invalid autotile:\n- ${ruleErrors.join("\n- ")}`);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height) throw new RangeError("brush coordinate is outside map bounds");
  const output = clone(cells), byCoordinate = new Map(output.map(cell => [`${cell.x},${cell.y}`, cell]));
  const memberIds = new Set(Object.values(rule.members)), target = byCoordinate.get(`${x},${y}`);
  if (!target) throw new Error(`Map cell ${x},${y} is missing`);
  target.tile_id = rule.members["0"];
  const affected = [[x,y],[x,y-1],[x+1,y],[x,y+1],[x-1,y]];
  const directions = [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
  for (const [cx, cy] of affected) {
    const cell = byCoordinate.get(`${cx},${cy}`); if (!cell || !memberIds.has(cell.tile_id)) continue;
    let mask = 0;
    for (const [dx,dy,bit] of directions) if (memberIds.has(byCoordinate.get(`${cx+dx},${cy+dy}`)?.tile_id)) mask |= bit;
    cell.tile_id = rule.members[String(mask)] ?? rule.members["0"];
  }
  return output;
}
