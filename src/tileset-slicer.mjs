function integer(value, name, { positive = false } = {}) {
  if (!Number.isInteger(value) || (positive ? value <= 0 : value < 0)) {
    throw new TypeError(`${name} must be a ${positive ? "positive" : "non-negative"} integer`);
  }
  return value;
}

/** Calculate fixed-grid source rectangles without reading image pixels or the DOM. */
export function sliceImageGrid({
  imageWidth,
  imageHeight,
  tileWidth,
  tileHeight = tileWidth,
  offsetX = 0,
  offsetY = 0,
  margin = 0,
  spacingX = 0,
  spacingY = spacingX,
  columns,
  rows,
} = {}) {
  integer(imageWidth, "imageWidth", { positive: true });
  integer(imageHeight, "imageHeight", { positive: true });
  integer(tileWidth, "tileWidth", { positive: true });
  integer(tileHeight, "tileHeight", { positive: true });
  for (const [name, value] of Object.entries({ offsetX, offsetY, margin, spacingX, spacingY })) integer(value, name);

  const startX = offsetX + margin;
  const startY = offsetY + margin;
  const availableWidth = imageWidth - startX - margin;
  const availableHeight = imageHeight - startY - margin;
  const autoColumns = availableWidth < tileWidth ? 0 : Math.floor((availableWidth + spacingX) / (tileWidth + spacingX));
  const autoRows = availableHeight < tileHeight ? 0 : Math.floor((availableHeight + spacingY) / (tileHeight + spacingY));
  if (columns !== undefined) integer(columns, "columns", { positive: true });
  if (rows !== undefined) integer(rows, "rows", { positive: true });
  const columnCount = columns ?? autoColumns;
  const rowCount = rows ?? autoRows;
  if (columnCount > autoColumns || rowCount > autoRows) throw new RangeError("Requested slice grid exceeds image bounds");

  const slices = [];
  for (let row = 0; row < rowCount; row++) {
    for (let column = 0; column < columnCount; column++) {
      slices.push({
        index: row * columnCount + column,
        column,
        row,
        rect: {
          x: startX + column * (tileWidth + spacingX),
          y: startY + row * (tileHeight + spacingY),
          w: tileWidth,
          h: tileHeight,
        },
      });
    }
  }
  return { columns: columnCount, rows: rowCount, slices };
}

/** Inspect source RGBA at full resolution. RGB never determines whether a cell is empty. */
export function classifySliceTransparency(slices, { imageWidth, imageHeight, pixels } = {}) {
  integer(imageWidth, "imageWidth", { positive: true });
  integer(imageHeight, "imageHeight", { positive: true });
  if (!Array.isArray(slices)) throw new TypeError("slices must be an array");
  if (!(pixels instanceof Uint8Array || pixels instanceof Uint8ClampedArray) || pixels.length !== imageWidth * imageHeight * 4) {
    throw new TypeError("pixels must contain exactly imageWidth × imageHeight RGBA bytes");
  }
  return slices.map(slice => {
    const rect = slice.rect;
    integer(rect?.x, "rect.x"); integer(rect?.y, "rect.y");
    integer(rect?.w, "rect.w", { positive: true }); integer(rect?.h, "rect.h", { positive: true });
    if (rect.x + rect.w > imageWidth || rect.y + rect.h > imageHeight) throw new RangeError("Slice exceeds image bounds");
    let transparent = true;
    for (let y = rect.y; y < rect.y + rect.h && transparent; y++) {
      for (let x = rect.x; x < rect.x + rect.w; x++) {
        if (pixels[(y * imageWidth + x) * 4 + 3] !== 0) { transparent = false; break; }
      }
    }
    return { ...slice, transparent };
  });
}

/** Assign stable IDs to selected slices. Compatibility mode retains row-major holes. */
export function assignSliceIds(slices, { existingIds = [], firstId, preserveIndexGaps = false } = {}) {
  if (!Array.isArray(slices) || !Array.isArray(existingIds)) throw new TypeError("slices and existingIds must be arrays");
  if (existingIds.some(id => !Number.isInteger(id) || id < 0)) throw new TypeError("existingIds must contain non-negative integers");
  const start = firstId ?? (existingIds.length ? Math.max(...existingIds) + 1 : 0);
  integer(start, "firstId");
  const used = new Set(existingIds);
  return slices.map((slice, position) => {
    const offset = preserveIndexGaps ? slice.index : position;
    const id = start + offset;
    if (used.has(id)) throw new Error(`Tile ID ${id} is already in use`);
    used.add(id);
    return { ...structuredClone(slice), id };
  });
}
