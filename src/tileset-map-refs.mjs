import { lastTileId } from "./tileset-model.mjs";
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

/** Resolve usage for the explicitly selected, complete maps of this tileset. */
export function readUsageMaps(maps, tileset, manifestReferences = []) {
  if (!maps.length) throw new Error("Select the usage maps for this tileset");
  const references = new Set([tileset.tileset_id, tileset.tileset_id + ".manifest.json", ...manifestReferences]);
  const counts = new Map();
  for (const map of maps) {
    const unified = map?.format === "dq1editor-map" && map.version === 2;
    if (map?.format !== undefined && !unified) throw new Error("Unsupported usage map format");
    const source = unified ? map.gameplay : map;
    const declared = [source?.tileset, source?.tileset_id].filter(ref => ref !== undefined);
    if (!declared.length || declared.some(ref => typeof ref !== "string" || !references.has(ref.replace(/^\.\//, "")))) {
      throw new Error("Map tileset reference is missing or does not match this manifest");
    }
    const { width, height } = unified ? (map.size || {}) : map;
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
        !Array.isArray(map.cells) || map.cells.length !== width * height) throw new Error("Usage map grid is incomplete");
    const seen = new Set();
    for (const cell of map.cells) {
      const x = cell?.x, y = cell?.y, key = y * width + x;
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= width || y < 0 || y >= height || seen.has(key)) {
        throw new Error("Usage map cell coordinate is missing, repeated or outside the grid");
      }
      seen.add(key);
    }
    const result = countTileReferences(map.cells, tileset);
    if (!result.valid) throw new Error("Usage map has invalid or missing tile IDs");
    for (const [id, n] of result.counts) counts.set(id, (counts.get(id) ?? 0) + n);
  }
  return { tilesetId: tileset.tileset_id, mapCount: maps.length, counts };
}

/** A deletion is allowed only for a tile known to be unused in the supplied maps and manifest. */
export function deleteUnusedTile(tileset, id, usage) {
  if (!tileset.tiles.some(tile => tile.id === id)) throw new Error(`Unknown tile ID ${id}`);
  if (tileset.tiles.length === 1) throw new Error("The final tile cannot be deleted");
  if (!usage || usage.tilesetId !== tileset.tileset_id) throw new Error("Map usage is unknown. Load the maps for this tileset first.");
  const references = usage.counts.get(id) ?? 0;
  if (references) throw new Error(`Tile ID ${id} is referenced by ${references} map cell(s)`);
  const animation = tileset.animations.find(entry => entry.frames.includes(id));
  if (animation) throw new Error(`Tile ID ${id} is used by animation ${animation.id}`);
  const rule = tileset.autotiles.find(entry => Object.values(entry.members).includes(id));
  if (rule) throw new Error(`Tile ID ${id} is used by autotile ${rule.id}`);
  return { ...tileset, last_tile_id: lastTileId(tileset), tiles: tileset.tiles.filter(tile => tile.id !== id) };
}
