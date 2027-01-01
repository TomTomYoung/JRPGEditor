import { createUnifiedImportPlan } from "./unified-import-plan.mjs";
import { assertUnifiedMap } from "./unified-map.mjs";
import { resizeUnifiedDocument, validateMapSize } from "./gameplay-map-resize.mjs";

const scope = {
  gameplay: { here: "地形・イベント・マップ設定", other: "画像・レイヤー", defaults: "画像は空のセルになります。" },
  visual: { here: "画像・CELLレイヤー", other: "地形・イベント・マップ設定", defaults: "地形・イベントには初期値を使います。" },
};

/** Write the edited domain over the explicitly applied document, leaving the other domain intact. */
export function combineUnifiedSnapshot(snapshot, source, target) {
  if (!source) return snapshot;
  if (source.size.width !== snapshot.size.width || source.size.height !== snapshot.size.height) {
    throw new Error("元の統合JSONと編集画面のマップ寸法が異なります。");
  }
  if (target === "visual") return assertUnifiedMap({ ...source, visual: snapshot.visual });
  if (target !== "gameplay") throw new Error("Unknown unified export target");
  return assertUnifiedMap({ ...source, metadata: { ...source.metadata, ...snapshot.metadata },
    gameplay: { ...source.gameplay, ...snapshot.gameplay }, cells: snapshot.cells });
}

/** Reading and decoding can take time. Only the latest file for the current map may commit. */
export function bindUnifiedEditorIO({ target, fileInput, applyButton, status, exportScope, getSize, prepareApply }) {
  const labels = scope[target];
  let version = 0, pending = null, applied = null;
  function showExportScope() {
    exportScope.textContent = applied
      ? `書き出しとプレビューには「${applied.name}」の${labels.other}を引き継ぎます。`
      : `この画面の${labels.here}を書き出します。${labels.defaults}`;
  }
  function reset() {
    version++;
    pending = applied = null;
    fileInput.value = "";
    applyButton.disabled = true;
    status.textContent = "ファイルを選んで内容を確認し、適用してください。";
    showExportScope();
  }
  reset();
  fileInput.onchange = async () => {
    const request = ++version;
    const file = fileInput.files[0];
    pending = null;
    applyButton.disabled = true;
    if (!file) { status.textContent = "ファイル未選択"; return; }
    status.textContent = `確認中: ${file.name}`;
    try {
      const text = await file.text();
      if (request !== version) return;
      const plan = createUnifiedImportPlan(text, { target, currentSize: getSize() });
      const size = plan.inputSize;
      const heading = `${file.name}（${size ? size.width + " × " + size.height : "寸法不明"}）`;
      if (!plan.applicable) {
        status.textContent = heading + "　適用できません: " + plan.rejectedReasons.join(" / ");
        return;
      }
      pending = { plan, name: file.name };
      const legacy = plan.sourceKind !== "unified-v2";
      status.textContent = `${heading}　適用すると${labels.here}が置き換わります。` +
        (legacy ? labels.defaults : `書き出し時には、このファイルの${labels.other}を保持します。`);
      applyButton.disabled = false;
    } catch (error) {
      if (request === version) status.textContent = `読込失敗: ${error.message}`;
    }
  };
  applyButton.onclick = async () => {
    if (!pending || applyButton.disabled) return;
    const request = version, { plan, name } = pending;
    applyButton.disabled = true;
    status.textContent = `適用中: ${name}`;
    try {
      const commit = await prepareApply(plan);
      if (request !== version) return;
      const size = getSize();
      if (size.width !== plan.inputSize.width || size.height !== plan.inputSize.height) {
        throw new Error("マップ寸法が変わりました。ファイルを選び直してください。");
      }
      if(commit() === false){
        status.textContent = `適用を取り消しました: ${name}。編集中の内容は残しています。`;
        applyButton.disabled = false;
        return;
      }
      applied = plan.sourceKind === "unified-v2" ? { map: plan.map, name } : null;
      pending = null;
      status.textContent = `適用完了: ${name}`;
      showExportScope();
    } catch (error) {
      if (request === version) {
        status.textContent = `適用失敗: ${error.message}`;
        applyButton.disabled = false;
      }
    }
  };
  function prepareResize(width, height, tileId = 0) {
    validateMapSize(width, height);
    const request = version;
    const next = applied
      ? { ...applied, map: assertUnifiedMap(resizeUnifiedDocument(applied.map, width, height, tileId)) }
      : null;
    return () => {
      if (request !== version) throw new Error("読込状態が変わりました。大きさの変更をやり直してください。");
      version++;
      pending = null; applied = next;
      fileInput.value = ""; applyButton.disabled = true;
      status.textContent = applied
        ? `大きさを変更しました。「${applied.name}」から引き継ぐ${labels.other}も同じ範囲で保持します。`
        : "大きさを変更しました。統合JSONを開く場合はファイルを選び直してください。";
      showExportScope();
    };
  }
  // Studio explicitly loads a whole document. File imports keep their exact-size checks.
  async function loadDocument(input) {
    const map = structuredClone(input);
    const plan = createUnifiedImportPlan(map, { target, currentSize: map.size });
    if (!plan.applicable) throw new Error(plan.rejectedReasons.join(" / "));
    const request = version;
    const name = map.metadata.name || map.metadata.map_id;
    const commit = await prepareApply(plan, name);
    if (request !== version) throw new Error("地図が変わりました。もう一度読み込んでください。");
    if (commit() === false) throw new Error("再読込を取り消しました。編集内容は残っています。");
    version++;
    applied = { map, name };
    pending = null; fileInput.value = ""; applyButton.disabled = true;
    status.textContent = "作品から読み込みました。「" + name + "」";
    showExportScope();
  }
  return { reset, prepareResize, loadDocument, forExport: snapshot => combineUnifiedSnapshot(snapshot, applied?.map, target) };
}
