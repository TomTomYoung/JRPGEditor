# DQ1Editor 開発進捗

最終調査日: 2026-09-03 (JST)
対象ブランチ: `master`

## 1. 現在地

確認時点の `master` HEAD:

- `d6fd9256d1ceaeec3d70c176deff73d6cf219b0f`
- PR #31 merge
- `Add unified map v2 + image-mode features and minimal Node static tests`

現在のDQ1Editorは大きく3層に分かれています。

1. `index.html`
   - DQ1風マップの gameplay / logical data 編集
2. `editor.html`
   - map / cell visual layer 編集
   - image asset / pixel editing
3. `src/unified-map.mjs`
   - gameplay と visual を将来統合するための UI 非依存 v2 data model / migration / validation 基盤

画像編集機能はかなり揃いました。現在の主要課題は **live editor state の非破壊 serialization** と、その後の gameplay / visual 統合です。

---

## 2. 既存 visual editor の到達点

`editor.html` には以下が実装済みです。

### map / cell editing

- map mode / cell mode
- cell resolution / map size / zoom
- selecting cell / current cell 分離
- CELL layer stack
- TOOL layer stack
- raster / grid / text layer
- unified current layer routing
- opacity / blend mode / visibility
- affine transform / gizmo
- non-destructive filter stack
- bake workflow
- map / cell image import/export

### image mode

PR #29〜#31 で以下まで実装済みです。

- PNG / JPEG / WebP load
- single file / multi-file D&D
- `webkitdirectory` asset folder
- thumbnail asset browser
- nearest / bilinear resampling
- simple quantization
- median cut
- custom palette nearest mapping
- Floyd–Steinberg dithering
- alpha handling
- pen / eraser / picker / fill / line / rect
- rectangular selection
- selection move
- internal copy / paste
- flip horizontal / vertical
- rotate ±90°
- exact RGB replace
- matching color to transparent
- Undo / Redo
- PNG export
- image JSON round-trip
- image -> current CELL raster layer
- image -> TOOL raster layer

画像編集の基本機能追加は一旦完了扱いとします。

---

## 3. PR #31: unified map v2 foundation

PR #31 で `src/unified-map.mjs` と `doc/unified-editor-design.md` が追加されました。

### unified format

- `format: "dq1editor-map"`
- `version: 2`
- `metadata`
- `size`
- `gameplay`
- `cells[]` gameplay cells
- `visual`
- `visual.cells[]`

### 実装済み関数

- `validateUnifiedMap`
- `assertUnifiedMap`
- `serializeUnifiedMap`
- `parseUnifiedMap`
- `migrateGameplayMap`
- `migrateVisualMap`
- `mergeLegacyMaps`

### migration

- legacy gameplay JSON -> unified v2
- legacy `editor.html` visual map JSON v1 -> unified v2
- gameplay / visual legacy JSON の size 一致時 merge

### tests

`test/unified-map.test.mjs` に Node built-in test runner を使ったテストを追加。

- validation
- gameplay migration
- visual migration
- legacy merge
- JSON round-trip

`test/p0-static-check.mjs` では引き続き以下を確認します。

- inline JavaScript syntax
- duplicate HTML id
- required controls

PR #31 ではこれらが成功しています。

---

## 4. 重要: unified v2 と editor serialization はまだ接続されていない

PR #31 により unified format の**純粋データ層**はできましたが、`editor.html` の既存 map / cell JSON I/O はまだ旧方式です。

### 現行 map JSON export

現行コードは概ね次です。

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

各 cell の composite canvas を PNG 化して保存するため、保存時に layer stack は flatten されます。

### 現行 cell JSON export

同様に cell 単体も:

```js
{
  version: 1,
  n,
  cx,
  cy,
  data: mapCells[index].canvas.toDataURL("image/png")
}
```

であり、editable layer structure は保存されません。

### 現時点で失われる情報

- layer id
- type
- order
- name
- visible
- opacity
- blendMode
- affine
- filter stack
- text metadata
- `cellCurrentId`
- raster/grid layer の個別内容

したがって、**`src/unified-map.mjs` の存在だけでは editor の非破壊保存問題は解決していません。**

---

## 5. unified v2 の現在の限界

`src/unified-map.mjs` は統合形式の骨格として有効ですが、まだ runtime editor adapter ではありません。

現在未実装:

- `editor.html` live state -> serializable visual layer model
- serializable visual layer model -> `editor.html` live state
- raster/grid/text 各 layer の完全 round-trip
- affine/filter/opacity/blend/text の round-trip
- cell current layer の復元
- imported layer id の collision handling
- `index.html` live state adapter
- unified v2 をUIから import/exportする導線
- read-only unified preview

また validator は format / coordinates / raster content 等の基礎検証が中心で、layer の全編集属性を厳密に検証する段階にはまだ到達していません。

---

## 6. テスト状況

### 自動で確認済み

- Node static check
- duplicate ID check
- unified v2 migration unit tests
- unified v2 JSON semantic round-trip

### 未確認 / 弱い

ブラウザ自動化環境がないため、実UI E2Eは依然弱いです。

- image D&D
- folder chooser
- pixel tools の長い操作列
- image -> CELL / TOOL transfer
- affine / filter / bake UI 回帰
- map / cell JSON live round-trip
- unified format UI integration

Playwright導入が環境要因で失敗する場合、同じ導入試行を繰り返すより純粋関数のNode testsを増やす方を優先します。

---

## 7. open PR

旧PRとして以下が残っています。

- #19 `Improve layer scope routing and serialization fidelity`
- #21
- #22
- #24

#21/#22/#24 は既に master に取り込まれた機能と重複する旧ブランチの可能性が高いです。

#19 は serialization 関連のアイデアを含むため参照価値はありますが、現在の master から大きく乖離しています。**そのまま merge せず、必要な考え方だけを現行コードへ移植する対象**とします。

---

## 8. 現在の優先順位

1. **editor live visual state の非破壊 serialization / deserialization**
2. raster / grid / text + affine / filter / opacity / blend / text の round-trip tests
3. legacy visual JSON v1 backward compatibility
4. visual serializer と `src/unified-map.mjs` の adapter 接続
5. `index.html` gameplay state adapter
6. read-only unified preview
7. unified import/export UI
8. 最後に入口 / UI 統合

`index.html` と `editor.html` の全面マージはまだ行いません。

---

## 9. 現在の評価

画像素材制作機能は実用域に近づいています。またPR #31で gameplay / visual 統合のデータ設計も始まりました。

ただし現在は、

```text
editor runtime layer state
        ↓  未接続
non-destructive visual serialization
        ↓
unified map v2
```

の中央部分が欠けています。

次の実装では新しい画像機能を増やすより、この保存・復元経路を完成させることが最優先です。
