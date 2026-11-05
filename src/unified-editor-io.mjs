import { createUnifiedImportPlan } from "./unified-import-plan.mjs";
import { assertUnifiedMap } from "./unified-map.mjs";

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
      commit();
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
  return { reset, forExport: snapshot => combineUnifiedSnapshot(snapshot, applied?.map, target) };
}
