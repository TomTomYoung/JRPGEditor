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
6. `src/unified-map.mjs`
7. `test/unified-map.test.mjs`
8. serialization の参考が必要な場合のみ open PR #19 の差分

**PR #29〜#31 で image mode と unified map v2 foundation は実装済み。同じ機能を作り直してはならない。**

---

# 1. 現在の基準リビジョン

確認時点の `master` HEAD:

- `d6fd9256d1ceaeec3d70c176deff73d6cf219b0f`
- PR #31 merge

PR #31:

`Add unified map v2 + image-mode features and minimal Node static tests`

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

## 2.2 static tests

実装済み:

- `test/p0-static-check.mjs`
- inline JS parse check
- duplicate HTML id check
- required control check

## 2.3 unified map v2 foundation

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

`test/unified-map.test.mjs` に migration / validation / merge / round-trip tests がある。

`doc/unified-editor-design.md` に gameplay / visual 統合方針がある。

---

# 3. 重要: まだ解決していない問題

`src/unified-map.mjs` は純粋データモデルであり、**`editor.html` の live layer state とはまだ接続されていない。**

現行 `editor.html` の map JSON export は依然として:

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

cell JSON export も:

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

つまり map/cell JSON 保存時に editable layer state が flatten される。

失われるもの:

- layer id
- layer type
- layer order
- name
- visible
- opacity
- blendMode
- affine
- filter stack
- text metadata
- raster/grid individual content
- `cellCurrentId`

**次の作業の最優先はここを直すこと。**

---

# 4. NEXT TASK

## editor live visual state の非破壊 serialization / deserialization

新機能を増やさず、`editor.html` の CELL layer state を完全に保存・復元できる経路を作る。

### 4.1 原則

- runtime object (`CanvasRenderingContext2D`, DOM, cache object等) をJSONへ直接入れない
- JSON-safeな純粋data modelへ変換する
- import時にruntime layer recordを再生成する
- existing v1 flattened JSON は引き続き読めること
- current masterのUI挙動を壊さない
- `src/unified-map.mjs` と矛盾する別世界のモデルを作らない

### 4.2 visual serialization module

`editor.html` 内に巨大なserializerを直書きするより、UI非依存の純粋関数を `src/` 以下へ置くことを優先する。

候補:

- `src/visual-map.mjs`
- `src/editor-visual-serialization.mjs`

名前は既存命名と整合するものを選ぶ。

最低限、以下の純粋データを表現すること。

```text
visual map
 ├─ format / version
 ├─ cell_resolution
 ├─ cols / rows or size
 ├─ background
 ├─ display settings
 └─ cells[]
     ├─ x / y
     ├─ baked raster
     ├─ current_layer_id
     └─ layers[]
```

### 4.3 layer serialization

各 CELL layer について最低限保存する。

#### common

- id
- type
- name
- visible
- opacity
- blendMode
- affine
- filter stack
- order

#### raster

- editable raster content
- PNG data URL 等、現在ブラウザ内で確実に復元できる方式

#### grid

- type を raster に潰さない
- grid layer として復元可能な情報を保存
- current implementation が canvas-backed なら、必要な canvas content と semantic metadata を保存

#### text

- type を raster に潰さない
- string
- font
- color
- その他現行runtimeで編集に必要なtext metadata
- 必要なら visual fidelity 用 raster snapshot を併記してよいが、semantic text metadataを失ってはならない

### 4.4 affine

UIの一時値ではなく、layerが保持する canonical affine state を保存する。

現行 layer record が持つ実データを調査し、import後に同じ描画結果・編集状態へ戻すこと。

### 4.5 filters

保存対象:

- filter stack order
- filter type
- 各 filter parameter

保存対象外:

- filter cache
- dirty flags等、再生成可能なruntime cache

import後は cache を再生成可能な初期状態にする。

### 4.6 current layer

map export/import では各cellの `cellCurrentId` を意味的に復元する。

ただし layer ID は衝突しうる。

- whole-map replace importでは、保存IDを維持してもよいが全体一意性を検証する
- cell単体 import を既存mapへ追加・置換する場合は、必要に応じて新IDを発行する
- IDを変更した場合は `cellCurrentId` もremapする

`globalCurrent` は runtime focus なので、map dataにそのまま保存しなくてよい。import完了後に安全な current layer を再構築する。

### 4.7 baked cell raster

cell base / baked canvas も保存する。

CELL layersだけ保存して baked content を落としてはならない。

### 4.8 TOOL layers

今回の必須範囲は CELL layers と map/cell visual serialization。

TOOL layer は editor workspace state であり、統合map本体へ自動保存しない。

ただし将来保存できるようserializerの構造を閉じすぎないこと。

---

# 5. visual JSON format と unified v2 の関係

## 5.1 fake gameplay を作らない

`editor.html` は gameplay data を持っていない。

そのため、editor単体の保存UIで unified map v2 を出すためだけに、**偽の `tile_id` / terrain / passable を大量生成して正式gameplay dataのように扱ってはならない。**

legacy migration helperの安全なdefault生成と、live editor saveは別問題である。

## 5.2 推奨構成

まず editor 専用の versioned visual serialization を定義し、その純粋visual dataを unified v2 の `visual` sectionへ変換できる adapter を持たせる。

例:

```text
editor runtime
   ↓
visual map v2 / visual DTO
   ↓ adapter
unifiedMap.visual
```

専用format名を使う場合は、例えば:

```text
format: "dq1editor-visual-map"
version: 2
```

のように unified map と明確に識別する。

ただし最終命名は `doc/unified-editor-design.md` と整合させ、仕様文書も更新すること。

---

# 6. backward compatibility

## 6.1 map JSON v1

現在の flattened format:

```text
version: 1
n / cols / rows
cells[] = PNG data URL
```

を引き続き読み込めること。

import時は:

- baked rasterとして復元
-存在しないlayer stackを捏造しない
- 情報損失が旧format由来であることをコード上明確にする

## 6.2 cell JSON v1

現在の:

```text
version: 1
n / cx / cy
data = PNG data URL
```

も引き続き読めること。

---

# 7. tests

この作業はブラウザE2Eより、まず純粋serializerのNode testsを厚くする。

最低限追加するfixture:

### raster layer fixture

- non-default opacity
- non-default blendMode
- affineあり
- filter複数

### grid layer fixture

- gridとしてround-trip

### text layer fixture

- string
- font
- color
- affine
- filter

### multi-layer cell

- 3種類混在
- layer order確認
- current layer確認

### map

- 複数cell
- baked raster + layers混在
- empty cell

### legacy

- map v1 import
- cell v1 import

### invalid input

- unsupported version
- invalid image encoding
- duplicate layer IDs
- invalid layer type
- invalid affine/filter data

完了条件:

```text
export state A
→ parse/import
→ reconstruct state B
→ export state B
```

で runtime cache を除く意味的データが同一であること。

---

# 8. `src/unified-map.mjs` の補強

visual serializerを接続する際、必要なら `validateUnifiedMap` の layer validation を強化する。

最低限検討:

- layer id
- type
- visible
- opacity range
- blend mode string
- affine shape
- filters array
- raster content encoding
- text metadata

ただし validator拡張だけして、editor live serializationを後回しにしてはならない。

主目的は **editorで保存したものをeditorで非破壊に復元できること**。

---

# 9. 今回はやらないこと

NEXT TASKでは以下を実装しない。

- `index.html` と `editor.html` の全面統合
- read-only unified preview
- gameplay編集UIの移植
- unified undo
- TOOL workspace persistence
- external AI API
- 新しい画像編集ツール
- React/Vue等への移植
- editor.html全面リファクタ

serializer完成後に次へ進む。

---

# 10. NEXT TASK の受け入れ条件

1. map visual JSON v2相当を非破壊exportできる
2. exportしたmapをimportすると CELL layers が復元される
3. raster layerが復元される
4. grid layerがgridとして復元される
5. text layerがtextとして復元され編集可能
6. layer orderが一致
7. visible / opacity / blendModeが一致
8. affineが一致
9. filter stackと順序が一致
10. baked cell rasterが一致
11. cell current layerが意味的に復元される
12. v1 map JSONを引き続きimport可能
13. v1 cell JSONを引き続きimport可能
14. Node round-trip tests成功
15. `node test/p0-static-check.mjs` 成功
16. `node --test` 成功
17. `git diff --check` 成功
18. `doc/current-spec.md` を実装仕様に更新
19. `doc/progress.md` を更新

---

# 11. 次の段階

NEXT TASK完了後の順序:

1. editor visual DTO <-> unified v2 `visual` adapter
2. `index.html` gameplay state adapter
3. gameplay + visual の read-only unified preview
4. unified import/export UI
5. cell selection同期
6. 最後に入口/UI統合

---

# 12. PR運用

このタスクは serialization の1機能単位として **1 PRにまとめてよい**。

途中の数行修正ごとにPRを分けない。

ただし unified preview や gameplay adapter まで同じPRへ混ぜない。

PR本文には必ず以下を記載する。

1. serialized fields
2. intentionally excluded runtime fields
3. v1 migration behavior
4. ID collision strategy
5. tests
6. browser未確認項目
7. known limitations

---

# 13. Codex完了報告

作業完了時は以下を報告する。

1. 実装内容
2. 変更ファイル
3. visual JSON v2 / DTO構造
4. layer type別の保存方式
5. v1 compatibility
6. ID remap方針
7. tests結果
8. 実ブラウザ確認の有無
9. 未確認項目
10. 次に進むべき作業
