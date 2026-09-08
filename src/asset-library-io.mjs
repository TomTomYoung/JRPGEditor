/** Browser IO is read-only. No GitHub token, remote publisher or gameplay mutation. */
import {assetURL, validateCatalog, normalizeCollection, validateSample, LIMITS} from './asset-library-model.mjs';
export const APP_ROOT = new URL('../',import.meta.url).href;
export async function readJSON(url, signal) {
  const response = await fetch(url,{signal,cache:'no-cache',credentials:'same-origin'});
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${new URL(url).pathname}`);
  if (Number(response.headers.get('content-length')) > LIMITS.jsonBytes) throw new Error('JSONが大きすぎます');
  const text = await response.text();
  if (new TextEncoder().encode(text).byteLength > LIMITS.jsonBytes) throw new Error('JSONが大きすぎます');
  try { return JSON.parse(text); } catch { throw new Error(`JSONを読めません: ${new URL(url).pathname}`); }
}
export async function readImage(url) {
  const image = new Image(); image.decoding='async'; image.src=url;
  await image.decode();
  if (!image.naturalWidth || image.naturalWidth*image.naturalHeight > LIMITS.imagePixels) throw new Error('画像の寸法が不正または大きすぎます');
  return image;
}
export async function readCatalog(signal) {return validateCatalog(await readJSON(new URL('assets/catalog.json',APP_ROOT),signal),APP_ROOT);}
export async function loadCollection(collection, signal) {
  const manifest = await readJSON(assetURL(collection.manifest,APP_ROOT,APP_ROOT),signal);
  // Explicitly registered production metadata is required, not silently replaced with 'approved'.
  const production = collection.production ? await readJSON(assetURL(collection.production,APP_ROOT,APP_ROOT),signal) : null;
  const bundle = normalizeCollection(collection,manifest,{root:APP_ROOT,production});
  bundle.image = bundle.atlasURL ? await readImage(bundle.atlasURL) : null;
  if (bundle.image && (bundle.image.naturalWidth !== manifest.atlas.width || bundle.image.naturalHeight !== manifest.atlas.height)) throw new Error('Manifestとアトラス画像の寸法が一致しません');
  bundle.sample=null; bundle.sampleError='';
  if(collection.sample) {
    try {bundle.sample=validateSample(await readJSON(assetURL(collection.sample,APP_ROOT,APP_ROOT),signal),bundle);}
    catch(error) {if(error.name==='AbortError')throw error;bundle.sampleError=error.message;}
  }
  return bundle;
}
export function tileCanvas(bundle,item) {
  const c=document.createElement('canvas');c.width=item.rect.w;c.height=item.rect.h;
  const r=item.rect;c.getContext('2d').drawImage(bundle.image,r.x,r.y,r.w,r.h,0,0,r.w,r.h);return c;
}
export async function fingerprint(canvas) {
  if(!globalThis.crypto?.subtle)throw new Error('レビューの画像照合にはHTTPSまたはlocalhostが必要です');
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const header=new TextEncoder().encode(`${canvas.width}x${canvas.height}:rgba8:`),bytes=new Uint8Array(header.length+pixels.length);bytes.set(header);bytes.set(pixels,header.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function saveBlob(blob,name) {
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function saveJSON(value,name){saveBlob(new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'}),name);}
export async function saveURL(url,name) {
  const response=await fetch(url,{cache:'no-cache',credentials:'same-origin'});
  if(!response.ok)throw new Error(`保存元の取得に失敗: HTTP ${response.status}`);
  saveBlob(await response.blob(),name);
}
export async function saveCanvas(canvas,name) {
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG書き出しに失敗しました')),'image/png'));
  saveBlob(blob,name);
}
