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
