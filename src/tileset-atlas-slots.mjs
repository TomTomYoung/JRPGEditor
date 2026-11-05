import { assertTileset } from "./tileset-validation.mjs";
import { appendTiles } from "./tileset-model.mjs";
import { assertAtlasSize, moveTileRect } from "./tileset-atlas.mjs";

/** Index full grid cells by geometry. Transparent registered tiles still occupy their rectangles. */
export function indexAtlasSlots(tileset) {
  assertTileset(tileset);
  const { width, height, margin, spacing } = tileset.atlas;
  assertAtlasSize(width, height);
  const { width: tileWidth, height: tileHeight } = tileset.tile_size;
  const pitchX = tileWidth + spacing, pitchY = tileHeight + spacing;
  const columns = Math.max(0, Math.floor((width - 2 * margin + spacing) / pitchX));
  const rows = Math.max(0, Math.floor((height - 2 * margin + spacing) / pitchY));
  const occupied = new Set();
  for (const { rect } of tileset.tiles) {
    const firstColumn = Math.max(0, Math.floor((rect.x - margin) / pitchX));
    const lastColumn = Math.min(columns - 1, Math.floor((rect.x + rect.w - 1 - margin) / pitchX));
    const firstRow = Math.max(0, Math.floor((rect.y - margin) / pitchY));
    const lastRow = Math.min(rows - 1, Math.floor((rect.y + rect.h - 1 - margin) / pitchY));
    for (let row = firstRow; row <= lastRow; row++) for (let column = firstColumn; column <= lastColumn; column++) {
      const x = margin + column * pitchX, y = margin + row * pitchY;
      if (x < rect.x + rect.w && rect.x < x + tileWidth && y < rect.y + rect.h && rect.y < y + tileHeight) {
        occupied.add(row * columns + column);
      }
    }
  }
  return { columns, rows, margin, tileWidth, tileHeight, pitchX, pitchY, occupied, emptyCount: columns * rows - occupied.size };
}

export function emptyAtlasSlot(index, { column, row } = {}) {
  if (!Number.isInteger(column) || !Number.isInteger(row) || column < 0 || row < 0 ||
      column >= index.columns || row >= index.rows || index.occupied.has(row * index.columns + column)) return null;
  return { column, row, rect: { x: index.margin + column * index.pitchX, y: index.margin + row * index.pitchY,
    w: index.tileWidth, h: index.tileHeight } };
}

export function emptyAtlasSlotAtPoint(index, { x, y } = {}) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const slot = emptyAtlasSlot(index, { column: Math.floor((x - index.margin) / index.pitchX), row: Math.floor((y - index.margin) / index.pitchY) });
  return slot && x < slot.rect.x + slot.rect.w && y < slot.rect.y + slot.rect.h ? slot : null;
}

/** Bound overlay work; hit testing remains available for every grid cell. */
export function listEmptyAtlasSlots(index, limit = 2048) {
  if (!Number.isInteger(limit) || limit < 0 || limit > 2048) throw new RangeError("Slot display limit must be 0..2048");
  const result = [];
  for (let row = 0; row < index.rows && result.length < limit; row++) {
    for (let column = 0; column < index.columns && result.length < limit; column++) {
      const slot = emptyAtlasSlot(index, { column, row });
      if (slot) result.push(slot);
    }
  }
  return result;
}

function requireEmptySlot(tileset, position) {
  const slot = emptyAtlasSlot(indexAtlasSlots(tileset), position);
  if (!slot) throw new Error("指定位置は空き枠ではありません。選び直してください。");
  return slot.rect;
}

/** Move one existing ID without repacking or allocating a new ID. */
export function moveTileToEmptySlot(tileset, tileId, position) {
  const rect = requireEmptySlot(tileset, position);
  const moved = moveTileRect(tileset, tileId, rect);
  return { ...moved, atlas: { ...moved.atlas, packing: "manual" } };
}

/** Allocate one ID at the chosen location; every existing rect remains intact. */
export function appendTileAtEmptySlot(tileset, position, entry = {}) {
  const rect = requireEmptySlot(tileset, position);
  const result = appendTiles(tileset, [{ ...entry, rect }]);
  return assertTileset({ ...result, atlas: { ...result.atlas, packing: "manual" } });
}
