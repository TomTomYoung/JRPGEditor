import { parseTileset } from "./tileset-validation.mjs";
import { validateMapTileReferences } from "./tileset-map-refs.mjs";

export const DEFAULT_GAMEPLAY_ASSET_PATHS = Object.freeze({
  manifest: "assets/tilesets/overworld/manifest.json",
  atlas: "assets/tilesets/overworld/atlas.png",
  map: "assets/maps/default-overworld.json"
});

function assertResponse(response, label) {
  if (!response?.ok) throw new Error(`${label}の読込に失敗しました (${response?.status ?? "network error"})`);
  return response;
}

export function validateDefaultGameplayBundle({ manifest, map, atlas }, validateMap) {
  if (typeof validateMap !== "function") throw new TypeError("validateMap must be a function");
  if (!validateMap(map)) {
    const details = (validateMap.errors || []).map(error => `${error.instancePath || "/"} ${error.message}`).join("; ");
    throw new Error(`デフォルトマップのスキーマ検証に失敗しました${details ? `: ${details}` : ""}`);
  }
  if (map.cells.length !== map.width * map.height) throw new Error("デフォルトマップのセル数がサイズと一致しません");
  const coordinates = new Set(map.cells.map(cell => `${cell.x},${cell.y}`));
  if (coordinates.size !== map.cells.length || map.cells.some(cell => cell.x >= map.width || cell.y >= map.height)) {
    throw new Error("デフォルトマップのセル座標が重複しているか範囲外です");
  }
  if (!map.start_position || map.start_position.x >= map.width || map.start_position.y >= map.height) {
    throw new Error("デフォルトマップの開始位置が範囲外です");
  }
  const references = validateMapTileReferences(map.cells, manifest);
  if (!references.valid) throw new Error(`Manifestに存在しないtile IDがあります: ${references.missingIds.join(", ")}`);
  if (atlas.width !== manifest.atlas.width || atlas.height !== manifest.atlas.height) {
    throw new Error(`Atlas dimension mismatch: expected ${manifest.atlas.width}×${manifest.atlas.height}`);
  }
  return { manifest, map, atlas };
}

export async function loadDefaultGameplayBundle({
  baseUrl = globalThis.document?.baseURI,
  fetchImpl = globalThis.fetch,
  decodeAtlas,
  validateMap,
  paths = DEFAULT_GAMEPLAY_ASSET_PATHS
} = {}) {
  if (!baseUrl) throw new Error("デフォルト素材の基準URLがありません");
  if (typeof fetchImpl !== "function" || typeof decodeAtlas !== "function") throw new TypeError("fetchImpl and decodeAtlas are required");
  const urls = Object.fromEntries(Object.entries(paths).map(([key, path]) => [key, new URL(path, baseUrl).href]));
  const [manifestResponse, atlasResponse, mapResponse] = await Promise.all([
    fetchImpl(urls.manifest), fetchImpl(urls.atlas), fetchImpl(urls.map)
  ]);
  assertResponse(manifestResponse, "Manifest");
  assertResponse(atlasResponse, "Atlas");
  assertResponse(mapResponse, "マップ");
  const [manifestText, atlasBlob, mapText] = await Promise.all([
    manifestResponse.text(), atlasResponse.blob(), mapResponse.text()
  ]);
  const manifest = parseTileset(manifestText);
  let map;
  try { map = JSON.parse(mapText); } catch (error) { throw new Error(`デフォルトマップJSONの解析に失敗しました: ${error.message}`); }
  const atlas = await decodeAtlas(atlasBlob);
  return { ...validateDefaultGameplayBundle({ manifest, map, atlas }, validateMap), urls };
}
