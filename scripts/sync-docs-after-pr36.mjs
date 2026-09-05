import { readFileSync, writeFileSync } from "node:fs";

const MASTER = "56464794d4d7b6b3a40dccfe7380f69960d05322";
const RUN = "33941657082";

function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`missing anchor: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`non-unique anchor: ${label}`);
  return text.slice(0, first) + after + text.slice(first + before.length);
}

function replaceSection(text, startHeading, endHeading, replacement, label) {
  const start = text.indexOf(startHeading);
  if (start < 0) throw new Error(`missing start heading: ${label}`);
  const end = text.indexOf(endHeading, start + startHeading.length);
  if (end < 0) throw new Error(`missing end heading: ${label}`);
  return text.slice(0, start) + replacement.trimEnd() + "\n\n" + text.slice(end);
}

function updateDate(text) {
  return text.replace("最終更新: 2026-09-04 (JST)", "最終更新: 2026-09-05 (JST)");
}

// HANDOFF
{
  const path = "doc/HANDOFF.md";
  let text = updateDate(readFileSync(path, "utf8"));
  const replacement = `### Track C: tileset / map chip / atlas editor

PR #36 まで master へmerge済み。**C0/C1のpure coreに加え、C2 UI・C3 chip pixel editor基礎・C4 manifest consumer基礎が実装済み。**

最新runtime基準:

\`\`\`text
${MASTER}  Merge PR #36
\`\`\`

Node tests workflow run #96 (\`${RUN}\`) は **success / 89 tests pass**。static checkと \`git diff --check\` も成功。

Track Cの仕様正本:

\`\`\`text
doc/tileset-atlas-editor-spec.md
\`\`\`

Codex向け現在工程:

\`\`\`text
doc/codex-track-c-instructions.md
\`\`\`

### 実装済み milestone

1. C0 pure tileset model / validation / legacy adapter — **完了** (PR #34)
2. C1 slicer / atlas core / deterministic row-major packing — **完了** (PR #35)
3. C2 \`tileset.html\` UI baseline — **実装済み** (PR #36)
4. C3 map chip pixel editor baseline — **実装済み** (PR #36)
5. C4 \`index.html\` manifest tileset consumer baseline — **実装済み** (PR #36)
6. C5 advanced atlas / bundle — 未着手
7. C6 animation — 未着手
8. C7 autotile — 未着手

### PR #36で追加された主要実装

\`\`\`text
tileset.html
src/tileset-browser.mjs
src/pixel-editor-core.mjs
src/tileset-map-refs.mjs

test/pixel-editor-core.test.mjs
test/tileset-browser-static.test.mjs
test/tileset-manifest-consumer.test.mjs
test/tileset-map-refs.test.mjs
\`\`\`

\`tileset.html\` 現在機能:

- Tile Library: stable ID / name / tag / group検索
- manifest JSON + atlas PNG import/export
- image slicer: tile size / offset / margin / spacing / selected import
- atlas preview / zoom / move-by-coordinate / swap / row-major repack
- dirty warning
- chip editor: pen / eraser / picker / fill / line / rectangle / selection / copy-paste / Undo-Redo / flip / rotate / color→transparent / palette / 3×3 repeat preview

\`index.html\` manifest mode:

- legacy grid PNG modeを維持
- manifest + atlas読込
- logical stable tile ID → explicit atlas rect解決
- manifest tile search / group filter / tile selection
- missing/unused ID検査用pure moduleを利用

### 重要: C0〜C4 milestone実装済み ≠ Track C P0仕様が完全完了

実コードと \`doc/tileset-atlas-editor-spec.md\` を照合すると、P0仕様にはまだ未充足がある。

主な残り:

- blank tile追加
- selected tile duplicate（新stable ID発行）
- delete + map reference確認 + referenced tile既定削除拒否
- atlas drag move
- atlas canvas resize / row-column append / empty-slot系操作
- slicerのempty/transparent skipやexplicit ID等の高度設定
- neighboring tile ghost / seam確認などC3追加preview
- browser実E2Eは限定的

また、\`src/tileset-io.mjs\` はまだ存在せず、source bundle / ZIP / compact packing / usage countはC5以降。

### 次のTrack C作業

**C5へ進む前に、P0 gap closureを1 PRで行う。**

優先:

1. tile lifecycle（add / duplicate / safe delete）
2. atlas操作のP0不足（drag move / resize系）
3. P0 round-trip / lifecycle tests強化
4. 必要なbrowser smoke/E2E補強
5. その後C5 compact pack / ZIP-source bundle / usage analysis

最重要不変条件:

- \`tile_id\` とatlas物理位置を分離する
- reorder / move / repackでtile IDを変更しない
- legacy grid PNG modeを維持する
- terrain/passable/event等をvisual tileから暗黙推測しない
- Track Cからmap gameplay stateを暗黙変更しない

**CodexはC0〜C4を作り直さず、まずP0 gap closureだけを別PRで実施する。C5/C6/C7へ越境しない。**`;
  text = replaceSection(text, "### Track C: tileset / map chip / atlas editor", "## 2. monster assetの4層", replacement, "HANDOFF Track C");
  writeFileSync(path, text, "utf8");
}

// progress
{
  const path = "doc/progress.md";
  let text = updateDate(readFileSync(path, "utf8"));
  const trackC = `## 3. Track C — tileset / map chip / atlas editor

状態: **C0/C1完了、C2/C3/C4 baseline実装済み。P0仕様gap closureが次。**

PR:

- #34 C0 model / validation / legacy adapter
- #35 C1 slicer / deterministic packer / atlas core
- #36 C2 tileset UI + C3 pixel editor core + C4 manifest consumer

最新master runtime:

\`\`\`text
${MASTER}
\`\`\`

\`index.html\` はlegacy grid PNG modeとmanifest tileset modeを併存。manifest modeではstable IDからatlas rectを解決して描画する。

\`tileset.html\` はTile Library / Slice / Atlas / Properties / manifest+atlas import-export / chip editorを提供する。

追加pure module:

- \`src/pixel-editor-core.mjs\`
- \`src/tileset-map-refs.mjs\`

追加browser module:

- \`src/tileset-browser.mjs\`

ただし仕様書P0全項目が完了したわけではない。blank add / duplicate / safe delete / atlas drag・resize系等が残るため、**C5前にP0 gap closure**を行う。`;
  text = replaceSection(text, "## 3. Track C — tileset / map chip / atlas editor", "## 4. tests / CI", trackC, "progress Track C");
  text = replaceOnce(
    text,
    "run #83 33866068386  success  Track C1 merge後のmaster full CI",
    "run #83 33866068386  success  Track C1 merge後のmaster full CI\nrun #96 33941657082  success  PR #36 merge後 / 89 tests pass / C2-C4 baseline",
    "progress CI run 96",
  );
  const nextC = `Track Cを続ける場合:

1. C0 pure tileset model / validation / legacy grid adapter（完了）
2. C1 slicer / atlas core / deterministic row-major packing（完了）
3. C2 \`tileset.html\` UI baseline（実装済み）
4. C3 chip pixel editor baseline（実装済み）
5. C4 \`index.html\` manifest consumer baseline（実装済み）
6. **P0 gap closure（次）**: add / duplicate / safe delete / atlas P0不足 / round-trip tests
7. C5 advanced atlas: compact pack / ZIP-source bundle / usage analysis
8. C6 animation
9. C7 autotile

\`tileset\` / \`atlas\` / \`map chip\` が明示された場合はTrack Cへ進む。`;
  text = replaceSection(text, "Track Cを続ける場合:", "unified/import/Codex/map editorが明示された場合はTrack A P0へ戻る。", nextC, "progress next Track C");
  writeFileSync(path, text, "utf8");
}

// current-spec
{
  const path = "doc/current-spec.md";
  let text = updateDate(readFileSync(path, "utf8"));
  text = replaceOnce(
    text,
    "runtime / Track C core確認基準:\n\n```text\n65e5f147f0543fa05ee5b58f84ad4c6221ae4c27\n```\n\nNode tests workflow run #83 (`33866068386`) success。",
    `runtime / Track C確認基準:\n\n\`\`\`text\n${MASTER}\n\`\`\`\n\nNode tests workflow run #96 (\`${RUN}\`) success。89 tests pass。`,
    "current-spec baseline",
  );
  text = replaceOnce(
    text,
    "| `editor.html` | visual layer / pixel asset / monster asset編集 |\n| `unified-preview.html` | unified dataのread-only表示、migration/import plan確認 |",
    "| `editor.html` | visual layer / pixel asset / monster asset編集 |\n| `tileset.html` | tileset / map chip / atlas専用編集 |\n| `unified-preview.html` | unified dataのread-only表示、migration/import plan確認 |",
    "current-spec UI table",
  );
  text = replaceOnce(
    text,
    "- `src/tileset-atlas.mjs`",
    "- `src/tileset-atlas.mjs`\n- `src/tileset-browser.mjs`\n- `src/pixel-editor-core.mjs`\n- `src/tileset-map-refs.mjs`",
    "current-spec modules",
  );
  const tests = `## 14. tests

基本:

\`\`\`bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
\`\`\`

主要tileset tests:

- \`tileset-model.test.mjs\`
- \`tileset-validation.test.mjs\`
- \`tileset-legacy-adapter.test.mjs\`
- \`tileset-slicer.test.mjs\`
- \`tileset-packer.test.mjs\`
- \`tileset-atlas.test.mjs\`
- \`pixel-editor-core.test.mjs\`
- \`tileset-browser-static.test.mjs\`
- \`tileset-manifest-consumer.test.mjs\`
- \`tileset-map-refs.test.mjs\`

PR #36 merge後 master Node tests workflow run #96 (\`${RUN}\`) success。

\`node --test test/*.test.mjs\` は **89 tests / 89 pass / 0 fail**。static checkは \`index.html\` / \`editor.html\` / \`unified-preview.html\` / \`tileset.html\` を対象に成功。

実ブラウザE2Eはまだ限定的。`;
  text = replaceSection(text, "## 14. tests", "## 15. 未実装 / 次段階", tests, "current-spec tests");
  const next = `## 15. 未実装 / 次段階

### monster track直近

基盤は完成済み。実際にworking差し替え指示が来た個体だけ次revisionへ進める。revision approve後は640派生版を再ビルドする。

### Track C直近

C0/C1完了。PR #36でC2/C3/C4 baselineがmasterへ入った。

ただしTrack C仕様P0の全項目は未完了。次は **P0 gap closure**:

- blank tile add
- duplicate with new stable ID
- reference-safe delete
- atlas drag move / resize系P0不足
- lifecycle / round-trip test強化
- browser smoke/E2E補強

これを終えてからC5 advanced atlas（compact / ZIP-source bundle / usage analysis）へ進む。

### unified track P0

Gameplay unified import apply。

\`\`\`text
JSON
 ↓
validation/migration
 ↓
application plan
 ↓
explicit apply
 ↓
index gameplay state
\`\`\`

### unified track P1

Visual unified import apply。

- PNG decode
- baked/raster/grid/text restore
- order/opacity/blend/affine/filter
- text metadata
- ID remap
- current layer fallback

### unified track P2

Visual map/cell JSON v2 non-destructive round-trip。

### unified track P3

UX/entry integration。

全面統合は最後。`;
  text = replaceSection(text, "## 15. 未実装 / 次段階", "## 16. Track C — tileset / map chip / atlas editor", next, "current-spec next");
  const trackC = `## 16. Track C — tileset / map chip / atlas editor

状態: **C0/C1完了、C2/C3/C4 baseline実装済み。P0完全完了ではない。**

PR #34 — C0:

- \`dq1editor-tileset\` version 1 manifest model
- stable logical tile ID
- manifest validation / parse / serialize
- duplicate ID / overlap / bounds validation
- legacy fixed-grid row-major adapter

PR #35 — C1:

- \`sliceImageGrid()\`
- \`assignSliceIds()\`
- \`packRowMajor()\`
- \`moveTileRect()\`
- \`swapTileRects()\`
- \`applyAtlasLayout()\`
- \`buildAtlasPixels()\`

PR #36 — C2/C3/C4 baseline:

- \`tileset.html\`
- \`src/tileset-browser.mjs\`
- \`src/pixel-editor-core.mjs\`
- \`src/tileset-map-refs.mjs\`
- manifest+atlas import/export
- slicer UI
- atlas preview / move-by-coordinate / swap / row-major repack
- chip pixel editor + history + selection/copy-paste + 3×3 repeat preview
- \`index.html\` legacy/manifest dual consumer
- stable ID → rect rendering
- missing/unused tile reference validation

重要不変条件:

- tile IDとatlas rectは分離
- reorder / move / repackでtile IDを変更しない
- legacy row-major変換時は既存tile IDを維持
- map/gameplay stateをpure tileset処理から変更しない
- visual tileからterrain/passable/eventを暗黙推測しない

現時点の明確なP0 gap:

- blank add / duplicate / reference-safe delete
- atlas drag move / canvas resize / row-column append等
-一部 advanced slicer / seam-neighbor preview
- browser E2E不足

C5 compact packing / ZIP-source bundle / usage analysis、C6 animation、C7 autotileは未着手。

仕様: \`doc/tileset-atlas-editor-spec.md\`
Codex工程指示: \`doc/codex-track-c-instructions.md\``;
  text = text.slice(0, text.indexOf("## 16. Track C — tileset / map chip / atlas editor")) + trackC + "\n";
  writeFileSync(path, text, "utf8");
}

// README
{
  const path = "doc/README.md";
  let text = updateDate(readFileSync(path, "utf8"));
  text = replaceOnce(
    text,
    "[codex-track-c-instructions.md](./codex-track-c-instructions.md) — Codex向けTrack C現在工程（C2）実装指示",
    "[codex-track-c-instructions.md](./codex-track-c-instructions.md) — Codex向けTrack C現在工程（P0 gap closure）指示",
    "README codex label",
  );
  const trackC = `### C. tileset / map chip / atlas editor

状態: **C0/C1完了、C2/C3/C4 baseline実装済み。**

- PR #34: model / validation / legacy adapter
- PR #35: slicer / deterministic row-major packer / atlas core
- PR #36: \`tileset.html\` / chip pixel editor core / \`index.html\` manifest consumer
- latest runtime: \`${MASTER}\`
- CI run #96 \`${RUN}\`: success / 89 tests pass

\`index.html\` はlegacy grid PNG consumerとmanifest tileset consumerを併存。\`tileset.html\` はTile Library / Slice / Atlas / Properties / chip editor / manifest+atlas import-exportを提供する。

ただしP0仕様のblank add / duplicate / reference-safe delete / atlas drag-resize等は残っている。次は **P0 gap closure**。C5 compact/ZIP/usage、C6 animation、C7 autotileは未着手。

仕様: [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md)
Codex指示: [codex-track-c-instructions.md](./codex-track-c-instructions.md)`;
  text = replaceSection(text, "### C. tileset / map chip / atlas editor", "## runtime / Track C core基準", trackC, "README Track C");
  const runtime = `## runtime / Track C基準

現在のTrack C実装基準:

\`\`\`text
${MASTER}
\`\`\`

Node tests workflow run #96 (\`${RUN}\`) success。89 tests pass。以後のdoc-only commitはruntime挙動を変更しない。`;
  text = replaceSection(text, "## runtime / Track C core基準", "## 現在の構成", runtime, "README runtime");
  text = replaceOnce(
    text,
    "### `unified-preview.html`",
    "### `tileset.html`\n\nTrack C専用tileset / atlas / chip editor。\n\n- Tile Library search/group\n- image slicer\n- manifest + atlas import/export\n- atlas preview / swap / coordinate move / row-major repack\n- chip pixel editor / Undo-Redo / selection / copy-paste / transforms / 3×3 repeat\n- dirty warning\n\n### `unified-preview.html`",
    "README tileset UI section",
  );
  writeFileSync(path, text, "utf8");
}

// Codex Track C instructions: replace entire file because old C2-only instruction is obsolete.
{
  const path = "doc/codex-track-c-instructions.md";
  const text = `# Codex向け Track C 実装指示

最終更新: 2026-09-05 (JST)
対象ブランチ: \`master\`
対象Track: **Track C — tileset / map chip / atlas editor**
現在工程: **P0 gap closure（post-C4 baseline / pre-C5）**

## 1. 最初に読む

1. \`doc/HANDOFF.md\`
2. \`doc/tileset-atlas-editor-spec.md\`
3. \`doc/current-spec.md\`
4. \`doc/progress.md\`
5. \`tileset.html\`
6. \`src/tileset-browser.mjs\`
7. \`src/pixel-editor-core.mjs\`
8. \`src/tileset-map-refs.mjs\`
9. C0/C1 pure modules
10. \`index.html\` のlegacy/manifest tileset処理
11. \`test/tileset-*.test.mjs\` と \`test/pixel-editor-core.test.mjs\`

## 2. 現在地

- PR #34: C0 完了
- PR #35: C1 完了
- PR #36: C2/C3/C4 baseline実装済み

master runtime基準:

\`\`\`text
${MASTER}
\`\`\`

CI run #96 (\`${RUN}\`): success / 89 tests pass。

**C0〜C4を再実装しない。**

ただし仕様書P0の全acceptance criteriaはまだ満たしていない。C5へ進む前にそのgapを閉じる。

## 3. 今回のスコープ: P0 gap closure

優先対象:

### A. tile lifecycle

- blank tile add
- selected tile duplicate
- duplicateは新しいstable IDを発行する
- deleteは参照確認を前提とし、referenced tileを既定で拒否する
- old IDを自動再利用しない
- lifecycle操作後も他tile IDを変更しない

### B. atlas P0不足

- drag moveまたは同等の明示interactive move
- atlas canvas resizeの最低限
- row/column appendまたはresizeを使った安全な拡張
- overlap / out-of-boundsは既存validationで拒否
- move/rebuildでstable IDを変更しない

### C. round-trip / tests

- add / duplicate / delete / move / resizeのpure testを追加
- manifest semantic round-tripを維持
- atlas pixel内容を壊さないことを検証
- legacy grid modeを壊さない
- manifest consumerを壊さない

### D. browser validation

- static testsを更新
- 可能ならHTTP/browser smoke test
- E2Eを実行できない場合はPR本文へ明記

## 4. 今回やらない

- compact packing
- ZIP/source bundle
- full usage-count analytics
- animation
- autotile
- unified editor import apply
- terrain/passable/eventの自動推測/自動適用
- tile ID remap
- map cell自動書換え
- React/Vue等への移植

これらはC5/C6/C7または別Track。

## 5. 絶対不変条件

\`\`\`text
map cell.tile_id
  -> stable logical tiles[].id
  -> atlas rect
  -> atlas pixels
\`\`\`

- atlas reorder / move / repack / resizeでtile IDを変更しない
- legacy PNG modeを維持する
- manifest modeはstable IDでrectを解決する
- gameplay semanticsをvisual tileから推測しない
- destructive auto-repair禁止
- duplicate ID / overlap / out-of-boundsを黙って直さない

## 6. 既存APIを再利用する

C0/C1:

- \`createTileset\`
- \`reorderTiles\`
- \`withTileRects\`
- \`validateTileset\` / \`assertTileset\` / \`serializeTileset\` / \`parseTileset\`
- \`adaptLegacyGridTileset\`
- \`sliceImageGrid\` / \`assignSliceIds\`
- \`packRowMajor\`
- \`moveTileRect\` / \`swapTileRects\` / \`applyAtlasLayout\` / \`buildAtlasPixels\`

PR #36:

- \`src/pixel-editor-core.mjs\`
- \`src/tileset-map-refs.mjs\`
- \`src/tileset-browser.mjs\`

既存の意味をDOM側へ重複実装しない。

## 7. acceptance criteria

1. add blankで新stable IDを発行できる
2. duplicateで元IDを変えず新IDを作れる
3. referenced deleteを既定拒否できる
4. unreferenced delete後も他IDを変えない
5. atlas interactive move後もID不変
6. atlas拡張後も既存rect/IDを破壊しない
7. invalid overlap/boundsをrejectする
8. manifest export/importのsemantic equalityを維持
9. atlas pixel内容を保持する
10. legacy consumerを壊さない
11. manifest consumerを壊さない
12. full Node tests pass
13. static check pass
14. \`git diff --check\` pass
15. C5/C6/C7へ越境しない

## 8. 必須検証

\`\`\`bash
node test/p0-static-check.mjs
node --test test/tileset-*.test.mjs test/pixel-editor-core.test.mjs
node --test test/*.test.mjs
git diff --check
\`\`\`

## 9. PR単位

このP0 gap closureを1 PRとして完了させて停止する。

PR本文に:

- closed P0 gaps
- stable ID invariantの維持方法
- reference-safe deleteの扱い
- atlas resize/moveのvalidation
- tests
- browser smoke/E2E実施有無
- C5以降未着手

を明記する。
`;
  writeFileSync(path, text, "utf8");
}

// Track C spec: keep design normative, but synchronize implementation-state sections.
{
  const path = "doc/tileset-atlas-editor-spec.md";
  let text = updateDate(readFileSync(path, "utf8"));
  text = replaceOnce(text, "状態: **設計確定・未実装**", "状態: **設計正本。C0/C1完了、C2/C3/C4 baseline実装済み、P0 gap closure中**", "spec status");
  const current = `## 1. 背景と現状判定

Track CはPR #34〜#36で段階実装済み。

現在:

\`\`\`text
C0 model / validation / legacy adapter                 完了
C1 slicer / deterministic row-major pack / atlas core 完了
C2 tileset.html UI baseline                            実装済み
C3 chip pixel editor baseline                          実装済み
C4 index.html manifest consumer baseline               実装済み
P0 gap closure                                         次
C5 advanced atlas                                      未着手
C6 animation                                           未着手
C7 autotile                                            未着手
\`\`\`

最新runtime: \`${MASTER}\` (PR #36 merge)。CI run #96 \`${RUN}\` は89 tests pass。

現行 \`index.html\` はlegacy grid PNGとmanifest tilesetの両方をconsumerとして扱える。manifest modeではlogical stable tile IDから明示rectを解決する。

専用 \`tileset.html\` はTile Library / Slice / Atlas / Properties / manifest+atlas import-export / chip editorを持つ。

一方、P0 acceptance criteria全体では未完項目があるため、**C0〜C4 milestone実装済みとP0完全完了を同一視しない。**

主な未完:

- blank add / duplicate / reference-safe delete
- atlas drag move / resize / row-column append等
- slicer高度optionの一部
- neighboring/seam previewの一部
- browser E2E補強

C5のcompact pack / ZIP-source bundle / usage analysisはP0 gap closure後。`;
  text = replaceSection(text, "## 1. 背景と現状判定", "## 2. 設計上の最重要原則", current, "spec current state");

  const modules = `## 18. module構成

実装済み:

\`\`\`text
tileset.html
src/tileset-model.mjs
src/tileset-validation.mjs
src/tileset-legacy-adapter.mjs
src/tileset-slicer.mjs
src/tileset-atlas.mjs
src/tileset-packer.mjs
src/tileset-browser.mjs
src/pixel-editor-core.mjs
src/tileset-map-refs.mjs
\`\`\`

未実装/後段候補:

\`\`\`text
src/tileset-io.mjs          optional P0/P1整理候補
src/tileset-handoff.mjs     explicit handoffをmodule化する場合
src/tileset-animation.mjs   C6
src/tileset-autotile.mjs    C7
\`\`\`

pure data処理はDOMから分離し、Node test可能にする。`;
  text = replaceSection(text, "## 18. module構成", "## 19. browser handoff", modules, "spec modules");

  const tests = `## 23. tests

現在存在する主要Track C tests:

\`\`\`text
test/tileset-model.test.mjs
test/tileset-validation.test.mjs
test/tileset-legacy-adapter.test.mjs
test/tileset-slicer.test.mjs
test/tileset-atlas.test.mjs
test/tileset-packer.test.mjs
test/tileset-map-refs.test.mjs
test/tileset-browser-static.test.mjs
test/tileset-manifest-consumer.test.mjs
test/pixel-editor-core.test.mjs
\`\`\`

重点ケース:

- stable tile ID
- reorder / repack / rect move後ID不変
- legacy row-major conversion
- slice margin/spacing
- duplicate ID reject
- rect overlap / bounds reject
- missing / unused map reference
- manifest semantic round-trip
- deterministic pack
- pixel primitive immutability / determinism
- legacy + manifest consumer coexistence

P0 gap closureで追加すべき重点:

- add / duplicate ID allocation
- referenced delete拒否
- unreferenced delete後ID不変
- atlas resize / interactive move
- lifecycle後manifest+atlas round-trip`;
  text = replaceSection(text, "## 23. tests", "## 24. acceptance criteria", tests, "spec tests");

  const acceptance = `## 24. acceptance criteria

### 現在のP0判定 (2026-09-05)

実装済み/概ね到達:

- legacy row-major ID維持のpure adapter
- stable IDとatlas rect分離
- per-tile pixel editing baseline
- atlas move-by-coordinate / swap / deterministic row-major repack
- atlas PNG + manifest JSON export/import baseline
- \`index.html\` manifest tileset rendering
- legacy PNG mode coexistence
- missing tile reference検出
- full Node/static/whitespace CI

未充足または要補強:

- blank tile add
- selected tile duplicate
- referenced delete既定拒否
- atlas drag move
- atlas canvas resize / row-column append
- P0 lifecycle全体のround-trip test
- browser実E2E

したがって **P0はまだ完全完了扱いにしない。**

### P0完了条件

1. legacy tileset PNGをgrid sliceしてmanifest化できる
2. 変換時に現行row-major \`tile_id\` を完全維持できる
3. tileを個別pixel編集できる
4. tileを追加/複製できる
5. tileをatlas内で移動/並べ替えできる
6. atlas位置変更でtile IDが変わらない
7. atlas PNG + manifest JSONを書き出せる
8. 書き出したtilesetを再読込できる
9. \`index.html\` がmanifest tilesetを使ってmapを描画できる
10. existing legacy PNG modeを壊さない
11. missing tile referenceを検出する
12. full Node test + static check + whitespace check pass

### P1完了条件

- compact repack
- multi-select atlas editing
- ZIP/source bundle
- individual chip import/export
- map usage count

### P2

- animation

### P3

- autotile / adjacency`;
  text = replaceSection(text, "## 24. acceptance criteria", "## 25. 実装順序", acceptance, "spec acceptance");

  const phases = `## 25. 実装順序

Track C:

### C0 — pure data model — 完了 (PR #34)

### C1 — slicer + atlas core — 完了 (PR #35)

### C2 — \`tileset.html\` UI baseline — 実装済み (PR #36)

Tile Library / Slice / Atlas / Properties / import-exportを実装。

### C3 — chip pixel editor baseline — 実装済み (PR #36)

pixel primitive、Undo/Redo、selection/copy-paste、transform、3×3 repeat previewを実装。

### C4 — \`index.html\` consumer baseline — 実装済み (PR #36)

manifest load、stable ID→rect resolve、tile browser、legacy coexistence、reference validationを実装。

### P0 gap closure — 次

- add / duplicate / safe delete
- atlas drag / resize系
- lifecycle / round-trip test強化
- browser smoke/E2E補強

### C5 — advanced atlas

- compact pack
- ZIP/source bundle
- usage analysis

### C6 — animation

### C7 — autotile`;
  text = replaceSection(text, "## 25. 実装順序", "## 26. 非対象 / 禁止事項", phases, "spec phases");
  writeFileSync(path, text, "utf8");
}

console.log("Documentation synchronized after PR #36");
