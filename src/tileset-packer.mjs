function positiveInteger(value, name) {
  if (!Number.isInteger(value) || value <= 0) throw new TypeError(`${name} must be a positive integer`);
}

/** Deterministically lay tiles out in input order while retaining every logical ID. */
export function packRowMajor(tiles, { tileWidth, tileHeight = tileWidth, columns, margin = 0, spacing = 0 } = {}) {
  if (!Array.isArray(tiles)) throw new TypeError("tiles must be an array");
  positiveInteger(tileWidth, "tileWidth");
  positiveInteger(tileHeight, "tileHeight");
  positiveInteger(columns, "columns");
  if (!Number.isInteger(margin) || margin < 0 || !Number.isInteger(spacing) || spacing < 0) {
    throw new TypeError("margin and spacing must be non-negative integers");
  }
  const ids = new Set();
  const packedTiles = tiles.map((tile, index) => {
    if (!Number.isInteger(tile?.id) || tile.id < 0) throw new TypeError("tile IDs must be non-negative integers");
    if (ids.has(tile.id)) throw new Error(`Duplicate tile ID ${tile.id}`);
    ids.add(tile.id);
    const column = index % columns;
    const row = Math.floor(index / columns);
    return {
      ...structuredClone(tile),
      rect: {
        x: margin + column * (tileWidth + spacing),
        y: margin + row * (tileHeight + spacing),
        w: tileWidth,
        h: tileHeight,
      },
    };
  });
  const usedColumns = Math.min(columns, tiles.length);
  const usedRows = Math.ceil(tiles.length / columns);
  return {
    tiles: packedTiles,
    width: margin * 2 + (usedColumns ? usedColumns * tileWidth + (usedColumns - 1) * spacing : 0),
    height: margin * 2 + (usedRows ? usedRows * tileHeight + (usedRows - 1) * spacing : 0),
  };
}

function nextPowerOfTwo(value) {
  let result = 1;
  while (result < value) result *= 2;
  return result;
}

/** Deterministically choose the smallest-area uniform grid within an optional width limit. */
export function packCompact(tiles, {
  tileWidth,
  tileHeight = tileWidth,
  margin = 0,
  spacing = 0,
  maxWidth = 4096,
  powerOfTwo = false,
} = {}) {
  if (!Number.isInteger(maxWidth) || maxWidth <= 0) throw new TypeError("maxWidth must be a positive integer");
  if (typeof powerOfTwo !== "boolean") throw new TypeError("powerOfTwo must be a boolean");
  const maximumColumns = Math.floor((maxWidth - margin * 2 + spacing) / (tileWidth + spacing));
  if (maximumColumns < 1) throw new RangeError("maxWidth cannot fit one tile");
  if (!tiles.length) return packRowMajor(tiles, { tileWidth, tileHeight, columns: 1, margin, spacing });

  let best = null;
  for (let columns = 1; columns <= Math.min(maximumColumns, tiles.length); columns++) {
    const layout = packRowMajor(tiles, { tileWidth, tileHeight, columns, margin, spacing });
    const width = powerOfTwo ? nextPowerOfTwo(layout.width) : layout.width;
    const height = powerOfTwo ? nextPowerOfTwo(layout.height) : layout.height;
    if (width > maxWidth) continue;
    const candidate = { ...layout, width, height };
    const score = [width * height, Math.max(width, height), Math.abs(width - height), columns];
    if (!best || score.some((value, index) => value < best.score[index] && score.slice(0, index).every((prior, priorIndex) => prior === best.score[priorIndex]))) {
      best = { layout: candidate, score };
    }
  }
  if (!best) throw new RangeError("No compact layout fits maxWidth");
  return best.layout;
}
