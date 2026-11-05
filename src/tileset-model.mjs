export const TILESET_FORMAT = "dq1editor-tileset";
export const TILESET_VERSION = 1;

function clone(value) {
  return structuredClone(value);
}

function positiveInteger(value, name) {
  if (!Number.isInteger(value) || value <= 0) throw new TypeError(`${name} must be a positive integer`);
  return value;
}

/** Create an empty version 1 tileset manifest. */
export function createTileset({
  tilesetId,
  name = "",
  tileWidth,
  tileHeight = tileWidth,
  atlasImage = "atlas.png",
  atlasWidth,
  atlasHeight,
  margin = 0,
  spacing = 0,
  packing = "manual",
} = {}) {
  if (typeof tilesetId !== "string" || !tilesetId) throw new TypeError("tilesetId must be a non-empty string");
  if (typeof name !== "string") throw new TypeError("name must be a string");
  if (typeof atlasImage !== "string" || !atlasImage) throw new TypeError("atlasImage must be a non-empty string");

  return {
    format: TILESET_FORMAT,
    version: TILESET_VERSION,
    tileset_id: tilesetId,
    name,
    tile_size: {
      width: positiveInteger(tileWidth, "tileWidth"),
      height: positiveInteger(tileHeight, "tileHeight"),
    },
    atlas: {
      image: atlasImage,
      width: positiveInteger(atlasWidth, "atlasWidth"),
      height: positiveInteger(atlasHeight, "atlasHeight"),
      margin,
      spacing,
      packing,
    },
    tiles: [],
    animations: [],
    autotiles: [],
    groups: [],
  };
}

/** Return a detached manifest whose library display order has changed, but whose logical IDs have not. */
export function reorderTiles(tileset, orderedIds) {
  if (!tileset || !Array.isArray(tileset.tiles)) throw new TypeError("tileset.tiles must be an array");
  if (!Array.isArray(orderedIds)) throw new TypeError("orderedIds must be an array");
  const byId = new Map(tileset.tiles.map(tile => [tile.id, tile]));
  if (byId.size !== tileset.tiles.length) throw new Error("Cannot reorder tiles with duplicate IDs");
  if (orderedIds.length !== tileset.tiles.length || new Set(orderedIds).size !== orderedIds.length || orderedIds.some(id => !byId.has(id))) {
    throw new Error("orderedIds must contain every tile ID exactly once");
  }
  const result = clone(tileset);
  result.tiles = orderedIds.map(id => clone(byId.get(id)));
  return result;
}

/** Replace atlas rectangles by logical ID without changing IDs or map data. */
export function withTileRects(tileset, rectsById) {
  if (!tileset || !Array.isArray(tileset.tiles)) throw new TypeError("tileset.tiles must be an array");
  const entries = rectsById instanceof Map ? rectsById : new Map(Object.entries(rectsById || {}).map(([id, rect]) => [Number(id), rect]));
  const knownIds = new Set(tileset.tiles.map(tile => tile.id));
  for (const id of entries.keys()) if (!knownIds.has(id)) throw new Error(`Unknown tile ID ${id}`);
  const result = clone(tileset);
  result.tiles = result.tiles.map(tile => entries.has(tile.id) ? { ...tile, rect: clone(entries.get(tile.id)) } : tile);
  return result;
}

/** Legacy v1 files know only the IDs still present. Capture that maximum before removing a tile. */
export function lastTileId(tileset) {
  return tileset.last_tile_id ?? tileset.tiles.reduce((max, tile) => Math.max(max, tile.id), -1);
}

/** Allocate one consecutive range for an edit and return a detached candidate for packing. */
export function appendTiles(tileset, entries) {
  if (!entries.length) throw new Error("Select at least one tile to add");
  const first = lastTileId(tileset) + 1;
  const last = first + (entries.length - 1);
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) throw new RangeError("Tile ID range exhausted");
  const additions = entries.map((entry, index) => ({ ...clone(entry), name: entry.name ?? `tile-${first + index}`, id: first + index }));
  return { ...tileset, tiles: [...tileset.tiles, ...additions], last_tile_id: last };
}
