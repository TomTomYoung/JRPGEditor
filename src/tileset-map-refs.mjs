import { assertTileset } from "./tileset-validation.mjs";

/** Compare gameplay tile references with a validated tileset without mutating either input. */
export function validateMapTileReferences(cells, tileset) {
  if (!Array.isArray(cells)) throw new TypeError("cells must be an array");
  assertTileset(tileset);
  const tileIds = new Set(tileset.tiles.map(tile => tile.id));
  const referencedIds = new Set();
  const invalidCells = [];
  for (const cell of cells) {
    const id = cell?.tile_id;
    if (!Number.isInteger(id) || id < 0) {
      invalidCells.push({ x: cell?.x, y: cell?.y, tile_id: id, reason: "invalid" });
      continue;
    }
    referencedIds.add(id);
    if (!tileIds.has(id)) invalidCells.push({ x: cell.x, y: cell.y, tile_id: id, reason: "missing" });
  }
  return {
    valid: invalidCells.length === 0,
    missingIds: [...new Set(invalidCells.filter(cell => cell.reason === "missing").map(cell => cell.tile_id))].sort((a, b) => a - b),
    invalidCells,
    unusedIds: [...tileIds].filter(id => !referencedIds.has(id)).sort((a, b) => a - b),
  };
}

/** Count references by logical ID for usage displays and safe-delete checks. */
export function countTileReferences(cells, tileset) {
  const result = validateMapTileReferences(cells, tileset);
  const counts = new Map(tileset.tiles.map(tile => [tile.id, 0]));
  for (const cell of cells) if (counts.has(cell?.tile_id)) counts.set(cell.tile_id, counts.get(cell.tile_id) + 1);
  return { counts, ...result };
}
