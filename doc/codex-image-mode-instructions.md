# Codex向け作業指示書: DQ1Editor 次期作業

最終更新: 2026-09-03
対象: 現行 `master`

## 0. 最初に読むこと

作業開始前に必ず次を読む。

1. `doc/progress.md`
2. `doc/current-spec.md`
3. `doc/unified-editor-design.md`
4. この文書
5. `editor.html`
6. `index.html`
7. `src/unified-map.mjs`
8. `src/unified-map-adapters.mjs`
9. `src/unified-preview-model.mjs`
10. `src/cell-selection-channel.mjs`
11. `test/unified-map.test.mjs`
12. `test/unified-map-adapters.test.mjs`
13. `test/unified-preview-model.test.mjs`
14. `test/cell-selection-channel.test.mjs`
15. serialization の参考が必要な場合のみ open PR #19 の差分

**PR #29〜#32 で image mode、unified map v2 foundation、forward adapter、read-only preview、current-cell同期は実装済みである。同じ機能を作り直してはならない。**

---

# 1. 実装基準リビジョン

PR #32 merge時点の実装基準:

- `fd534561a0cc19d3272dbea49b27be3fc32b69c4`
- PR #32
- `Add unified map format, adapters & preview; enhance image editor and add current-cell sync`

この文書更新自体で `master` HEAD は進むため、上記SHAは「実装内容を確認した基準点」として扱うこと。

---

# 2. 実装済み: 再実装禁止

## 2.1 image mode

以下は実装済み。

- map / cell / image mode
- PNG / JPEG / WebP load
- D&D
- asset folder (`webkitdirectory`)
- thumbnail asset browser
- nearest / bilinear
- simple quantization
- median cut
- custom palette mapping
- Floyd–Steinberg dithering
- alpha handling
- pen / eraser / picker / fill / line / rect
- rectangular selection
- selection move
- internal copy / paste
- flip H / V
- rotate ±90°
- exact RGB replace
- matching color -> transparent
- Undo / Redo
- PNG export
- image JSON import/export
- image -> CELL raster layer
- image -> TOOL raster layer

新しい画像編集機能の追加は、明示指示がない限り行わない。

## 2.2 unified map v2 foundation

`src/unified-map.mjs` に以下が実装済み。

- `UNIFIED_MAP_FORMAT = "dq1editor-map"`
- `UNIFIED_MAP_VERSION = 2`
- `validateUnifiedMap`
- `assertUnifiedMap`
- `serializeUnifiedMap`
- `parseUnifiedMap`
- `migrateGameplayMap`
- `migrateVisualMap`
- `mergeLegacyMaps`

旧 gameplay JSON / 旧 visual map JSON からの migration、size / coordinate / version / image encoding / layer type 等の基本validationがある。

## 2.3 forward editor-state adapters

`src/unified-map-adapters.mjs` に以下が実装済み。

- `adaptGameplayEditorState`
- `adaptVisualEditorState`
- `combineEditorStates`

visual adapter は live editor相当stateから unified v2 へ向けて、少なくとも以下を拾う。

- baked cell PNG
- raster layer
- grid layer
- text layer
- layer id
- visible
- opacity
- blend mode
- affine
- filter stack
- raster/grid canvas content
- text string / font / color

Canvas serialization は callback 注入でDOM依存を避けている。

**ただしこれは forward 方向だけである。unified visual dataから `editor.html` runtime stateを復元するinverse adapterは未実装。**

また、現時点の forward adapter は editor 保存形式として必要な全workspace情報を保持しているとは限らない。特に layer name、cell current layer、editor display settings 等は実装を確認して不足を補うこと。

## 2.4 read-only unified preview

以下は実装済み。

- `unified-preview.html`
- `src/unified-preview.mjs`
- `src/unified-preview-model.mjs`

version 2統合JSON、または legacy gameplay + legacy visual の組み合わせを読取専用で確認できる。

表示対象には gameplay属性、baked visual、layer count 等が含まれる。

**NEXT TASKで preview を作り直したり、編集機能を付けたりしない。**

## 2.5 current cell sync

`src/cell-selection-channel.mjs` と `BroadcastChannel` により、

- `index.html`
- `editor.html`
- `unified-preview.html`

の間で current cell の `x / y` だけを同期する仕組みが実装済み。

共有しないもの:

- map data
- layer state
- current layer
- tool
- Undo history

**NEXT TASKで同期範囲を勝手に広げない。**

## 2.6 tests

Node.js標準機能中心で以下が実装済み。

- `test/p0-static-check.mjs`
- `test/unified-map.test.mjs`
- `test/unified-map-adapters.test.mjs`
- `test/unified-preview-model.test.mjs`
- `test/cell-selection-channel.test.mjs`

PR #32 ではこれらが成功している。

実ブラウザ自動化は依然として弱い。

---

# 3. 現在の最重要未解決問題

## 3.1 forward adapterはできたが、inverseがない

現在は概ね:

```text
editor live visual state
        ↓
adaptVisualEditorState
        ↓
unified v2 visual data
```

まで進んでいる。

しかし逆方向:

```text
unified v2 visual data
        ↓
????
        ↓
editor live CELL layer state
```

がない。

そのため unified v2 にレイヤー情報が存在していても、`editor.html` に編集可能な runtime layer として戻せない。

## 3.2 `editor.html` の map/cell JSON UI はまだ v1 flatten

現行 `editor.html` の map JSON export は、各cellの合成結果をPNG化するversion 1形式のままである。

概念的には:

```js
{
  version: 1,
  n,
  cols,
  rows,
  backgroundColor,
  showGrid,
  showCellGrid,
  cells: mapCells.map(cell => cell.canvas.toDataURL("image/png"))
}
```

cell JSON も:

```js
{
  version: 1,
  n,
  cx,
  cy,
  data: mapCells[index].canvas.toDataURL("image/png")
}
```

である。

この経路では編集可能なCELL layer stackが失われる。

失われる代表例:

- layer type
- layer order
- layer name
- visible
- opacity
- blend mode
- affine
- filter stack
- text metadata
- individual raster/grid content
- `cellCurrentId`

**次の最優先作業は、この保存復元経路を非破壊化すること。**

## 3.3 unified mapとeditor workspaceを混同しない

`cellCurrentId`、current tool、selection、Undo等は editor workspace の性質が強い。

したがって:

- mapの永続データ
- editorの復元用workspace metadata

を同じものとして雑に扱わない。

必要なら visual JSON 側に editor-specific metadata を置くが、unified map coreへ無条件に押し込まない。

---

# 4. NEXT TASK

## inverse visual adapter + editor map/cell JSON v2 非破壊round-trip

新しい画像編集機能やpreview機能を増やさず、**保存したvisual layer stateを `editor.html` に編集可能な状態で完全復元する経路**を実装する。

このタスクは次の2段階を1つの機能単位として扱う。

1. pure data / inverse adapter層
2. `editor.html` の map/cell JSON UIへの接続

---

# 5. Phase A: inverse visual adapter / deserializer

## 5.1 目的

unified v2 visual、またはeditor用visual DTOを入力し、`editor.html` がruntime layerを再生成できる正規化済みデータへ変換する。

DOMやCanvas生成そのものをpure moduleへ直接埋め込まないこと。

推奨構成:

```text
unified visual / visual DTO
        ↓ pure normalize/validate
runtime reconstruction plan
        ↓ injected browser callbacks
Canvas / layer record recreation
        ↓
editor state
```

既存 `src/unified-map-adapters.mjs` を拡張しても、新規moduleを作ってもよい。

ただし責務を明確にする。

候補名:

- `restoreVisualEditorState`
- `decodeVisualEditorState`
- `createVisualImportPlan`

名称は既存命名と合わせる。

## 5.2 復元対象: layer common

各CELL layerについて最低限:

- id
- type
- name
- visible
- opacity
- blend mode
- affine
- filter stack
- order

を意味的に復元する。

### ID

whole-map replace importでは保存IDを維持してよいが、duplicate IDを検出する。

cell単体importで既存mapへ差し込む場合はID衝突を避ける。

remapした場合はeditor側current layer参照も追従させる。

## 5.3 raster layer

- PNG data URLからcanvas内容を復元
- layer typeは `raster` のまま
- image smoothing等で意図せず画質を変更しない

## 5.4 grid layer

- `grid` を `raster` へ潰さない
- canvas-backed contentが必要なら復元
- 現行runtimeでgrid layer編集に必要なsemantic stateが他にあるなら保存形式へ追加

## 5.5 text layer

最低限:

- type=`text`
- string
- font
- color
- affine
- filters
- opacity
- blend mode

を戻し、import後もtext layerとして編集できること。

単にrasterized text画像を貼るだけでは受け入れ不可。

## 5.6 baked cell raster

CELL layersとは別に、cell base / baked rasterも復元する。

layerだけ復元してbaked contentを捨てない。

## 5.7 filter runtime cache

保存しない:

- filter cache
- dirty flags
- CanvasRenderingContext2D
- DOM node

import後に安全に再生成できる初期状態にする。

---

# 6. Phase B: editor visual JSON v2

## 6.1 editor専用visual format

`editor.html` 単体は正式なgameplay stateを持たない。

したがって map/cell JSON UIを unified `dq1editor-map` だけに無理やり寄せるために偽gameplayを生成してはならない。

推奨は editor visual専用formatを持たせること。

例:

```json
{
  "format": "dq1editor-visual-map",
  "version": 2,
  "cell_resolution": 16,
  "size": { "width": 8, "height": 6 },
  "background": "#ffffff",
  "display": {
    "show_grid": true,
    "show_cell_grid": false
  },
  "cells": []
}
```

実際のfield名は `doc/unified-editor-design.md`、既存adapter、現行runtimeに合わせて決める。

専用visual formatと unified v2 `visual` sectionの間にはadapterを持たせる。

```text
editor runtime
   ↕
editor visual v2 DTO
   ↕
unifiedMap.visual
```

## 6.2 map JSON v2 export

map JSON書出しUIは、version 2 visual formatでは非破壊layer stackを保存する。

最低限保存:

- cell resolution
- map width / height
- background
- relevant display settings
- baked cell raster
- CELL layers
- layer order
- layer properties

editor workspace復元のため `cellCurrentId` を保存する場合は、map semanticsではなくeditor metadataとして扱うことを検討する。

## 6.3 map JSON v2 import

version 2 visual formatを読み、map全体を安全に再構築する。

import後:

- map size一致
- cell resolution一致
- CELL layers復元
- layer list UI復元
- current layer fallbackが正常
- affine/filter panelが選択layerと同期
- render結果がexport前と意味的に同じ

となること。

## 6.4 cell JSON v2

cell単体JSONも非破壊形式へ進める。

最低限:

```text
format
version
cell_resolution
baked
layers[]
editor metadata(optional)
```

座標 `cx/cy` は保存元情報として保持してよいが、import先を強制する識別子として扱わない。

ユーザーが現在選択しているcellへimportする既存UI挙動を維持する。

---

# 7. backward compatibility

## 7.1 map JSON v1

既存 flattened map JSON:

```text
version: 1
n / cols / rows
cells[] = PNG data URL
```

は引き続きimport可能にする。

v1 importでは:

- PNGをbaked rasterへ復元
- 存在しないlayer情報を捏造しない
- v1由来の情報損失を受け入れる

## 7.2 cell JSON v1

既存:

```text
version: 1
n / cx / cy
data = PNG data URL
```

も引き続きimport可能にする。

## 7.3 format判定

version番号だけで判定しない。

可能なら:

- `format`
- `version`

の組で判定する。

未知format / 未知versionは明示的に拒否する。

---

# 8. PR #32 forward adapterの不足確認

NEXT TASK開始時に `adaptVisualEditorState` を監査すること。

特に確認:

- layer `name` が保存されているか
- cell current layer情報をどこで持つか
- editor display settingsが必要か
- grid layerを再編集するためのmetadataが十分か
- text layerが再編集可能な情報を十分持つか
- baked rasterとlayer canvasの役割が混同されていないか

不足があればforward adapterも同じPR内で補強する。

ただし画像編集機能、preview、selection channelには不要な変更を加えない。

---

# 9. unified v2との整合

## 9.1 validator

必要なら `validateUnifiedMap` のvisual layer validationを強化する。

検討対象:

- layer id
- duplicate id
- supported type
- opacity range
- blend mode type
- affine shape / number finite
- filters array
- image encoding
- text metadata

ただしvalidator強化だけでタスク完了扱いにしない。

## 9.2 versioning

既存 unified version 2 の意味を壊す変更を安易に入れない。

optional field追加で後方互換にできるかを先に検討する。

breaking changeが本当に必要な場合のみversion bumpを検討し、理由をdocへ明記する。

## 9.3 fake gameplay禁止

editor単体visual saveで、migration helperが作るdefault gameplayを正式gameplayとして保存しない。

`adaptVisualEditorState` が現在 full unified map object を返す実装であっても、それをそのままeditorの正式save UIとするかは別問題である。

---

# 10. tests

既存Node testsを維持し、inverse / v2 round-trip testsを追加する。

最低限:

## 10.1 forward/inverse semantic round-trip

```text
runtime-like state A
→ forward adapter
→ serialized visual
→ inverse adapter
→ runtime-like state B
→ forward adapter
```

でruntime cacheを除く意味的データが一致すること。

## 10.2 raster fixture

- custom name
- visible false
- opacity != 1
- non-default blend mode
- affine
- multiple filters
- PNG content

## 10.3 grid fixture

- typeがgridのまま
- content保持
- 再exportしてgridのまま

## 10.4 text fixture

- string
- font
- color
- opacity
- blend mode
- affine
- filters

## 10.5 multi-layer cell

- raster + grid + text
- order保持
- layer IDs
- editor current layer metadataを採用するならその復元

## 10.6 map

- multiple cells
- baked only cell
- layers only cell
- baked + layers cell
- empty cell

## 10.7 legacy

- map v1 import
- cell v1 import

## 10.8 invalid

- duplicate layer IDs
- invalid opacity
- invalid affine
- invalid filter structure
- invalid image encoding
- unknown layer type
- unsupported version

---

# 11. browser integration確認

自動browser環境がなければPlaywright導入を何度も繰り返さない。

可能な範囲でNode/static testを厚くする。

実ブラウザで確認できる場合は最低限:

1. raster/grid/textを混在させる
2. opacity/blend/affine/filterを設定
3. map JSON v2 export
4. mapを再生成または状態を変更
5. import
6. layer type/order/properties確認
7. text再編集
8. grid再編集
9. render一致確認
10. cell JSON v2でも同様
11. v1 map/cell JSON import確認

ブラウザ確認不能ならPR本文へ未確認項目を明記する。

---

# 12. 今回やらないこと

NEXT TASKでは以下を実装しない。

- 新しい画像編集ツール
- unified previewの編集化
- preview UIの大規模改修
- BroadcastChannelでmap/layer/toolを同期
- `index.html` と `editor.html` の全面統合
- unified undo
- TOOL workspace persistence
- external AI API
- React/Vue等への全面移植
- `editor.html` 全面書き直し

---

# 13. NEXT TASK 受け入れ条件

1. inverse visual adapter / import normalizationが存在する
2. map visual JSON v2を非破壊exportできる
3. v2 map importでCELL layersが復元される
4. raster layerがrasterとして復元される
5. grid layerがgridとして復元される
6. text layerがtextとして復元され再編集できる
7. layer orderが一致する
8. layer nameが一致する
9. visible / opacity / blend modeが一致する
10. affineが一致する
11. filter stackと順序が一致する
12. baked cell rasterが一致する
13. editor current layer metadataを保存する設計なら意味的に復元される
14. cell JSON v2が非破壊round-tripする
15. v1 map JSONを引き続きimport可能
16. v1 cell JSONを引き続きimport可能
17. forward/inverse Node round-trip test成功
18. 既存 `node --test` 全成功
19. `node test/p0-static-check.mjs` 成功
20. `git diff --check` 成功
21. `doc/current-spec.md` 更新
22. `doc/progress.md` 更新
23. 既存 unified preview / current-cell sync のtestを壊さない

---

# 14. NEXT TASK完了後

次の候補順:

1. unified v2 import/export UIを実editor導線へ接続
2. gameplay + visual の編集導線を段階統合
3. unified previewから安全な編集画面遷移
4. shared current cellを軸にpanel導線を統合
5. open PR #19/#21/#22/#24 の整理・close
6. 実ブラウザ回帰テスト基盤を利用可能な環境で追加
7. 必要性が出た範囲だけ `editor.html` をmodule分割

全面統合は最後に行う。

---

# 15. PR運用

このタスクは **inverse serialization + editor map/cell JSON v2** を1つの検証可能な機能単位として1 PRにまとめてよい。

数行修正ごとにPRを分けない。

一方、次を同じPRに混ぜない。

- gameplay UI統合
- preview編集化
- AI API
- 大規模UI redesign

PR本文には必ず以下を記載する。

1. forwardで保存するfields
2. inverseで復元するfields
3. intentionally excluded runtime/workspace fields
4. visual JSON v2 format
5. unified v2との関係
6. v1 compatibility
7. layer ID collision/remap strategy
8. tests
9. browser確認済み項目
10. browser未確認項目
11. known limitations

---

# 16. Codex完了報告

作業完了時は以下を報告する。

1. 実装内容
2. 変更ファイル
3. visual JSON v2 schema / DTO
4. forward adapter変更点
5. inverse adapter設計
6. raster / grid / text別の復元方法
7. editor metadataの扱い
8. v1 compatibility
9. ID remap方針
10. tests結果
11. 実ブラウザ確認の有無
12. 未確認項目
13. 既知の制限
14. 次に進むべき作業
