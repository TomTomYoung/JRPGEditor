import { withTileRects } from "./tileset-model.mjs";
import { assertTileset } from "./tileset-validation.mjs";

/** Translate a selection atomically, allowing destinations vacated by other selected tiles. */
export function translateTileRects(tileset, tileIds, { dx, dy } = {}) {
  assertTileset(tileset);
  assertAtlasSize(tileset.atlas.width, tileset.atlas.height);
  if (!Array.isArray(tileIds) || !tileIds.length || new Set(tileIds).size !== tileIds.length) {
    throw new TypeError("Select distinct tile IDs to move");
  }
  if (!Number.isSafeInteger(dx) || !Number.isSafeInteger(dy)) throw new TypeError("dx and dy must be safe integers");
  const byId = new Map(tileset.tiles.map(tile => [tile.id, tile]));
  const rects = new Map(tileIds.map(id => {
    const tile = byId.get(id);
    if (!tile) throw new Error(`Unknown tile ID ${id}`);
    const { x, y } = tile.rect;
    if (!Number.isSafeInteger(x + dx) || !Number.isSafeInteger(y + dy)) throw new RangeError("Move exceeds coordinate range");
    return [id, { ...tile.rect, x: x + dx, y: y + dy }];
  }));
  const result = withTileRects(tileset, rects);
  result.atlas.packing = "manual";
  return assertTileset(result);
}

export function moveTileRect(tileset, tileId, { x, y }) {
  if (!Number.isInteger(x) || x < 0 || !Number.isInteger(y) || y < 0) throw new TypeError("x and y must be non-negative integers");
  const tile = tileset?.tiles?.find(candidate => candidate.id === tileId);
  if (!tile) throw new Error(`Unknown tile ID ${tileId}`);
  return assertTileset(withTileRects(tileset, { [tileId]: { ...tile.rect, x, y } }));
}

export function swapTileRects(tileset, firstId, secondId) {
  const first = tileset?.tiles?.find(tile => tile.id === firstId);
  const second = tileset?.tiles?.find(tile => tile.id === secondId);
  if (!first) throw new Error(`Unknown tile ID ${firstId}`);
  if (!second) throw new Error(`Unknown tile ID ${secondId}`);
  return assertTileset(withTileRects(tileset, { [firstId]: second.rect, [secondId]: first.rect }));
}

/** Bound bitmap allocations before allocating a new chip or backing canvas. */
export function assertAtlasSize(width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
      width > 16384 || height > 16384 || width * height > 16777216) {
    throw new RangeError("Atlas dimensions must be positive and fit the canvas pixel limit");
  }
}

/** Change only the canvas extent. Validate every existing rect before publishing the change. */
export function resizeAtlas(tileset, width, height) {
  assertAtlasSize(width, height);
  return assertTileset({ ...tileset, atlas: { ...tileset.atlas, width, height } });
}

/** Apply packed geometry to a detached manifest; IDs and library order remain unchanged. */
export function applyAtlasLayout(tileset, layout, { packing = "row-major", image = tileset?.atlas?.image } = {}) {
  if (!layout || !Array.isArray(layout.tiles)) throw new TypeError("layout.tiles must be an array");
  assertAtlasSize(layout.width, layout.height);
  const rects = new Map(layout.tiles.map(tile => [tile.id, tile.rect]));
  if (rects.size !== tileset.tiles.length || tileset.tiles.some(tile => !rects.has(tile.id))) {
    throw new Error("Atlas layout must contain every tile ID exactly once");
  }
  const result = withTileRects(tileset, rects);
  result.atlas = { ...result.atlas, image, width: layout.width, height: layout.height, packing };
  return assertTileset(result);
}

/** Build RGBA atlas pixels from per-ID tile buffers. */
export function buildAtlasPixels(tileset, pixelsById) {
  assertTileset(tileset);
  const width = tileset.atlas.width;
  const height = tileset.atlas.height;
  assertAtlasSize(width, height);
  const output = new Uint8ClampedArray(width * height * 4);
  const lookup = pixelsById instanceof Map ? pixelsById : new Map(Object.entries(pixelsById || {}).map(([id, pixels]) => [Number(id), pixels]));
  for (const tile of tileset.tiles) {
    const pixels = lookup.get(tile.id);
    if (!ArrayBuffer.isView(pixels) || pixels.BYTES_PER_ELEMENT !== 1 || pixels.length !== tile.rect.w * tile.rect.h * 4) {
      throw new Error(`Tile ID ${tile.id} must provide exactly ${tile.rect.w * tile.rect.h * 4} RGBA bytes`);
    }
    for (let row = 0; row < tile.rect.h; row++) {
      const sourceStart = row * tile.rect.w * 4;
      const targetStart = ((tile.rect.y + row) * width + tile.rect.x) * 4;
      output.set(pixels.subarray(sourceStart, sourceStart + tile.rect.w * 4), targetStart);
    }
  }
  return { width, height, pixels: output };
}
