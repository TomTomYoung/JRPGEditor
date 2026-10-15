/** Data-only asset catalogue and personal review model. Never changes gameplay or approval. */
import { validateTileset } from './tileset-validation.mjs';

export const REVIEW_FORMAT = 'dq1editor-asset-reviews';
export const REVIEW_LABELS = Object.freeze({unreviewed:'未確認',keep:'使用候補',revise:'要修正',hold:'保留'});
export const LIMITS = Object.freeze({jsonBytes:8*1024*1024, imagePixels:16777216, items:2048, reviews:4096});
export const COLLECTION_PAGE_SIZE = 25;
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const id = x => typeof x === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(x);
function check(ok, message) { if (!ok) throw new Error(message); }

/** Only repository-local asset paths; forbid URL schemes, traversal and encoded traversal. */
export function assetURL(value, base, appRoot) {
  check(typeof value === 'string' && value.length <= 512 && /^[a-zA-Z0-9_./-]+$/.test(value), '素材パスが不正です');
  check(!value.startsWith('/') && !value.split('/').includes('..'), '外部URL・上位フォルダは読み込めません');
  const root = new URL(appRoot), url = new URL(value, base);
  check(url.origin === root.origin && url.pathname.startsWith(new URL('assets/', root).pathname), '素材はこのアプリの assets/ 内に限定します');
  return url.href;
}
export function validateCatalog(catalog, root) {
  check(obj(catalog) && catalog.format === 'dq1editor-asset-catalog' && catalog.version === 1, '未対応の素材カタログです');
  // readJSON bounds catalogue bytes; collection count is not a storage limit.
  check(Array.isArray(catalog.collections) && catalog.collections.length > 0, 'コレクション数が不正です');
  const seen = new Set();
  for (const c of catalog.collections) {
    check(obj(c) && id(c.id) && !seen.has(c.id), 'コレクションIDが不正または重複しています'); seen.add(c.id);
    check(['tileset','monsters'].includes(c.kind) && typeof c.name === 'string' && c.name.length <= 100, 'コレクションの種類・名前が不正です');
    assetURL(c.manifest, root, root);
    for (const field of ['production','sample']) if (c[field]) assetURL(c[field], root, root);
  }
  return structuredClone(catalog);
}
/** Search metadata only and return one page; never load manifests or change IDs. */
export function collectionPage(collections, {query='', kind='', page=0} = {}) {
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches=collections.filter(c=>{
    if(kind && c.kind!==kind)return false;
    const text=[c.id,c.name,c.kind,c.kind==='tileset'?'マップ チップ アトラス':'モンスター'].join(' ').toLowerCase();
    return terms.every(term=>text.includes(term));
  });
  const total=matches.length,pageCount=Math.max(1,Math.ceil(total/COLLECTION_PAGE_SIZE));
  page=Math.min(pageCount-1,Number.isSafeInteger(page)?Math.max(0,page):0);
  const start=page*COLLECTION_PAGE_SIZE,end=Math.min(start+COLLECTION_PAGE_SIZE,total);
  return {items:matches.slice(start,end),total,page,pageCount,start,end};
}
export function normalizeCollection(collection, manifest, {root, production = null} = {}) {
  const manifestURL = assetURL(collection.manifest, root, root), base = new URL('.', manifestURL).href;
  let items = [], atlasURL = null;
  if (collection.kind === 'tileset') {
    check(Array.isArray(manifest?.tiles) && manifest.tiles.length <= LIMITS.items, 'チップ数の上限を超えています');
    const errors = validateTileset(manifest); check(!errors.length, errors.join('\n'));
    check(manifest.tileset_id === collection.id, 'カタログとタイルセットのIDが一致しません');
    check(manifest.atlas.width * manifest.atlas.height <= LIMITS.imagePixels, 'アトラスが大きすぎます');
    atlasURL = assetURL(manifest.atlas.image, base, root);
    const representatives = new Set(manifest.animations.map(a => a.frames[0]));
    const extra = new Set(manifest.animations.flatMap(a => a.frames.slice(1)).filter(n => !representatives.has(n)));
    items = manifest.tiles.map(t => ({
      id:t.id, name:t.name || `tile-${t.id}`, label:t.note || t.name || `tile-${t.id}`, tags:t.tags || [], group:t.group || '',
      rect:structuredClone(t.rect), extraFrame:extra.has(t.id), animation:manifest.animations.find(a => a.frames[0] === t.id) || null,
      status:production?.status || 'unknown',
      image:t.source?.path ? assetURL(t.source.path, base, root) : null,
      project:t.source?.project ? assetURL(t.source.project, base, root) : null,
      job:t.source?.job ? assetURL(t.source.job, base, root) : null,
      metadata:structuredClone(t)
    }));
  } else {
    check(obj(manifest) && manifest.version === 1 && Array.isArray(manifest.monsters) && manifest.monsters.length <= LIMITS.items, '未対応のモンスターマニフェストです');
    const seen = new Set();
    items = manifest.monsters.map(m => {
      check(obj(m) && id(m.id) && !seen.has(m.id), 'モンスターIDが不正または重複しています'); seen.add(m.id);
      check(typeof m.name === 'string' && (!m.tags || Array.isArray(m.tags) && m.tags.every(t => typeof t === 'string')), 'モンスターメタデータが不正です');
      // Do not silently display a working image as approved.
      const p = m.status === 'approved' ? m.approved_path : m.path;
      check(typeof p === 'string', '表示対象のモンスター画像がありません');
      return {id:m.id,name:m.name,label:m.name,tags:m.tags || [],group:m.family || '',status:m.status || 'unknown',
        image:assetURL(p, root, root),project:null,job:null,animation:null,extraFrame:false,rect:null,metadata:structuredClone(m)};
    });
  }
  return {collection:structuredClone(collection),manifest:structuredClone(manifest),production:structuredClone(production),manifestURL,atlasURL,items};
}
export function filterAssets(items, {query='', group='', mode='all', review='', favorites=false, records=[], fingerprints=new Map(), collectionId=''} = {}) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean), byKey = new Map(records.map(r => [reviewKey(r.collection,r.id),r]));
  return items.filter(item => {
    const hay = [item.id,item.name,item.label,item.group,...item.tags].join(' ').toLowerCase();
    if (!terms.every(term => hay.includes(term)) || group && group !== item.group) return false;
    if (mode === 'representatives' && item.extraFrame || mode === 'animation' && !item.animation) return false;
    const record = byKey.get(reviewKey(collectionId,item.id));
    if (favorites && !record?.favorite) return false;
    return !review || reviewState(record,fingerprints.get(String(item.id))).state === review;
  });
}
export function validateSample(sample, bundle) {
  check(obj(sample) && sample.format === 'dq1editor-tileset-preview', '未対応の配置サンプル形式です');
  check(Number.isInteger(sample.width) && sample.width > 0 && sample.width <= 256 && Number.isInteger(sample.height) && sample.height > 0 && sample.height <= 256, 'サンプルの寸法が不正です');
  check(Array.isArray(sample.cells) && sample.cells.length === sample.width * sample.height, '配置サンプルのセル数が一致しません');
  const ids = new Set(bundle.items.map(t => t.id)), seen = new Set();
  for (const c of sample.cells) {
    check(obj(c) && Number.isInteger(c.x) && Number.isInteger(c.y) && c.x>=0 && c.x<sample.width && c.y>=0 && c.y<sample.height, '配置サンプルの座標が不正です');
    const key = c.y*sample.width+c.x;
    check(!seen.has(key) && ids.has(c.tile_id), '配置サンプルに重複座標・未知のIDがあります'); seen.add(key);
  }
  return structuredClone(sample);
}
export function reviewKey(collection, assetId) { return JSON.stringify([collection,String(assetId)]); }
export function reviewState(record, fingerprint) {
  if (!record) return {state:'unreviewed',label:'未確認'};
  if (!fingerprint) return {state:'unchecked',label:'メモあり・画像未照合'};
  if (record.fingerprint !== fingerprint) return {state:'stale',label:'素材更新・再確認'};
  return {state:record.status,label:REVIEW_LABELS[record.status]};
}
export function validateReviews(data) {
  check(obj(data) && data.format === REVIEW_FORMAT && data.version === 1 && Array.isArray(data.records) && data.records.length <= LIMITS.reviews, '未対応または大きすぎるレビューデータです');
  const seen = new Set();
  for (const r of data.records) {
    check(obj(r) && id(r.collection) && (id(r.id) || Number.isSafeInteger(r.id) && r.id >= 0), 'レビューの素材IDが不正です');
    const key = reviewKey(r.collection,r.id); check(!seen.has(key), 'レビューの素材IDが重複しています'); seen.add(key);
    check(Object.hasOwn(REVIEW_LABELS,r.status) && typeof r.favorite === 'boolean' && typeof r.note === 'string' && r.note.length <= 2000, 'レビューの状態・メモが不正です');
    check(typeof r.fingerprint === 'string' && /^[a-f0-9]{64}$/.test(r.fingerprint), '画像の照合情報が不正です');
    check(typeof r.updatedAt === 'string' && Number.isFinite(Date.parse(r.updatedAt)), 'レビュー日時が不正です');
  }
  return {format:REVIEW_FORMAT, version:1, records:data.records.map(r => ({collection:r.collection,id:r.id,status:r.status,favorite:r.favorite,note:r.note,fingerprint:r.fingerprint,updatedAt:r.updatedAt}))};
}
export function mergeReviews(existing, incoming) {
  const a = validateReviews(existing), b = validateReviews(incoming), out = new Map(a.records.map(r=>[reviewKey(r.collection,r.id),r]));
  for (const r of b.records) out.set(reviewKey(r.collection,r.id),r);
  return validateReviews({format:REVIEW_FORMAT,version:1,records:[...out.values()]});
}
export function editorLink(collectionId, tileId, root) {
  check(id(collectionId) && Number.isSafeInteger(tileId) && tileId >= 0, '編集対象が不正です');
  const url = new URL('tileset.html',root); url.searchParams.set('asset',collectionId); url.searchParams.set('tile',String(tileId)); return url.href;
}
