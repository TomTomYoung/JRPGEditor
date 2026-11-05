import { TILESET_FORMAT, TILESET_VERSION } from "./tileset-model.mjs";
import { validateAnimationDefinitions } from "./tileset-animation.mjs";
import { validateAutotileDefinitions } from "./tileset-autotile.mjs";

const PACKING_MODES = new Set(["manual", "row-major", "compact"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function rectanglesOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function isPngReference(value) {
  return typeof value === "string" && (value.startsWith("data:image/png;") || /\.png(?:[?#].*)?$/i.test(value));
}

export function validateTileset(tileset) {
  const errors = [];
  if (!isObject(tileset)) return ["tileset must be an object"];
  if (tileset.format !== TILESET_FORMAT) errors.push(`format must be ${TILESET_FORMAT}`);
  if (tileset.version !== TILESET_VERSION) errors.push(`version must be ${TILESET_VERSION}`);
  if (typeof tileset.tileset_id !== "string" || !tileset.tileset_id) errors.push("tileset_id must be a non-empty string");
  if (typeof tileset.name !== "string") errors.push("name must be a string");

  const tileWidth = tileset.tile_size?.width;
  const tileHeight = tileset.tile_size?.height;
  if (!isPositiveInteger(tileWidth) || !isPositiveInteger(tileHeight)) errors.push("tile_size width and height must be positive integers");

  const atlas = tileset.atlas;
  if (!isObject(atlas)) errors.push("atlas must be an object");
  else {
    if (!isPngReference(atlas.image)) errors.push("atlas.image must reference a PNG");
    if (!isPositiveInteger(atlas.width) || !isPositiveInteger(atlas.height)) errors.push("atlas width and height must be positive integers");
    if (!isNonNegativeInteger(atlas.margin) || !isNonNegativeInteger(atlas.spacing)) errors.push("atlas margin and spacing must be non-negative integers");
    if (!PACKING_MODES.has(atlas.packing)) errors.push("atlas.packing must be manual, row-major, or compact");
  }

  if (!Array.isArray(tileset.tiles)) errors.push("tiles must be an array");
  else {
    const seenIds = new Set();
    const validRects = [];
    const lastId = tileset.last_tile_id;
    if (lastId !== undefined && (!Number.isSafeInteger(lastId) || lastId < -1)) {
      errors.push("last_tile_id must be a safe integer >= -1");
    }
    tileset.tiles.forEach((tile, index) => {
      const path = `tiles[${index}]`;
      if (!isObject(tile)) {
        errors.push(`${path} must be an object`);
        return;
      }
      if (!Number.isSafeInteger(tile.id) || tile.id < 0) errors.push(`${path}.id must be a non-negative integer`);
      else if (seenIds.has(tile.id)) errors.push(`tiles has duplicate ID ${tile.id}`);
      else seenIds.add(tile.id);
      if (tile.id > lastId) errors.push(`${path}.id exceeds last_tile_id`);
      if (tile.name !== undefined && typeof tile.name !== "string") errors.push(`${path}.name must be a string`);
      if (tile.tags !== undefined && (!Array.isArray(tile.tags) || tile.tags.some(tag => typeof tag !== "string"))) errors.push(`${path}.tags must be an array of strings`);
      if (tile.group !== undefined && typeof tile.group !== "string") errors.push(`${path}.group must be a string`);

      const rect = tile.rect;
      if (!isObject(rect) || !isNonNegativeInteger(rect.x) || !isNonNegativeInteger(rect.y) || !isPositiveInteger(rect.w) || !isPositiveInteger(rect.h)) {
        errors.push(`${path}.rect must contain non-negative integer x/y and positive integer w/h`);
        return;
      }
      if (isPositiveInteger(tileWidth) && isPositiveInteger(tileHeight) && (rect.w !== tileWidth || rect.h !== tileHeight)) {
        errors.push(`${path}.rect size must equal the logical tile size`);
      }
      if (isObject(atlas) && isPositiveInteger(atlas.width) && isPositiveInteger(atlas.height) && (rect.x + rect.w > atlas.width || rect.y + rect.h > atlas.height)) {
        errors.push(`${path}.rect is outside atlas bounds`);
      }
      for (const previous of validRects) {
        if (rectanglesOverlap(rect, previous.rect)) errors.push(`${path}.rect overlaps tile ID ${previous.id}`);
      }
      validRects.push({ id: tile.id, rect });
    });
  }

  for (const field of ["animations", "autotiles", "groups"]) {
    if (!Array.isArray(tileset[field])) errors.push(`${field} must be an array`);
  }
  if (Array.isArray(tileset.animations) && Array.isArray(tileset.tiles)) {
    errors.push(...validateAnimationDefinitions(tileset.animations, new Set(tileset.tiles.map(tile => tile?.id))));
  }
  if (Array.isArray(tileset.autotiles) && Array.isArray(tileset.tiles)) {
    errors.push(...validateAutotileDefinitions(tileset.autotiles, new Set(tileset.tiles.map(tile => tile?.id))));
  }
  return errors;
}

export function assertTileset(tileset) {
  const errors = validateTileset(tileset);
  if (errors.length) throw new Error(`Invalid tileset:\n- ${errors.join("\n- ")}`);
  return tileset;
}

export function serializeTileset(tileset, space = 2) {
  return JSON.stringify(assertTileset(structuredClone(tileset)), null, space);
}

export function parseTileset(text) {
  if (typeof text !== "string") throw new TypeError("Tileset JSON must be a string");
  return assertTileset(JSON.parse(text));
}
