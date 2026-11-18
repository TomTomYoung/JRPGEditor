import { parseTileset } from "./tileset-validation.mjs";

function assetUrl(reference, baseUrl) {
  const url = new URL(reference, baseUrl);
  if (!["http:", "https:"].includes(url.protocol) && !(url.protocol === "data:" && /^data:image\//i.test(reference))) {
    throw new Error("この参照先は直接開けません。「PCの部品ファイルを選ぶ」から対応するファイルを指定してください。");
  }
  return url;
}

/** Prepare pictures without modifying the map or the currently displayed material. */
export async function loadReferencedGameplayTileset({ reference, baseUrl, fetchImpl = globalThis.fetch, decodeAtlas }) {
  if (!reference) throw new Error("この地図には部品画像の参照先がありません。");
  const url = assetUrl(reference, baseUrl);
  const get = async target => {
    let response;
    try { response = await fetchImpl(target.href); }
    catch { throw new Error("絵のファイルと通信できませんでした。接続や参照先を確認して再試行するか、PCの部品ファイルを選んでください。"); }
    if (!response.ok) throw new Error(`絵のファイルを取得できません（HTTP ${response.status}）。参照先を確認するか、PCの部品ファイルを選んでください。`);
    return response;
  };
  let manifest = null, imageUrl = url;
  if (/\.json$/i.test(url.pathname)) {
    manifest = parseTileset(await (await get(url)).text());
    imageUrl = assetUrl(manifest.atlas.image, url.href);
  }
  const atlas = await decodeAtlas(await (await get(imageUrl)).blob());
  if (manifest && (atlas.width !== manifest.atlas.width || atlas.height !== manifest.atlas.height)) {
    atlas.dispose?.();
    throw new Error(`部品画像の大きさが定義と違います。必要な大きさは${manifest.atlas.width}×${manifest.atlas.height}pxです。`);
  }
  return { reference, manifest, atlas };
}
