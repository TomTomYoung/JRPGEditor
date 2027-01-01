import { appendTiles, createTileset, withTileRects } from "./tileset-model.mjs";
import { parseTileset, serializeTileset, validateTileset } from "./tileset-validation.mjs";
import { classifySliceTransparency, sliceImageGrid } from "./tileset-slicer.mjs";
import { packCompact, packRowMajor } from "./tileset-packer.mjs";
import { translateTileRects, moveTileRect, resizeAtlas, assertAtlasSize, swapTileRects, applyAtlasLayout, buildAtlasPixels } from "./tileset-atlas.mjs";
import { drawLine, drawRectangle, flipPixels, floodFill, getPixel, paintPixel, replaceColor, rotatePixels } from "./pixel-editor-core.mjs";
import { removeAnimation, resolveAnimationFrame, upsertAnimation } from "./tileset-animation.mjs";
import { removeAutotile, upsertAutotile } from "./tileset-autotile.mjs";
import { buildSeamPreview } from "./tileset-seam-preview.mjs";
import { indexAtlasSlots, emptyAtlasSlot, emptyAtlasSlotAtPoint, listEmptyAtlasSlots, moveTileToEmptySlot, appendTileAtEmptySlot } from "./tileset-atlas-slots.mjs";

import { TilesetInputError, tilesetInteger, tilesetIntegerList } from "./tileset-input.mjs";
import { TilesetSaveState } from "./tileset-save-state.mjs";
import { deleteUnusedTile, readUsageMaps } from "./tileset-map-refs.mjs";

const $=id=>document.getElementById(id); let manifest=null,atlasImage=null,sliceImage=null,slices=[],selectedId=null,swapFrom=null,dirty=false; const pixelsById=new Map(), selectedIds=new Set();
let usage = null, usageRequest = 0, manifestRequest = 0, manifestReferences = [];
let atlasDrag = null;
let selectedAtlasSlot = null, slotIndexOwner = null, slotIndex = null;
function atlasSlots() {
  if (slotIndexOwner !== manifest) { slotIndex = indexAtlasSlots(manifest); slotIndexOwner = manifest; }
  return slotIndex;
}
function refreshAtlasSlotControls() {
  let index = null, error = "";
  try { if (manifest && $("showEmptySlots").checked) index = atlasSlots(); } catch (failure) { error = failure.message; }
  selectedAtlasSlot = index && selectedAtlasSlot ? emptyAtlasSlot(index, selectedAtlasSlot) : null;
  const ready = !!manifest && manifest.tiles.every(tile => pixelsById.has(tile.id));
  const source = selectedTile(), canPlace = ready && !!selectedAtlasSlot;
  $("moveTileToSlot").disabled = !canPlace || !source;
  $("moveTileToSlot").textContent = selectedIds.size > 1 ? `選択${selectedIds.size}枚をここへ移動` : "選択タイルをここへ移動";
  $("duplicateTileToSlot").disabled = !canPlace || !source;
  $("addBlankAtSlot").disabled = !canPlace;
  $("clearAtlasSlot").disabled = !selectedAtlasSlot;
  let text = error || (index ? `空き枠 ${index.emptyCount}件` : "空き枠を表示すると、未使用の枠をクリックして配置できます。");
  if (index?.emptyCount > 2048) text += "（枠線は先頭2048件。クリックでは全範囲を選択できます）";
  if (selectedAtlasSlot) text += ` / 選択 (${selectedAtlasSlot.rect.x}, ${selectedAtlasSlot.rect.y})` + (source ? ` / 移動・複製元 #${source.id}` : "");
  if (selectedAtlasSlot && selectedIds.size > 1) text += ` / 移動は選択${selectedIds.size}枚（基準 #${source.id}）、複製は基準1枚`;
  if (index && !ready) text += " / 配置にはAtlas画像の読込が必要です";
  $("atlasSlotStatus").textContent = text;
  return index;
}
function drawAtlasSlots(context, zoom) {
  const index = refreshAtlasSlotControls();
  if (!index) return;
  context.save(); context.strokeStyle = "#64748b"; context.setLineDash([3,3]);
  for (const {rect} of listEmptyAtlasSlots(index)) context.strokeRect(rect.x * zoom + .5, rect.y * zoom + .5, rect.w * zoom - 1, rect.h * zoom - 1);
  if (selectedAtlasSlot) {
    const {rect} = selectedAtlasSlot;
    context.strokeStyle = "#fbbf24"; context.setLineDash([]); context.lineWidth = 2;
    context.strokeRect(rect.x * zoom + 1, rect.y * zoom + 1, rect.w * zoom - 2, rect.h * zoom - 2);
  }
  context.restore();
}
let slicePixels = null, sliceRequest = 0;
const selectedSliceIndices = new Set();
const seamPositions = { nw: "左上", n: "上", ne: "右上", w: "左", e: "右", sw: "左下", s: "下", se: "右下" };
let seamNeighbors = Object.fromEntries(Object.keys(seamPositions).map(position => [position, "center"]));
function updateUsage() {
  const tile = selectedTile();
  $("tileUsage").textContent = usage && tile
    ? `選択した${usage.mapCount}マップでの参照: ${usage.counts.get(tile.id) ?? 0}セル`
    : "マップの参照状況は未確認です";
  $("deleteTile").disabled = !tile || !usage || manifest.tiles.length === 1 || (usage.counts.get(tile.id) ?? 0) > 0;
}
function resetUsage() {
  usageRequest++;
  usage = null;
  updateUsage();
}
function message(text,error=false){$("message").textContent=text;$("message").classList.toggle("error",error)}
const saveState = new TilesetSaveState();
const savedPixelStrings = new WeakMap();
function pixelString(pixels) {
  if (!pixels) return null;
  if (!savedPixelStrings.has(pixels)) {
    let value = "";
    for (let i = 0; i < pixels.length; i += 8192) value += String.fromCharCode(...pixels.subarray(i, i + 8192));
    savedPixelStrings.set(pixels, btoa(value));
  }
  return savedPixelStrings.get(pixels);
}
function saveParts() {
  if (!manifest) return { definition: null, pixels: null };
  return { definition: JSON.stringify(manifest), pixels: pixelsById.size === manifest.tiles.length
    ? JSON.stringify([manifest.atlas.width, manifest.atlas.height, manifest.tiles.map(tile => [tile.rect, pixelString(pixelsById.get(tile.id))])]) : null };
}
const numericFields = {
  sliceW: ["1枚の幅", 1, 16384], sliceH: ["1枚の高さ", 1, 16384],
  sliceOffsetX: ["開始位置・横", 0, 16384], sliceOffsetY: ["開始位置・縦", 0, 16384],
  sliceMargin: ["外側の余白", 0, 16384], sliceSpacingX: ["横の隙間", 0, 16384], sliceSpacingY: ["縦の隙間", 0, 16384],
  sliceColumns: ["切り出す横の枚数", 1, 16384, true], sliceRows: ["切り出す縦の枚数", 1, 16384, true],
  packColumns: ["横に並べる数", 1, 16384], compactMaxWidth: ["まとめる幅の上限", 1, 16384],
  atlasWidth: ["部品画像の幅", 1, 16384], atlasHeight: ["部品画像の高さ", 1, 16384],
  rectX: ["画像内の横位置", 0, 16384], rectY: ["画像内の縦位置", 0, 16384],
  selectionMoveX: ["移動X", -16384, 16384], selectionMoveY: ["移動Y", -16384, 16384],
};
const sliceFields = ["sliceW", "sliceH", "sliceOffsetX", "sliceOffsetY", "sliceMargin", "sliceSpacingX", "sliceSpacingY", "sliceColumns", "sliceRows"];
let operationErrorFields = [];
function readInteger(field) {
  const [label, min, max, optional] = numericFields[field];
  return tilesetInteger($(field).value, { field, label, min, max, optional });
}
function checkCanvasSize(width, height, fields) {
  try { assertAtlasSize(width, height); }
  catch { throw new TilesetInputError("画像の幅・高さは1〜16384px、面積は16777216画素以内にしてください。", fields); }
}
function clearOperationError() {
  for (const field of operationErrorFields) $(field)?.removeAttribute("aria-invalid");
  operationErrorFields = []; $("tilesetInputError").hidden = true;
}
function showInputError(error, fields = []) {
  clearOperationError();
  operationErrorFields = error.fields?.length ? error.fields : fields;
  let text = error.message;
  if (text.includes("overlaps")) text = "別の部品と重なる位置です。位置や移動量を変えてください。";
  else if (text.includes("outside atlas bounds")) text = "部品が画像の外へ出ます。位置や移動量を直すか、画像の寸法を広げてください。";
  else if (/maxWidth|compact layout/.test(text)) text = "この幅には部品が入りません。まとめる幅の上限を広げてください。";
  else if (text.includes("exceeds image bounds")) text = "指定した枚数が元画像に収まりません。横・縦の枚数を減らすか、空欄にして自動にしてください。";
  for (const field of operationErrorFields) $(field)?.setAttribute("aria-invalid", "true");
  $("tilesetInputErrorText").textContent = text + " この操作は反映していません。編集中の部品は残しています。";
  $("tilesetInputErrorLinks").replaceChildren(...operationErrorFields.filter(id => $(id)).map(id => {
    const button = document.createElement("button"); button.type = "button";
    button.textContent = (numericFields[id]?.[0] || ({manifestFile:"部品定義JSON",atlasFile:"対応する部品画像PNG",sliceFile:"切り分ける画像",animationFrames:"表示する部品番号",animationDurations:"各絵の表示時間"})[id] || "入力") + "へ移動";
    button.onclick = () => { const field = $(id); for (let node = field.parentElement; node; node = node.parentElement) if (node.tagName === "DETAILS") node.open = true; field.scrollIntoView({block:"center"}); field.focus(); };
    return button;
  }));
  $("tilesetInputError").hidden = false; message(text, true);
}
function setDirty() {
  const parts = saveParts(), changes = saveState.changed(parts);
  dirty = saveState.dirty(parts);
  const pending = pendingDrafts();
  $("dirtyState").textContent = pending.length ? "設定の入力をまだ反映していません" : dirty ? "未保存の変更あり" : "変更なし";
  $("dirtyState").classList.toggle("dirty", dirty || pending.length > 0);
  const status = $("tilesetSaveStatus");
  status.dataset.state = pending.length ? "draft" : dirty ? "dirty" : saveState.last ? "exported" : "opened";
  let text = !manifest ? "まず部品定義JSONと画像PNGを開くか、画像を切り分けて追加してください。"
    : dirty ? `未保存：${[changes.definition && "部品の名前・番号・位置・接続などの定義", changes.pixels && "部品の絵"].filter(Boolean).join("、")}。`
    : "開いた内容・書き出した内容から変更していません。";
  if (manifest && parts.pixels === null) text += " 対応する部品画像PNGが未読込です。";
  text += " 続きを編集するには、定義JSONと部品画像PNGの両方が必要です。「部品セットをZIP保存」でまとめて残せます。";
  if (saveState.last) text += ` 最後にダウンロードを開始：${saveState.last.filename}。保存先でファイルを確認してください。`;
  if (saveState.last?.scope === "chip") text += " この部品だけのPNGではセット全体を再開できません。";
  status.textContent = pending.length ? "入力中の設定がまだ部品セットに反映されていません。設定の反映または取消をしてから保存してください。" : text;
  $("tilesetDraftStatus").hidden = !pending.length;
  $("tilesetDraftText").textContent = pending.length ? `未反映：${pending.map(key => draftGroups[key].label).join("、")}。入力先の反映ボタンを押すか、元に戻してから操作し直してください。` : "";
}
function confirmReplacement(scope) {
  const changes = saveState.changed(saveParts());
  if (!(scope === "pixels" ? changes.pixels : changes.definition || changes.pixels)) return true;
  return confirm(`${scope === "pixels" ? "部品の絵" : "部品セット"}に未保存の変更があります。読み込むと今の内容を置き換えます。\n保存する場合はキャンセルし、「部品セットをZIP保存」を使ってください。\n保存せず置き換える場合はOKを押してください。`);
}
function recordExport(checkpoint, filename, scope) {
  if (saveState.exported(checkpoint, filename, scope)) setDirty();
}
function exportFailed(error) {
  $("tilesetSaveStatus").dataset.state = "error";
  $("tilesetSaveStatus").textContent = `書き出せませんでした。編集内容は残っています。${error.message} 修正後にもう一度保存してください。`;
  message(error.message, true);
}
window.addEventListener("beforeunload", event => { if (saveState.dirty(saveParts()) || pendingDrafts().length) { event.preventDefault(); event.returnValue = ""; } });
function readFile(file,kind="text"){return new Promise((resolve,reject)=>{const r=new FileReader;r.onerror=()=>reject(r.error);r.onload=()=>resolve(r.result);kind==="url"?r.readAsDataURL(file):r.readAsText(file)})}
function loadImage(url){return new Promise((resolve,reject)=>{const image=new Image;image.onload=()=>resolve(image);image.onerror=()=>reject(new Error("画像を読み込めません"));image.src=url})}
function download(blob, name) {
  if (!blob) throw new Error("書き出すファイルを作れませんでした。");
  const a = document.createElement("a"), url = URL.createObjectURL(blob);
  a.href = url; a.download = name; document.body.append(a);
  try { a.click(); } finally { a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
function extract(image,rect){const c=document.createElement("canvas");c.width=rect.w;c.height=rect.h;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(image,rect.x,rect.y,rect.w,rect.h,0,0,rect.w,rect.h);return x.getImageData(0,0,rect.w,rect.h).data}
function refreshPixels(){if(!manifest||!atlasImage)return;pixelsById.clear();for(const tile of manifest.tiles)pixelsById.set(tile.id,extract(atlasImage,tile.rect))}
function atlasSource(){if(!manifest)return null;if(pixelsById.size===manifest.tiles.length){const built=buildAtlasPixels(manifest,pixelsById),c=document.createElement("canvas");c.width=built.width;c.height=built.height;c.getContext("2d").putImageData(new ImageData(built.pixels,built.width,built.height),0,0);return c}return atlasImage}
function drawAtlas(){const c=$("atlasCanvas"),ctx=c.getContext("2d"),z=Number($("atlasZoom").value);if(!manifest){c.width=512;c.height=320;ctx.clearRect(0,0,c.width,c.height);refreshAtlasSlotControls();refreshAtlasSelectionControls();return}refreshAtlasSelectionControls();c.width=Math.max(1,manifest.atlas.width*z);c.height=Math.max(1,manifest.atlas.height*z);ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,c.width,c.height);const source=atlasSource();if(source)ctx.drawImage(source,0,0,c.width,c.height);drawAtlasSlots(ctx,z);ctx.font="12px sans-serif";for(const tile of manifest.tiles){const r=tile.rect;ctx.strokeStyle=tile.id===selectedId?"#38bdf8":selectedIds.has(tile.id)?"#fbbf24":"rgba(255,255,255,.65)";ctx.lineWidth=selectedIds.has(tile.id)?3:1;ctx.strokeRect(r.x*z+.5,r.y*z+.5,r.w*z-1,r.h*z-1);ctx.fillStyle="rgba(0,0,0,.7)";ctx.fillRect(r.x*z,r.y*z,Math.min(r.w*z,120),16);ctx.fillStyle="#fff";ctx.fillText(`#${tile.id} ${tile.name||""}`,r.x*z+3,r.y*z+12)}}
function tileCanvas(tile){const c=document.createElement("canvas");c.width=tile.rect.w;c.height=tile.rect.h;const source=atlasSource();if(source)c.getContext("2d").drawImage(source,tile.rect.x,tile.rect.y,tile.rect.w,tile.rect.h,0,0,c.width,c.height);return c}
function renderLibrary(){const root=$("tileLibrary");root.replaceChildren();if(!manifest)return root.innerHTML='<div class="empty">No tiles</div>';const q=$("tileSearch").value.trim().toLowerCase(),g=$("tileGroup").value;const groups=[...new Set(manifest.tiles.map(t=>t.group).filter(Boolean))].sort();const old=g;$("tileGroup").innerHTML='<option value="">All groups</option>'+groups.map(x=>`<option>${escapeHtml(x)}</option>`).join("");$("tileGroup").value=groups.includes(old)?old:"";for(const tile of manifest.tiles){const hay=[tile.id,tile.name,tile.group,...(tile.tags||[])].join(" ").toLowerCase();if(q&&!hay.includes(q)||g&&tile.group!==g)continue;const b=document.createElement("button");b.className="tile"+(selectedIds.has(tile.id)?" selected":"");b.append(tileCanvas(tile));const s=document.createElement("small");s.textContent=`#${tile.id} ${tile.name||"(unnamed)"}`;b.append(s);b.onclick=event=>selectTile(tile.id,event.ctrlKey||event.metaKey);root.append(b)}if(!root.children.length)root.innerHTML='<div class="empty">No matches</div>'}
function escapeHtml(s){const d=document.createElement("div");d.textContent=s;return d.innerHTML}
function selectTile(id,additive=false,preserveSelection=false){if(!additive&&!preserveSelection)selectedIds.clear();if(additive&&selectedIds.has(id))selectedIds.delete(id);else if(id!==null)selectedIds.add(id);selectedId=selectedIds.has(id)?id:(selectedIds.values().next().value??null);const t=manifest?.tiles.find(x=>x.id===selectedId);$("propertiesEmpty").hidden=!!t;$("propertiesForm").hidden=!t;if(t){$("tileId").value=t.id;$("tileName").value=t.name||"";$("tileTags").value=(t.tags||[]).join(", ");$("tileGroupEdit").value=t.group||"";$("rectX").value=t.rect.x;$("rectY").value=t.rect.y;$("rectDisplay").value=`${t.rect.x}, ${t.rect.y}, ${t.rect.w} × ${t.rect.h}`;$("swapBtn").disabled=manifest.tiles.length<2;}updateUsage();$("arrangeSelected").disabled=selectedIds.size<2;resetChipHistory();renderLibrary();drawAtlas();refreshSeamChoices();renderChipEditor();acceptDraft("properties");setDirty()}
function render(preserveSelection=false){
  if (manifest) {
    $("atlasWidth").value = manifest.atlas.width;
    $("atlasHeight").value = manifest.atlas.height;
  }
  renderLibrary();drawAtlas();renderAnimationList();renderAutotileList();selectTile(selectedId,false,preserveSelection)}
export async function loadManifestFile(file, repositoryPath) {
  if (!file) return false;
  const request = ++manifestRequest;
  const next = parseTileset(await readFile(file));
  if (request !== manifestRequest) return false;
  checkCanvasSize(next.atlas.width, next.atlas.height, ["manifestFile"]);
  if (!manifest && atlasImage && (atlasImage.width !== next.atlas.width || atlasImage.height !== next.atlas.height)) {
    throw new Error("画像の大きさが定義JSONと違います。対応する部品画像PNGを選んでください。");
  }
  if (!requireAppliedDrafts()) return false;
  if (!confirmReplacement("definition")) { message("読込を取り消しました。部品セットは残しています。"); return false; }
  // A new definition always needs its own PNG; the same ID and size do not prove a matching picture.
  if (manifest) { atlasImage = null; pixelsById.clear(); }
  resetUsage();
  $("usageMapFile").value = "";
  manifestReferences = repositoryPath ? [repositoryPath, new URL(repositoryPath, document.baseURI).href] : [];
  if (file.name !== "manifest.json") manifestReferences.push(file.name);
  manifest = next;
  selectedAtlasSlot = null;
  seamNeighbors = Object.fromEntries(Object.keys(seamPositions).map(position => [position, "center"]));
  atlasDrag = null; swapFrom = null;
  $("swapBtn").textContent = "別の部品と位置を交換…";
  selectedIds.clear(); selectedId = manifest.tiles[0]?.id ?? null;
  clearOperationError(); refreshPixels(); saveState.reset(saveParts(), file.name); clearDraftForms(); render(); acceptAllDrafts(); setDirty();
  message(`部品定義を読み込みました：${manifest.tiles.length}枚。次に対応する部品画像PNGを開いてください。`);
  return true;
}
$("manifestFile").onchange = async event => {
  try { await loadManifestFile(event.target.files[0]); } catch (error) { showInputError(error, ["manifestFile"]); }
  finally { event.target.value = ""; }
};
let atlasRequest = 0;
$("atlasFile").onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  const request = ++atlasRequest, owner = saveState.token;
  try {
    const image = await loadImage(await readFile(file, "url"));
    if (request !== atlasRequest || owner !== saveState.token) return;
    if (manifest && (image.width !== manifest.atlas.width || image.height !== manifest.atlas.height)) {
      throw new Error("画像の大きさが定義JSONと一致しません");
    }
    if (!requireAppliedDrafts()) return;
    if (!confirmReplacement("pixels")) { message("画像の読込を取り消しました。編集した絵は残しています。"); return; }
    clearOperationError(); atlasImage = image; refreshPixels();
    saveState.openedPixels(saveParts().pixels); render(); acceptDraft("properties"); setDirty();
    message(`部品画像を読み込みました： ${image.width}×${image.height}`);
  } catch (error) { if (request === atlasRequest && owner === saveState.token) message(error.message, true); }
  finally { event.target.value = ""; }
};
function sliceOptions() {
  return { imageWidth:sliceImage.width, imageHeight:sliceImage.height,
    tileWidth:readInteger("sliceW"), tileHeight:readInteger("sliceH"),
    offsetX:readInteger("sliceOffsetX"), offsetY:readInteger("sliceOffsetY"), margin:readInteger("sliceMargin"),
    spacingX:readInteger("sliceSpacingX"), spacingY:readInteger("sliceSpacingY"),
    columns:readInteger("sliceColumns"), rows:readInteger("sliceRows") };
}
function sliceExcluded(slice) { return $("skipTransparentSlices").checked && slice.transparent; }
function chosenSlices() { return slices.filter(slice => !sliceExcluded(slice) && selectedSliceIndices.has(slice.index)); }
function updateSliceSummary() {
  const excluded = slices.filter(sliceExcluded).length, chosen = chosenSlices().length;
  $("sliceSummary").textContent = `全${slices.length}セル / 透明除外${excluded}セル / 取込予定${chosen}セル`;
  $("importSlices").disabled = chosen === 0;
  $("selectAllSlices").disabled = slices.length === excluded;
}
function drawSlicePreview() {
  const canvas = $("sliceCanvas"), ctx = canvas.getContext("2d"), scale = Math.min(1, 700 / sliceImage.width);
  canvas.width = Math.max(1, sliceImage.width * scale); canvas.height = Math.max(1, sliceImage.height * scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sliceImage, 0, 0, canvas.width, canvas.height);
  ctx.font = "11px sans-serif";
  for (const slice of slices) {
    const { x, y, w, h } = slice.rect, excluded = sliceExcluded(slice);
    ctx.strokeStyle = excluded ? "#64748b" : "#38bdf8";
    ctx.strokeRect(x * scale + .5, y * scale + .5, w * scale - 1, h * scale - 1);
    ctx.fillStyle = excluded ? "#94a3b8" : "#38bdf8";
    ctx.fillText(slice.index, x * scale + 2, y * scale + 11);
  }
}
function renderSliceChoices() {
  $("sliceChecks").replaceChildren(...slices.map(slice => {
    const label = document.createElement("label"), input = document.createElement("input"), excluded = sliceExcluded(slice);
    input.type = "checkbox"; input.dataset.index = slice.index;
    input.disabled = excluded; input.checked = !excluded && selectedSliceIndices.has(slice.index);
    input.onchange = () => {
      if (input.checked) selectedSliceIndices.add(slice.index); else selectedSliceIndices.delete(slice.index);
      updateSliceSummary();
    };
    label.append(input, ` ${slice.index}${excluded ? "（透明・除外）" : slice.transparent ? "（透明）" : ""}`);
    return label;
  }));
  if (sliceImage) drawSlicePreview();
  updateSliceSummary();
}
function clearSlicePreview(text) {
  slices = []; selectedSliceIndices.clear();
  $("sliceChecks").replaceChildren();
  const canvas = $("sliceCanvas"); canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  $("importSlices").disabled = true; $("selectAllSlices").disabled = true;
  $("sliceSummary").textContent = text;
}
function previewSlices() {
  if (!sliceImage) return;
  try {
    const options = sliceOptions(), result = sliceImageGrid(options);
    if (!result.slices.length) throw new TilesetInputError("この幅・高さ・開始位置では部品を1枚も切り出せません。元画像に収まる値へ直してください。", ["sliceW", "sliceH", "sliceOffsetX", "sliceOffsetY", "sliceMargin"]);
    slices = classifySliceTransparency(result.slices, { ...options, pixels: slicePixels });
    selectedSliceIndices.clear(); slices.forEach(slice => selectedSliceIndices.add(slice.index));
    renderSliceChoices();
    clearOperationError(); message(`横${result.columns}枚 × 縦${result.rows}枚を切り出せます。欲しい部分を選んで追加してください。`);
  } catch (error) { clearSlicePreview(error.message); showInputError(error, sliceFields); }
}
$("sliceFile").onchange = async event => {
  const request = ++sliceRequest, file = event.target.files[0];
  sliceImage = slicePixels = null;
  clearSlicePreview(file ? "画像を読み込み中…" : "切り出す画像を選択してください。");
  if (!file) return;
  try {
    const image = await loadImage(await readFile(file, "url"));
    if (request !== sliceRequest) return;
    checkCanvasSize(image.width, image.height, ["sliceFile"]);
    const pixels = extract(image, { x: 0, y: 0, w: image.width, h: image.height });
    sliceImage = image; slicePixels = pixels;
    previewSlices();
  } catch (error) {
    if (request === sliceRequest) { clearSlicePreview(error.message); showInputError(error, ["sliceFile"]); }
  }
};
for (const id of sliceFields) $(id).oninput = previewSlices;
$("skipTransparentSlices").onchange = () => { if (sliceImage && slices.length) renderSliceChoices(); };
$("selectAllSlices").onclick = () => {
  slices.filter(slice => !sliceExcluded(slice)).forEach(slice => selectedSliceIndices.add(slice.index));
  renderSliceChoices();
};
function packEditedTiles(candidate) {
  const layout = packRowMajor(candidate.tiles, {
    tileWidth: candidate.tile_size.width, tileHeight: candidate.tile_size.height,
    columns: readInteger("packColumns"), margin: candidate.atlas.margin, spacing: candidate.atlas.spacing,
  });
  checkCanvasSize(layout.width, layout.height, ["packColumns"]);
  return applyAtlasLayout(candidate, layout);
}
function requireTilePixels() {
  if (manifest && manifest.tiles.some(tile => !pixelsById.has(tile.id))) {
    throw new TilesetInputError("並べ替える前に部品画像PNGを読み込んでください。部品の番号と絵の対応を保つために必要です。", ["atlasFile"]);
  }
}
function newSliceTileset() {
  return createTileset({ tilesetId: "new_tileset", name: "新しい部品セット",
    tileWidth: readInteger("sliceW"), tileHeight: readInteger("sliceH"), atlasWidth: 1, atlasHeight: 1 });
}
function addTilePixels(base, entries, buffers) {
  requireTilePixels();
  const packed = packEditedTiles(appendTiles(base, entries));
  const added = packed.tiles.slice(base.tiles.length);
  // Commit after allocation, pixel extraction and layout validation all succeed.
  manifest = packed;
  added.forEach((tile, i) => pixelsById.set(tile.id, buffers[i]));
  selectedId = added[0].id;
  clearOperationError(); setDirty();
  render();
}
$("importSlices").onclick = () => {
  try {
    const chosen = chosenSlices();
    if (!chosen.length) throw new Error("追加する部分を1つ以上選んでください");
    const base = manifest ?? newSliceTileset();
    const { width: w, height: h } = base.tile_size;
    if (chosen.some(slice => slice.rect.w !== w || slice.rect.h !== h)) throw new Error("切り出す1枚の大きさを、今の部品セットとそろえてください");
    const entries = chosen.map(() => ({ tags: [], group: "", rect: { x: 0, y: 0, w, h } }));
    addTilePixels(base, entries, chosen.map(slice => extract(sliceImage, slice.rect)));
    message(`${chosen.length}枚の部品を追加しました`);
  } catch (error) { showInputError(error, ["packColumns", "sliceW", "sliceH"]); }
};
$("addBlankTile").onclick = () => {
  try {
    const base = manifest ?? newSliceTileset();
    const { width: w, height: h } = base.tile_size;
    checkCanvasSize(w, h, manifest ? ["manifestFile"] : ["sliceW", "sliceH"]);
    addTilePixels(base, [{ name: "空白", tags: [], group: "", rect: { x: 0, y: 0, w, h } }],
      [new Uint8ClampedArray(w * h * 4)]);
    message(`空白の部品を追加しました：番号 ${selectedId}`);
  } catch (error) { showInputError(error, ["packColumns", "sliceW", "sliceH"]); }
};
$("showEmptySlots").onchange = () => { if (!$("showEmptySlots").checked) selectedAtlasSlot = null; drawAtlas(); };
$("clearAtlasSlot").onclick = () => { selectedAtlasSlot = null; drawAtlas(); };
function placeInAtlasSlot(operation) {
  try {
    if (!manifest || !selectedAtlasSlot || !$("showEmptySlots").checked) throw new Error("空き枠を選択してください。");
    requireTilePixels();
    const target = emptyAtlasSlot(atlasSlots(), selectedAtlasSlot);
    if (!target) throw new Error("指定位置は空き枠ではありません。選び直してください。");
    const source = selectedTile();
    if (operation !== "blank" && !source) throw new Error("移動・複製するタイルを選択してください。");
    let next, pixels = null, id;
    if (operation === "move") {
      next = selectedIds.size > 1
        ? translateTileRects(manifest, [...selectedIds], { dx: target.rect.x - source.rect.x, dy: target.rect.y - source.rect.y })
        : moveTileToEmptySlot(manifest, source.id, selectedAtlasSlot);
      id = source.id;
    }
    else {
      const entry = operation === "copy" ? { ...source, name: `${source.name || `tile-${source.id}`} copy` } : { name: "空白", tags: [], group: "" };
      next = appendTileAtEmptySlot(manifest, selectedAtlasSlot, entry);
      id = next.tiles.at(-1).id;
      const { width, height } = next.tile_size;
      pixels = operation === "copy" ? new Uint8ClampedArray(pixelsById.get(source.id)) : new Uint8ClampedArray(width * height * 4);
    }
    // Allocation, occupancy checks and pixel preparation must all succeed before publication.
    manifest = next;
    if (pixels) pixelsById.set(id, pixels);
    selectedId = id; selectedAtlasSlot = null;
    setDirty(); render(operation === "move");
    message(operation === "move" ? `選択${selectedIds.size}枚を空き枠へ移動しました（基準 #${id}）` : `空き枠にタイル #${id} を追加しました`);
  } catch (error) { message(error.message, true); }
}
$("moveTileToSlot").onclick = () => placeInAtlasSlot("move");
$("duplicateTileToSlot").onclick = () => placeInAtlasSlot("copy");
$("addBlankAtSlot").onclick = () => placeInAtlasSlot("blank");
$("repackBtn").onclick = () => {
  try {
    if (!manifest) throw new Error("先に部品定義JSONを読み込んでください");
    requireTilePixels();
    manifest = packEditedTiles(manifest); setDirty(); render(); clearOperationError();
    message("左上から並べ直しました。部品番号と絵は変わりません。");
  } catch (error) { showInputError(error, ["packColumns"]); }
};
$("compactBtn").onclick = () => {
  try {
    if (!manifest) throw new Error("先に部品定義JSONを読み込んでください");
    requireTilePixels();
    const layout = packCompact(manifest.tiles, {tileWidth:manifest.tile_size.width,tileHeight:manifest.tile_size.height,margin:manifest.atlas.margin,spacing:manifest.atlas.spacing,maxWidth:readInteger("compactMaxWidth"),powerOfTwo:$("compactPowerOfTwo").checked});
    checkCanvasSize(layout.width, layout.height, ["compactMaxWidth"]);
    manifest = applyAtlasLayout(manifest, layout, {packing:"compact"}); setDirty(); render(); clearOperationError();
    message("隙間を詰めて並べました。部品番号と絵は変わりません。");
  } catch (error) { showInputError(error, ["compactMaxWidth"]); }
};
$("swapBtn").onclick = () => {
  try {
    requireTilePixels();
    if (swapFrom === null) { swapFrom = selectedId; $("swapBtn").textContent = `部品 #${swapFrom} の交換先を選んでください`; message("交換する相手の部品を選び、もう一度「位置を交換」を押してください"); return; }
    if (selectedId === swapFrom) throw new Error("交換する相手の部品を選んでください");
    manifest = swapTileRects(manifest, swapFrom, selectedId); swapFrom = null;
    $("swapBtn").textContent = "別の部品と位置を交換…"; setDirty(); render(); clearOperationError(); message("2枚の部品の位置を交換しました。部品番号と絵は変わりません。");
  } catch (error) { showInputError(error); }
};
$("applyProperties").onclick = () => {
  try {
    const i = manifest.tiles.findIndex(tile => tile.id === selectedId), old = manifest.tiles[i];
    const x = readInteger("rectX"), y = readInteger("rectY");
    if (x !== old.rect.x || y !== old.rect.y) requireTilePixels();
    const updated = structuredClone(manifest);
    updated.tiles[i] = {...updated.tiles[i], name:$("tileName").value, tags:$("tileTags").value.split(",").map(x=>x.trim()).filter(Boolean), group:$("tileGroupEdit").value};
    manifest = moveTileRect(updated, selectedId, {x,y}); setDirty(); render(); clearOperationError();
    message(`部品 #${old.id} の設定を変更しました。番号と絵は変わりません。`);
  } catch (error) { showInputError(error, ["rectX", "rectY"]); }
};

const atlasCanvas = $("atlasCanvas");
function atlasPoint(event) {
  const bounds = atlasCanvas.getBoundingClientRect();
  const zoom = Number($("atlasZoom").value);
  return { x: Math.floor((event.clientX - bounds.left) / zoom), y: Math.floor((event.clientY - bounds.top) / zoom) };
}
atlasCanvas.onpointerdown = event => {
  if (!manifest || event.button !== 0 || atlasDrag || !requireAppliedDrafts()) return;
  const start = atlasPoint(event);
  const tile = manifest.tiles.find(({ rect }) => start.x >= rect.x && start.x < rect.x + rect.w &&
    start.y >= rect.y && start.y < rect.y + rect.h);
  if (!tile) {
    if ($("showEmptySlots").checked) {
      try { selectedAtlasSlot = emptyAtlasSlotAtPoint(atlasSlots(), start); drawAtlas(); }
      catch (error) { message(error.message, true); }
    }
    return;
  }
  const additive = event.ctrlKey || event.metaKey;
  selectTile(tile.id, additive, !additive && selectedIds.has(tile.id));
  if (!additive) {
    const preview = document.createElement("canvas");
    preview.width = atlasCanvas.width; preview.height = atlasCanvas.height;
    preview.getContext("2d").drawImage(atlasCanvas, 0, 0);
    atlasDrag = { ids: [...selectedIds], rects: manifest.tiles.filter(item => selectedIds.has(item.id)).map(item => item.rect),
      start, preview, owner: manifest, pointerId: event.pointerId };
    atlasCanvas.setPointerCapture(event.pointerId);
  }
};
function dragTarget(event) {
  const point = atlasPoint(event), drag = atlasDrag;
  return { dx: point.x - drag.start.x, dy: point.y - drag.start.y };
}
atlasCanvas.onpointermove = event => {
  if (atlasDrag?.pointerId !== event.pointerId || atlasDrag.owner !== manifest) return;
  const { dx, dy } = dragTarget(event), zoom = Number($("atlasZoom").value);
  const ctx = atlasCanvas.getContext("2d");
  ctx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
  ctx.drawImage(atlasDrag.preview, 0, 0);
  ctx.save();
  ctx.strokeStyle = "#fbbf24";
  ctx.setLineDash([4, 3]);
  for (const rect of atlasDrag.rects) {
    ctx.strokeRect((rect.x + dx) * zoom + 0.5, (rect.y + dy) * zoom + 0.5, rect.w * zoom - 1, rect.h * zoom - 1);
  }
  ctx.restore();
};
atlasCanvas.onpointerup = event => {
  if (atlasDrag?.pointerId !== event.pointerId) return;
  const drag = atlasDrag, target = dragTarget(event);
  atlasDrag = null;
  try {
    if (drag.owner !== manifest || (!target.dx && !target.dy)) return;
    requireTilePixels();
    manifest = translateTileRects(manifest, drag.ids, target);
    setDirty();
    render(true);
    message(`選択${drag.ids.length}枚を移動しました (${target.dx}, ${target.dy}) px`);
  } catch (error) { message(error.message, true); }
  finally { drawAtlas(); }
};
function cancelAtlasDrag() {
  const drag = atlasDrag;
  if (!drag) return;
  atlasDrag = null;
  if (atlasCanvas.hasPointerCapture(drag.pointerId)) atlasCanvas.releasePointerCapture(drag.pointerId);
  drawAtlas();
}
atlasCanvas.onlostpointercapture = atlasCanvas.onpointercancel = event => {
  if (atlasDrag?.pointerId === event.pointerId) cancelAtlasDrag();
};
window.addEventListener("keydown", event => {
  if (event.key === "Escape" && atlasDrag) { event.preventDefault(); cancelAtlasDrag(); }
});
function refreshAtlasSelectionControls() {
  const count = selectedIds.size, ready = !!manifest && manifest.tiles.every(tile => pixelsById.has(tile.id));
  $("moveSelectedTiles").disabled = !count || !ready;
  $("clearTileSelection").disabled = !count;
  $("atlasSelectionStatus").textContent = `選択 ${count}枚` + (count ? ` / 現在 #${selectedId}` : "") +
    (manifest && !ready ? " / 移動にはAtlas画像の読込が必要です" : "");
}
$("clearTileSelection").onclick = () => { cancelAtlasDrag(); selectTile(null); };
$("moveSelectedTiles").onclick = () => {
  try {
    if (!manifest) throw new Error("先に部品定義JSONを読み込んでください");
    requireTilePixels();
    const dx = readInteger("selectionMoveX"), dy = readInteger("selectionMoveY");
    const next = translateTileRects(manifest, [...selectedIds], { dx, dy });
    if (!dx && !dy) { clearOperationError(); message("移動量は0です。"); return; }
    manifest = next;
    clearOperationError(); setDirty(); render(true);
    message(`選択${selectedIds.size}枚を移動しました (${dx}, ${dy}) px`);
  } catch (error) { showInputError(error, ["selectionMoveX", "selectionMoveY"]); }
};
function changeAtlasSize(operation) {
  try {
    if (!manifest) throw new Error("先に部品定義JSONを読み込んでください");
    requireTilePixels();
    let { width, height, spacing } = manifest.atlas;
    if (operation === "column") width += manifest.tile_size.width + spacing;
    else if (operation === "row") height += manifest.tile_size.height + spacing;
    else { width = readInteger("atlasWidth"); height = readInteger("atlasHeight"); }
    checkCanvasSize(width, height, ["atlasWidth", "atlasHeight"]);
    manifest = resizeAtlas(manifest, width, height);
    clearOperationError(); setDirty();
    render();
    message(`Atlas: ${width} × ${height} px`);
  } catch (error) { showInputError(error, ["atlasWidth", "atlasHeight"]); }
}
$("resizeAtlas").onclick = () => changeAtlasSize("resize");
$("appendColumn").onclick = () => changeAtlasSize("column");
$("appendRow").onclick = () => changeAtlasSize("row");
$("arrangeSelected").onclick = () => {
  try {
    requireTilePixels();
    const ids = [...selectedIds].sort((a,b)=>a-b), rects = manifest.tiles.filter(tile=>selectedIds.has(tile.id)).map(tile=>tile.rect).sort((a,b)=>a.y-b.y||a.x-b.x), byId = new Map(ids.map((id,index)=>[id,rects[index]]));
    manifest = withTileRects(manifest, byId); setDirty(); render(); clearOperationError(); message(`選んだ${ids.length}枚を部品番号順に並べました。絵は部品番号について移動します。`);
  } catch (error) { showInputError(error); }
};

$("atlasZoom").oninput=drawAtlas;$("tileSearch").oninput=renderLibrary;$("tileGroup").onchange=renderLibrary;
$("exportManifest").onclick = () => {
  try {
    if (!requireAppliedDrafts()) return;
    const json = serializeTileset(manifest), checkpoint = saveState.capture(saveParts());
    const filename = `${manifest.tileset_id}.manifest.json`;
    download(new Blob([json], { type: "application/json" }), filename);
    recordExport(checkpoint, filename, "definition");
    message("定義JSONのダウンロードを開始しました。絵は部品画像PNGにも保存してください。");
  } catch (error) { exportFailed(error); }
};
function canvasPngBytes(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob) { reject(new Error("PNG画像への変換に失敗しました")); return; }
    blob.arrayBuffer().then(buffer => resolve(new Uint8Array(buffer)), reject);
  }, "image/png"));
}
function captureTilesetExport() {
  if (!manifest) throw new Error("先に部品セットを開くか作成してください");
  const errors = validateTileset(manifest); if (errors.length) throw new Error(errors.join("\n"));
  requireTilePixels();
  const source = atlasSource(); if (!source) throw new Error("部品画像PNGを開くか、画像から部品を切り出してください");
  return { definition: structuredClone(manifest), atlas: source,
    checkpoint: saveState.capture(saveParts()),
    pixels: new Map([...pixelsById].map(([id, pixels]) => [id, new Uint8ClampedArray(pixels)])) };
}
$("exportAtlas").onclick = async () => {
  try {
    if (!requireAppliedDrafts()) return;
    const shot = captureTilesetExport(), filename = shot.definition.atlas.image.split("/").pop() || "atlas.png";
    const png = await canvasPngBytes(shot.atlas);
    download(new Blob([png], { type: "image/png" }), filename);
    recordExport(shot.checkpoint, filename, "pixels");
    message("部品画像PNGのダウンロードを開始しました。番号や位置は定義JSONにも保存してください。");
  } catch (error) { exportFailed(error); }
};
if (window !== window.parent) window.studioTool = {
  async tiles() {
    if (!requireAppliedDrafts()) throw new Error("部品の編集中の設定を反映してください。");
    const shot = captureTilesetExport();
    return { definition: shot.definition, png: await canvasPngBytes(shot.atlas) };
  }
};
$("exportBundle").onclick = async () => {
  try {
    // Capture metadata and every pixel before the first asynchronous PNG conversion.
    if (!requireAppliedDrafts()) return;
    const shot = captureTilesetExport(), chips = [];
    for (const tile of shot.definition.tiles) {
      const canvas = document.createElement("canvas"); canvas.width = tile.rect.w; canvas.height = tile.rect.h;
      canvas.getContext("2d").putImageData(new ImageData(shot.pixels.get(tile.id), tile.rect.w, tile.rect.h), 0, 0);
      chips.push({ id: tile.id, png: await canvasPngBytes(canvas) });
    }
    const { buildTilesetBundle } = await import("./tileset-io.mjs");
    const zip = buildTilesetBundle(shot.definition, await canvasPngBytes(shot.atlas), chips);
    const filename = `${shot.definition.tileset_id}.zip`;
    download(new Blob([zip], { type: "application/zip" }), filename);
    recordExport(shot.checkpoint, filename, "bundle");
    message("部品セットのダウンロードを開始しました。ZIPを展開し、manifest.json → 部品画像PNGの順に開くと再開できます。");
  } catch (error) { exportFailed(error); }
};

let chipHistory = [], chipFuture = [], chipDragStart = null, chipLastPoint = null, chipDragging = false, chipSelection = null, chipClipboard = null;
const chipCanvas = $("chipCanvas"), chipContext = chipCanvas.getContext("2d");

function selectedTile() { return manifest?.tiles.find(tile => tile.id === selectedId) ?? null; }
function selectedPixels() { return selectedId === null ? null : pixelsById.get(selectedId) ?? null; }
function resetChipHistory() { chipHistory = []; chipFuture = []; chipSelection = null; updateChipHistoryButtons(); }
function updateChipHistoryButtons() { $("chipUndo").disabled = !chipHistory.length; $("chipRedo").disabled = !chipFuture.length; }
function pushChipHistory() { const pixels = selectedPixels(); if (!pixels) return; chipHistory.push(new Uint8ClampedArray(pixels)); if (chipHistory.length > 100) chipHistory.shift(); chipFuture = []; updateChipHistoryButtons(); }
function rgbaFromInput() { const hex = $("chipColor").value; return [Number.parseInt(hex.slice(1,3),16), Number.parseInt(hex.slice(3,5),16), Number.parseInt(hex.slice(5,7),16), 255]; }
function colorHex(rgba) { return `#${rgba.slice(0,3).map(value => value.toString(16).padStart(2,"0")).join("")}`; }
function commitChipPixels(pixels) { pixelsById.set(selectedId, pixels); setDirty(); renderChipEditor(); drawAtlas(); renderLibrary(); }
function chipPoint(event) { const tile = selectedTile(), rect = chipCanvas.getBoundingClientRect(); return { x: Math.max(0, Math.min(tile.rect.w - 1, Math.floor((event.clientX - rect.left) / rect.width * tile.rect.w))), y: Math.max(0, Math.min(tile.rect.h - 1, Math.floor((event.clientY - rect.top) / rect.height * tile.rect.h))) }; }
function renderChipEditor() {
  drawSeamPreview();
  const tile = selectedTile(), pixels = selectedPixels(), zoom = Number($("chipZoom").value);
  if (!tile || !pixels) { chipCanvas.width = 192; chipCanvas.height = 192; chipContext.clearRect(0,0,192,192); $("chipPalette").replaceChildren(); return; }
  chipCanvas.width = tile.rect.w * zoom; chipCanvas.height = tile.rect.h * zoom;
  const source = document.createElement("canvas"); source.width = tile.rect.w; source.height = tile.rect.h;
  source.getContext("2d").putImageData(new ImageData(pixels, tile.rect.w, tile.rect.h), 0, 0);
  chipContext.imageSmoothingEnabled = false; chipContext.drawImage(source, 0, 0, chipCanvas.width, chipCanvas.height);
  chipContext.strokeStyle = "rgba(148,163,184,.35)"; chipContext.lineWidth = 1;
  chipContext.beginPath(); for (let x=0;x<=tile.rect.w;x++){chipContext.moveTo(x*zoom+.5,0);chipContext.lineTo(x*zoom+.5,chipCanvas.height)} for(let y=0;y<=tile.rect.h;y++){chipContext.moveTo(0,y*zoom+.5);chipContext.lineTo(chipCanvas.width,y*zoom+.5)} chipContext.stroke();
  if(chipSelection){chipContext.strokeStyle="#fbbf24";chipContext.lineWidth=2;chipContext.setLineDash([4,3]);chipContext.strokeRect(chipSelection.x*zoom+1,chipSelection.y*zoom+1,chipSelection.w*zoom-2,chipSelection.h*zoom-2);chipContext.setLineDash([])}
  const repeat = $("chipRepeatCanvas"), repeatContext = repeat.getContext("2d"); repeatContext.imageSmoothingEnabled = false; repeatContext.clearRect(0,0,repeat.width,repeat.height);
  const size = Math.min(repeat.width/3, repeat.height/3); for(let y=0;y<3;y++)for(let x=0;x<3;x++)repeatContext.drawImage(source,x*size,y*size,size,size);
  const colors = new Map(); for(let i=0;i<pixels.length;i+=4){if(!pixels[i+3])continue;const rgba=[...pixels.subarray(i,i+4)],key=rgba.join(",");colors.set(key,rgba)}
  $("chipPalette").replaceChildren(...[...colors.values()].slice(0,32).map(rgba=>{const button=document.createElement("button");button.title=rgba.join(", ");button.style.cssText=`background:${colorHex(rgba)};width:28px;height:28px;padding:0`;button.onclick=()=>{$("chipColor").value=colorHex(rgba)};return button}));
}
function refreshSeamChoices() {
  const tile = selectedTile(), tiles = manifest?.tiles ?? [];
  $("seamCenter").textContent = tile ? `中央 #${tile.id}${tile.name ? " " + tile.name : ""}` : "タイル未選択";
  for (const position of Object.keys(seamPositions)) {
    const select = $("seam" + position.toUpperCase()), choice = seamNeighbors[position];
    const options = [new Option("中央と同じ", "center"), new Option("空白", "blank"),
      ...tiles.map(tile => new Option(`#${tile.id}${tile.name ? " " + tile.name : ""}`, String(tile.id)))];
    if (typeof choice === "number" && !tiles.some(tile => tile.id === choice)) options.push(new Option(`#${choice}（削除済み）`, String(choice)));
    select.replaceChildren(...options); select.value = choice === null ? "blank" : String(choice);
    select.disabled = !tile;
  }
  $("resetSeamNeighbors").disabled = !tile;
}
function drawSeamPreview() {
  if (!$("seamPanel").open) return;
  const canvas = $("seamCanvas"), tile = selectedTile(), zoom = Number($("seamZoom").value);
  $("seamZoomValue").textContent = `${zoom}×`;
  if (!tile) { canvas.width = canvas.height = 1; $("seamStatus").textContent = "タイルと画像を読み込んでください。"; return; }
  try {
    const preview = buildSeamPreview({ tileWidth: tile.rect.w, tileHeight: tile.rect.h,
      centerId: tile.id, neighbors: seamNeighbors, pixelsById });
    assertAtlasSize(preview.width * zoom, preview.height * zoom);
    canvas.width = preview.width * zoom; canvas.height = preview.height * zoom;
    const source = document.createElement("canvas"); source.width = preview.width; source.height = preview.height;
    source.getContext("2d").putImageData(new ImageData(preview.pixels, preview.width, preview.height), 0, 0);
    const context = canvas.getContext("2d"); context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    if ($("seamGrid").checked) {
      context.strokeStyle = "#fbbf24"; context.lineWidth = 1; context.beginPath();
      for (let i = 1; i < 3; i++) {
        context.moveTo(i * tile.rect.w * zoom + .5, 0); context.lineTo(i * tile.rect.w * zoom + .5, canvas.height);
        context.moveTo(0, i * tile.rect.h * zoom + .5); context.lineTo(canvas.width, i * tile.rect.h * zoom + .5);
      }
      context.stroke();
    }
    $("seamStatus").textContent = preview.missing.length
      ? "画像なし: " + preview.missing.map(({position,id}) => `${position === "center" ? "中央" : seamPositions[position]} #${id}`).join(" / ")
      : `中央 #${tile.id} / ${tile.rect.w} × ${tile.rect.h}px / ${zoom}倍`;
  } catch (error) { canvas.width = canvas.height = 1; $("seamStatus").textContent = `表示できません: ${error.message}`; }
}
for (const position of Object.keys(seamPositions)) {
  $("seam" + position.toUpperCase()).onchange = event => {
    const value = event.target.value;
    seamNeighbors[position] = value === "center" ? "center" : value === "blank" ? null : Number(value);
    drawSeamPreview();
  };
}
$("seamZoom").oninput = drawSeamPreview;
$("seamPanel").ontoggle = drawSeamPreview;
$("seamGrid").onchange = drawSeamPreview;
$("resetSeamNeighbors").onclick = () => {
  seamNeighbors = Object.fromEntries(Object.keys(seamPositions).map(position => [position, "center"]));
  refreshSeamChoices(); drawSeamPreview();
};
refreshSeamChoices();
function applyChipTool(from, to, tool) { const tile=selectedTile(), pixels=selectedPixels(), color=tool==="eraser"?[0,0,0,0]:rgbaFromInput(); if(!tile||!pixels)return pixels; if(tool==="pen"||tool==="eraser")return drawLine(pixels,tile.rect.w,tile.rect.h,from,to,color); if(tool==="line")return drawLine(pixels,tile.rect.w,tile.rect.h,from,to,color); if(tool==="rectangle")return drawRectangle(pixels,tile.rect.w,tile.rect.h,from,to,color); return pixels; }
chipCanvas.addEventListener("mousedown", event => { if(event.button!==0||!selectedPixels())return; const point=chipPoint(event),tool=$("chipTool").value; if(tool==="picker"){const rgba=getPixel(selectedPixels(),selectedTile().rect.w,selectedTile().rect.h,point.x,point.y);if(rgba)$("chipColor").value=colorHex(rgba);return} pushChipHistory(); chipDragStart=chipLastPoint=point; if(tool==="fill"){commitChipPixels(floodFill(selectedPixels(),selectedTile().rect.w,selectedTile().rect.h,point.x,point.y,rgbaFromInput()));return} chipDragging=true; if(tool==="pen"||tool==="eraser")commitChipPixels(applyChipTool(point,point,tool)); });
chipCanvas.addEventListener("mousemove", event => { if(!selectedTile())return; const point=chipPoint(event); $("chipPoint").textContent=`(${point.x}, ${point.y})`; if(!chipDragging)return; const tool=$("chipTool").value;if(tool==="pen"||tool==="eraser"){commitChipPixels(applyChipTool(chipLastPoint,point,tool));chipLastPoint=point} });
window.addEventListener("mouseup", event => { if(!chipDragging||!selectedTile())return; const tool=$("chipTool").value,point=chipPoint(event);chipDragging=false;if(tool==="line"||tool==="rectangle")commitChipPixels(applyChipTool(chipDragStart,point,tool));if(tool==="select"){chipSelection={x:Math.min(chipDragStart.x,point.x),y:Math.min(chipDragStart.y,point.y),w:Math.abs(point.x-chipDragStart.x)+1,h:Math.abs(point.y-chipDragStart.y)+1};chipHistory.pop();updateChipHistoryButtons();renderChipEditor()} });
$("chipZoom").oninput=renderChipEditor;
$("chipUndo").onclick=()=>{const previous=chipHistory.pop();if(!previous)return;chipFuture.push(new Uint8ClampedArray(selectedPixels()));commitChipPixels(previous);updateChipHistoryButtons()};
$("chipRedo").onclick=()=>{const next=chipFuture.pop();if(!next)return;chipHistory.push(new Uint8ClampedArray(selectedPixels()));commitChipPixels(next);updateChipHistoryButtons()};
$("chipFlipH").onclick=()=>{const tile=selectedTile();if(!tile||!selectedPixels())return;pushChipHistory();commitChipPixels(flipPixels(selectedPixels(),tile.rect.w,tile.rect.h,"horizontal"))};
$("chipFlipV").onclick=()=>{const tile=selectedTile();if(!tile||!selectedPixels())return;pushChipHistory();commitChipPixels(flipPixels(selectedPixels(),tile.rect.w,tile.rect.h,"vertical"))};
$("chipRotateCW").onclick=()=>{const tile=selectedTile();if(!tile||!selectedPixels())return;if(tile.rect.w!==tile.rect.h){message("Non-square tiles cannot rotate without changing the manifest tile size",true);return}pushChipHistory();commitChipPixels(rotatePixels(selectedPixels(),tile.rect.w,tile.rect.h,true).pixels)};
$("chipTransparent").onclick=()=>{const tile=selectedTile();if(!tile||!selectedPixels())return;pushChipHistory();const from=rgbaFromInput();commitChipPixels(replaceColor(selectedPixels(),tile.rect.w,tile.rect.h,from,[from[0],from[1],from[2],0]))};
$("chipCopy").onclick=()=>{const tile=selectedTile(),pixels=selectedPixels();if(!tile||!pixels||!chipSelection){message("先にコピーする範囲を選んでください",true);return}const {x,y,w,h}=chipSelection,data=new Uint8ClampedArray(w*h*4);for(let row=0;row<h;row++)for(let column=0;column<w;column++)data.set(getPixel(pixels,tile.rect.w,tile.rect.h,x+column,y+row),(row*w+column)*4);chipClipboard={w,h,data};$("chipPaste").disabled=false;message(`${w}×${h}ドットをコピーしました`)};
$("chipPaste").onclick=()=>{const tile=selectedTile();if(!tile||!selectedPixels()||!chipClipboard)return;pushChipHistory();let output=new Uint8ClampedArray(selectedPixels()),origin=chipSelection??{x:0,y:0};for(let y=0;y<chipClipboard.h;y++)for(let x=0;x<chipClipboard.w;x++){const offset=(y*chipClipboard.w+x)*4;output=paintPixel(output,tile.rect.w,tile.rect.h,origin.x+x,origin.y+y,[...chipClipboard.data.subarray(offset,offset+4)])}commitChipPixels(output)};
$("chipSelectionCancel").onclick=()=>{chipSelection=null;renderChipEditor()};

$("usageMapFile").onchange = async event => {
  resetUsage();
  const request = usageRequest;
  try {
    if (!manifest) throw new Error("先に部品定義JSONを読み込んでください");
    const files = Array.from(event.target.files);
    const maps = await Promise.all(files.map(async file => JSON.parse(await readFile(file))));
    if (request !== usageRequest) return;
    usage = readUsageMaps(maps, manifest, manifestReferences);
    updateUsage();
    message(`参照確認済み: ${files.map(file => file.name).join(", ")}`);
  } catch (error) {
    if (request === usageRequest) message(error.message, true);
  }
};
$("duplicateTile").onclick = () => {
  try {
    const tile = selectedTile(), pixels = selectedPixels();
    if (!tile || !pixels) throw new Error("画像のある部品を選んでください");
    addTilePixels(manifest, [{ ...tile, name: `${tile.name || `tile-${tile.id}`} copy` }], [new Uint8ClampedArray(pixels)]);
    message(`部品番号 ${selectedId} として複製しました`);
  } catch (error) { message(error.message, true); }
};
$("deleteTile").onclick = () => {
  try {
    const id = selectedId;
    const candidate = deleteUnusedTile(manifest, id, usage);
    requireTilePixels();
    const packed = packEditedTiles(candidate);
    manifest = packed;
    pixelsById.delete(id);
    selectedId = packed.tiles[0].id;
    clearOperationError(); setDirty();
    render();
    message(`未使用の部品番号 ${id} を削除しました（確認対象 ${usage.mapCount}マップ）`);
  } catch (error) { showInputError(error, ["packColumns"]); }
};
$("exportTile").onclick = async () => {
  try {
    if (!requireAppliedDrafts()) return;
    const tile = selectedTile(), pixels = selectedPixels(); if (!tile || !pixels) throw new Error("画像のある部品を選んでください");
    const canvas = document.createElement("canvas"); canvas.width = tile.rect.w; canvas.height = tile.rect.h;
    canvas.getContext("2d").putImageData(new ImageData(pixels, tile.rect.w, tile.rect.h), 0, 0);
    const checkpoint = saveState.capture(saveParts()), filename = `${manifest.tileset_id}-${tile.id}.png`;
    download(new Blob([await canvasPngBytes(canvas)], { type: "image/png" }), filename);
    recordExport(checkpoint, filename, "chip");
    message("選んだ部品だけのPNGです。セット全体はZIPで保存してください。");
  } catch (error) { exportFailed(error); }
};


let animationPlaying=false, animationStarted=0, animationRequest=0;
function csvIntegers(field, label, min) { return tilesetIntegerList($(field).value, {field, label, min}); }
function renderAnimationList(){const list=$("animationList");list.replaceChildren(...(manifest?.animations||[]).map(animation=>new Option(`${animation.id} · ${animation.frames.length} frames`,animation.id)))}
function selectedAnimation(){return manifest?.animations.find(animation=>animation.id===$("animationList").value)??null}
$("animationList").onchange=()=>{const animation=selectedAnimation();if(!animation)return;$("animationId").value=animation.id;$("animationFrames").value=animation.frames.join(", ");$("animationDurations").value=animation.durations_ms.join(", ");$("animationLoop").checked=animation.loop;drawAnimationPreview(animation.frames[0])};
$("saveAnimation").onclick=()=>{try{if(!manifest)throw new Error("先に部品定義JSONを読み込んでください");const animation={id:$("animationId").value.trim(),frames:csvIntegers("animationFrames","表示する部品番号",0),durations_ms:csvIntegers("animationDurations","各絵の表示時間",1),loop:$("animationLoop").checked};manifest.animations=upsertAnimation(manifest.animations,animation,new Set(manifest.tiles.map(tile=>tile.id)));clearOperationError();setDirty();renderAnimationList();$("animationList").value=animation.id;message(`アニメーション ${animation.id} を編集中のセットに反映しました`)}catch(error){showInputError(error,["animationFrames","animationDurations"])}};
$("deleteAnimation").onclick=()=>{try{const animation=selectedAnimation();if(!animation)throw new Error("アニメーションを選んでください");manifest.animations=removeAnimation(manifest.animations,animation.id);animationPlaying=false;cancelAnimationFrame(animationRequest);setDirty();renderAnimationList();drawAnimationPreview(null);message(`アニメーション ${animation.id} を削除しました`)}catch(error){message(error.message,true)}};
function drawAnimationPreview(tileId){const canvas=$("animationPreview"),context=canvas.getContext("2d");context.clearRect(0,0,canvas.width,canvas.height);if(tileId===null)return;const tile=manifest?.tiles.find(item=>item.id===tileId),source=atlasSource();if(!tile||!source)return;context.imageSmoothingEnabled=false;context.drawImage(source,tile.rect.x,tile.rect.y,tile.rect.w,tile.rect.h,0,0,canvas.width,canvas.height)}
function animationTick(now){if(!animationPlaying)return;const animation=selectedAnimation();if(!animation){animationPlaying=false;return}drawAnimationPreview(resolveAnimationFrame(animation,now-animationStarted));animationRequest=requestAnimationFrame(animationTick)}
$("playAnimation").onclick=()=>{try{const animation=selectedAnimation();if(!animation)throw new Error("アニメーションを選んでください");animationPlaying=!animationPlaying;$("playAnimation").textContent=animationPlaying?"一時停止":"再生する";if(animationPlaying){animationStarted=performance.now();animationRequest=requestAnimationFrame(animationTick)}else cancelAnimationFrame(animationRequest)}catch(error){message(error.message,true)}};

function renderAutotileList(){const list=$("autotileList");list.replaceChildren(...(manifest?.autotiles||[]).map(rule=>new Option(`${rule.id} · ${Object.keys(rule.members).length} masks`,rule.id)))}
function selectedAutotile(){return manifest?.autotiles.find(rule=>rule.id===$("autotileList").value)??null}
$("autotileList").onchange=()=>{const rule=selectedAutotile();if(!rule)return;$("autotileId").value=rule.id;$("autotileMembers").value=JSON.stringify(rule.members,null,2)};
$("saveAutotile").onclick=()=>{try{if(!manifest)throw new Error("先に部品定義JSONを読み込んでください");const rule={id:$("autotileId").value.trim(),mode:"bitmask-4",members:JSON.parse($("autotileMembers").value)};manifest.autotiles=upsertAutotile(manifest.autotiles,rule,new Set(manifest.tiles.map(tile=>tile.id)));setDirty();renderAutotileList();$("autotileList").value=rule.id;message(`接続ルール ${rule.id} を編集中のセットに反映しました`)}catch(error){message(error.message,true)}};
$("deleteAutotile").onclick=()=>{try{const rule=selectedAutotile();if(!rule)throw new Error("接続ルールを選んでください");manifest.autotiles=removeAutotile(manifest.autotiles,rule.id);setDirty();renderAutotileList();message(`接続ルール ${rule.id} を削除しました`)}catch(error){message(error.message,true)}};

// Inputs awaiting their explicit Apply button are not part of a saved tileset.
const draftGroups = {
  properties: { label: "部品の名前・位置", ids: ["tileName", "tileTags", "tileGroupEdit", "rectX", "rectY"], apply: "applyProperties" },
  animation: { label: "アニメーション", ids: ["animationId", "animationFrames", "animationDurations", "animationLoop"], apply: "saveAnimation", list: "animationList" },
  autotile: { label: "接続ルール", ids: ["autotileId", "autotileMembers"], apply: "saveAutotile", list: "autotileList" },
};
const draftBaseline = new Map();
function draftValues(key) { return draftGroups[key].ids.map(id => $(id).type === "checkbox" ? $(id).checked : $(id).value); }
function pendingDrafts() { return Object.keys(draftGroups).filter(key => draftBaseline.has(key) && JSON.stringify(draftValues(key)) !== JSON.stringify(draftBaseline.get(key))); }
function acceptDraft(key) { draftBaseline.set(key, draftValues(key)); }
function acceptAllDrafts() { Object.keys(draftGroups).forEach(acceptDraft); }
function clearDraftForms() {
  for (const key of ["animation", "autotile"]) for (const id of draftGroups[key].ids) {
    if ($(id).type === "checkbox") $(id).checked = true; else $(id).value = "";
  }
}
function revealDraft() {
  const key = pendingDrafts()[0]; if (!key) return;
  const field = $(draftGroups[key].ids[0]), details = field.closest("details"); if (details) details.open = true;
  field.scrollIntoView({ block: "center" }); field.focus();
}
function requireAppliedDrafts() {
  if (!pendingDrafts().length) return true;
  message("入力した設定を反映するか、未反映の入力を元に戻してから操作してください。", true);
  setDirty(); $("tilesetDraftStatus").scrollIntoView({ block: "nearest" }); return false;
}
$("revealTilesetDraft").onclick = revealDraft;
$("discardTilesetDrafts").onclick = () => {
  for (const key of pendingDrafts()) draftGroups[key].ids.forEach((id, index) => {
    if ($(id).type === "checkbox") $(id).checked = draftBaseline.get(key)[index]; else $(id).value = draftBaseline.get(key)[index];
  });
  clearOperationError(); setDirty(); message("未反映の入力を元に戻しました。部品セットの絵と反映済みの設定は残しています。");
};
const resetFormButtons = new Set(["addBlankTile", "importSlices", "moveTileToSlot", "duplicateTileToSlot", "addBlankAtSlot", "repackBtn", "compactBtn", "swapBtn", "resizeAtlas", "appendColumn", "appendRow", "arrangeSelected", "clearTileSelection", "moveSelectedTiles", "duplicateTile", "deleteTile", "deleteAnimation", "deleteAutotile"]);
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button && (resetFormButtons.has(button.id) || button.matches("#tileLibrary .tile")) && !requireAppliedDrafts()) {
    event.preventDefault(); event.stopImmediatePropagation();
  }
}, true);
for (const [key, group] of Object.entries(draftGroups)) {
  for (const id of group.ids) { $(id).addEventListener("input", setDirty); $(id).addEventListener("change", setDirty); }
  const apply = $(group.apply).onclick;
  $(group.apply).onclick = event => { apply(event); if (!$("message").classList.contains("error")) acceptDraft(key); setDirty(); };
  if (group.list) {
    const choose = $(group.list).onchange;
    let previous = $(group.list).value;
    $(group.list).addEventListener("pointerdown", () => { previous = $(group.list).value; });
    $(group.list).addEventListener("keydown", () => { previous = $(group.list).value; });
    $(group.list).onchange = event => {
      if (pendingDrafts().includes(key)) { $(group.list).value = previous; requireAppliedDrafts(); return; }
      choose(event); acceptDraft(key); previous = $(group.list).value; setDirty();
    };
  }
}
acceptAllDrafts(); setDirty();
