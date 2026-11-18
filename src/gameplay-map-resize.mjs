export const MAX_MAP_SIDE = 256;

export function validateMapSize(width, height) {
  if (![width, height].every(value => Number.isSafeInteger(value) && value >= 1 && value <= MAX_MAP_SIDE)) {
    throw new Error(`横・縦のマス数は1〜${MAX_MAP_SIDE}の整数で指定してください。`);
  }
}

function resizeCells(cells, width, height, createCell) {
  if (!Array.isArray(cells)) throw new Error("地図のマスのデータがありません。");
  const byPosition = new Map();
  for (const cell of cells) {
    if (!cell || !Number.isInteger(cell.x) || !Number.isInteger(cell.y) || cell.x < 0 || cell.y < 0) {
      throw new Error("座標が正しくないマスがあります。");
    }
    const key = `${cell.x},${cell.y}`;
    if (byPosition.has(key)) throw new Error("同じ座標のマスが重複しています。");
    byPosition.set(key, cell);
  }
  const result = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = byPosition.get(`${x},${y}`);
      result.push(cell ? structuredClone(cell) : createCell(x, y));
    }
  }
  return result;
}

function newGameplayCell(x, y, tileId) {
  return { x, y, tile_id: tileId, terrain: "grass", passable: true, encounter_rate: 0, damage_per_step: 0 };
}

function resizeStart(start, width, height) {
  if (start == null) return start;
  if (!Number.isInteger(start.x) || !Number.isInteger(start.y) || start.x < 0 || start.y < 0) {
    throw new Error("開始位置の座標を確認してください。");
  }
  return { ...structuredClone(start), x: Math.min(start.x, width - 1), y: Math.min(start.y, height - 1) };
}

/** Keep coordinates anchored at the top left. Only cells outside the new rectangle are removed. */
export function resizeGameplayMap(map, width, height, tileId = 0) {
  validateMapSize(width, height);
  if (!map || !Number.isInteger(tileId) || tileId < 0) throw new Error("追加するマスの絵の番号を確認してください。");
  const next = { ...structuredClone(map), width, height,
    cells: resizeCells(map.cells, width, height, (x, y) => newGameplayCell(x, y, tileId)) };
  if (map.start_position != null) next.start_position = resizeStart(map.start_position, width, height);
  return next;
}

/** Resize the retained other-domain data too, preserving layer IDs, pixels and unknown metadata. */
export function resizeUnifiedDocument(map, width, height, tileId = 0) {
  const next = structuredClone(map);
  const gameplay = resizeGameplayMap({ ...map.gameplay, width: map.size.width, height: map.size.height, cells: map.cells }, width, height, tileId);
  next.size = { ...next.size, width, height };
  next.cells = gameplay.cells;
  next.gameplay = { ...next.gameplay, start_position: gameplay.start_position };
  next.visual.cells = resizeCells(map.visual.cells, width, height,
    (x, y) => ({ x, y, baked: null, layers: [] }));
  return next;
}
