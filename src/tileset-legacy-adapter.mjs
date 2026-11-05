import { createTileset } from "./tileset-model.mjs";
import { assertTileset } from "./tileset-validation.mjs";

function positiveInteger(value, name) {
  if (!Number.isInteger(value) || value <= 0) throw new TypeError(`${name} must be a positive integer`);
  return value;
}

/**
 * Explicitly describe a legacy fixed grid as a manifest. Full tiles are kept and
 * incomplete pixels at the right/bottom edges are ignored, matching index.html's
 * floor-based column calculation. This function never reads or mutates map data.
 */
export function adaptLegacyGridTileset({
  imageWidth,
  imageHeight,
  tileSize,
  tilesetId,
  name = "",
  atlasImage = "atlas.png",
} = {}) {
  positiveInteger(imageWidth, "imageWidth");
  positiveInteger(imageHeight, "imageHeight");
  positiveInteger(tileSize, "tileSize");
  const columns = Math.floor(imageWidth / tileSize);
  const rows = Math.floor(imageHeight / tileSize);
  if (columns < 1 || rows < 1) throw new Error("Legacy image must contain at least one complete tile");

  const manifest = createTileset({
    tilesetId,
    name,
    tileWidth: tileSize,
    atlasWidth: imageWidth,
    atlasHeight: imageHeight,
    atlasImage,
    packing: "row-major",
  });
  manifest.tiles = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const id = y * columns + x;
      const rect = { x: x * tileSize, y: y * tileSize, w: tileSize, h: tileSize };
      manifest.tiles.push({
        id,
        name: `tile-${id}`,
        rect,
        tags: [],
        source: { kind: "slice", source_id: "legacy-import", source_rect: { ...rect } },
      });
    }
  }
  manifest.last_tile_id = columns * rows - 1;
  return assertTileset(manifest);
}
