const POSITIONS = ["nw", "n", "ne", "w", "center", "e", "sw", "s", "se"];

/** Compose a 3×3 RGBA preview by logical ID, without atlas coordinates or DOM state. */
export function buildSeamPreview({ tileWidth, tileHeight, centerId, neighbors = {}, pixelsById } = {}) {
  if (!Number.isSafeInteger(tileWidth) || !Number.isSafeInteger(tileHeight) || tileWidth < 1 || tileHeight < 1) {
    throw new TypeError("Preview tile dimensions must be positive integers");
  }
  const width = tileWidth * 3, height = tileHeight * 3;
  if (width > 16384 || height > 16384 || width * height > 16777216) throw new RangeError("Preview exceeds the pixel limit");
  if (!Number.isSafeInteger(centerId) || centerId < 0) throw new TypeError("Invalid center tile ID");
  if (!(pixelsById instanceof Map)) throw new TypeError("pixelsById must be a Map");
  const pixels = new Uint8ClampedArray(width * height * 4), missing = [];
  POSITIONS.forEach((position, index) => {
    const choice = position === "center" || neighbors[position] === undefined ? "center" : neighbors[position];
    if (choice === null) return; // explicitly blank
    const id = choice === "center" ? centerId : choice;
    if (!Number.isSafeInteger(id) || id < 0) throw new TypeError(`Invalid tile ID at ${position}`);
    const source = pixelsById.get(id);
    if (source === undefined) { missing.push({ position, id }); return; }
    if (!(source instanceof Uint8Array || source instanceof Uint8ClampedArray) || source.length !== tileWidth * tileHeight * 4) {
      throw new TypeError(`Tile ID ${id} has invalid RGBA bytes`);
    }
    const x = (index % 3) * tileWidth, y = Math.floor(index / 3) * tileHeight;
    for (let row = 0; row < tileHeight; row++) {
      const start = row * tileWidth * 4;
      pixels.set(source.subarray(start, start + tileWidth * 4), ((y + row) * width + x) * 4);
    }
  });
  return { width, height, pixels, missing };
}
