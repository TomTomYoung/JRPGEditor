# DQ1Editor 現状仕様

最終更新: 2026-09-03 (JST)
対象: `master`
実装基準: PR #33 merge `d01dd975e8e8f113a619d6d3d95d42282859ff1a`

## 1. 全体構成

DQ1Editorは現在、3つのブラウザUIと複数のUI非依存moduleで構成されています。

| ファイル | 主目的 |
|---|---|
| `index.html` | gameplay / logical map編集 |
| `editor.html` | visual layer / pixel asset編集 |
| `unified-preview.html` | unified dataのread-only表示、migration確認、import plan確認 |

共通処理は `src/*.mjs` へ段階的に分離しています。

主要module:

- `src/unified-map.mjs`
- `src/unified-map-adapters.mjs`
- `src/unified-preview-model.mjs`
- `src/unified-preview.mjs`
- `src/cell-selection-channel.mjs`
- `src/unified-export-browser.mjs`
- `src/unified-import-preview.mjs`
- `src/unified-import-plan.mjs`

`index.html` と `editor.html` はまだ1つの編集UIには統合されていません。

ただし現在は、

- unified v2 data model
- legacy migration
- editor-state → unified v2 adapter
- unified JSON export
- read-only preview
- migration preview
- target別application plan
- current-cell座標同期

まで実装済みです。

統合JSONからeditor stateへの**実書戻し**は未完成です。

---

# 2. `index.html`

## 2.1 目的

DQ1風タイルマップのgameplay情報を編集します。

## 2.2 map metadata

- `map_id`
- `name`
- `type`
- `tileset`
- `bgm_id`
- `encounter_enabled`
- `default_encounter_rate`
- `encounter_tables`
- `start_position`

`type`:

- overworld
- town
- castle
- dungeon
- interior

## 2.3 cell gameplay fields

基本:

- `x`
- `y`
- `tile_id`
- `terrain`
- `passable`

任意:

- `encounter_zone`
- `encounter_rate`
- `damage_per_step`
- `event`

## 2.4 terrain

- grass
- forest
- desert
- mountain
- water
- swamp
- bridge
- town
- castle
- cave
- barrier
- stairs
- floor
- wall

## 2.5 event

対応type:

- npc
- chest
- sign
- door
- stairs / warp
- boss
- inn
- shop
- healer
- quest_flag

## 2.6 editing tools

- tile paint
- rectangle fill
- start-position tool
- picker

shortcut:

- `1`: paint
- `2`: rectangle
- `3`: start position
- `4`: picker

## 2.7 validation

- Ajv 8
- JSON Schema draft 2020-12
- `CELL_SCHEMA`
- `MAP_SCHEMA`

## 2.8 legacy I/O

- YAML import/export
- JSON import/export

## 2.9 unified v2 export

PR #33時点で以下があります。

- `統合JSON書き出し`
- `統合プレビューへ送る`

`adaptGameplayEditorState()` を通して現在のgameplay stateをunified v2へ変換します。

visual側は空のvisualを持つsnapshotとなります。

現時点ではunified JSONを `index.html` のgameplay stateへ実際にapplyするUIは未完成です。

---

# 3. `editor.html`

## 3.1 目的

セル単位のvisual layer、tool layer、pixel assetを扱うvisual editorです。

基本方針は、明示的にbake / destructive operationを実行するまで編集可能なlayer stateを保持することです。

## 3.2 modes

- map
- cell
- image

### map mode

マップ全体を表示。

### cell mode

current cellを拡大表示。

### image mode

map/cell layer stateとは分離したpixel asset workspace。

## 3.3 map settings

- cell resolution `n × n`: 4〜128
- cols / rows: 1〜64
- zoom
- bilinear toggle
- background color
- map grid
- cell grid

## 3.4 layer scopes

### CELL

各cellが独自の `layers[]` と `cellCurrentId` を保持します。

### TOOL

bake用の一時layer群です。

current cellに追従します。

## 3.5 layer types

- raster
- grid
- text

概念的なlayer record:

```text
id
type
scope
cx / cy
name
visible
opacity
blendMode
canvas / ctx
affine
filters
filterCache
text
```

## 3.6 current layer

管理値:

- `cell.cellCurrentId`
- `toolCurrentId`
- `globalCurrent = { scope, id }`

CELL / TOOL間でfallbackと同期を行います。

## 3.7 affine

- translation
- scale
- rotation
- shear X/Y
- mirror X/Y
- center pivot
- gizmo

runtimeでは2D affine matrix `a,b,c,d,e,f` を保持します。

## 3.8 filters

non-destructive stack:

- grayscale
- binarize
- erosion
- dilation
- gaussian

filter cacheはruntime cacheであり、永続dataそのものではありません。

## 3.9 opacity / blend

- opacity: 0〜1
- blend mode: Canvas 2D composite operation
- default: `source-over`

## 3.10 bake

- selected tool layer → cell non-destructive bake
- selected tool layer → bake + source delete
- all visible tool layers → bake
- alpha respect toggle

## 3.11 text layer

最低限:

- string
- font
- color

text typeはrasterとは別typeとして扱います。

---

# 4. image mode

## 4.1 input

- PNG
- JPEG
- WebP
- file input
- drag & drop
- `webkitdirectory`
- asset thumbnail list
- 最大500asset

## 4.2 pixelation

- output width / height
- aspect lock
- nearest neighbor
- bilinear
- simple quantization
- median cut
- custom palette nearest mapping
- 4 / 8 / 16 / 32 / 64 / 256 colors
- Floyd–Steinberg dithering
- alpha handling

## 4.3 editing

- pen
- eraser
- picker
- fill
- line
- rectangle
- selection
- selection move
- copy / paste
- flip H / V
- rotate ±90°
- exact RGB replace
- matching color → transparent
- Undo / Redo

## 4.4 palette

- extracted palette
- custom palette
- add / edit / remove
- current imageから抽出

## 4.5 output

- PNG
- image JSON

image JSONではRGBAと画像編集設定をround-tripします。

## 4.6 layer transfer

明示操作で:

- image → current CELL raster layer
- image → TOOL raster layer

へnearest-neighborで転送します。

image workspace自体は転送後も保持します。

---

# 5. legacy visual map/cell I/O

`editor.html` の既存map/cell JSON UIはversion 1のflattened形式です。

## map v1

概念:

```text
version: 1
n
cols
rows
backgroundColor
showGrid
showCellGrid
cells[] = composite PNG data URL
```

## cell v1

概念:

```text
version: 1
n
cx
cy
data = composite PNG data URL
```

この形式では元のCELL layer stackは保存されません。

失われる代表例:

- layer type
- layer order
- layer name
- visibility
- opacity
- blend mode
- affine
- filters
- text metadata
- individual raster/grid content
- `cellCurrentId`

したがってlegacy v1から非破壊layer stateを復元することはできません。

---

# 6. unified map v2

format:

```text
format: dq1editor-map
version: 2
```

主要構造:

```text
Map
 ├─ metadata
 ├─ size
 ├─ gameplay
 ├─ cells[]          gameplay cells
 └─ visual
     ├─ cell_resolution
     ├─ background
     └─ cells[]
         ├─ baked
         └─ layers[]
```

## 6.1 visual layer in unified v2

現行forward adapterは少なくとも以下を扱います。

- raster
- grid
- text
- id
- visible
- opacity
- blend mode
- affine
- filter stack
- raster/grid content
- text string / font / color

## 6.2 migration

対応済み:

- legacy gameplay JSON → unified v2
- legacy visual map v1 → unified v2
- gameplay + visual legacy merge

legacy visualからは存在しないlayer stackを捏造しません。

---

# 7. unified preview

`unified-preview.html` はread-onlyです。

## 7.1 display

座標単位で:

- baked image
- tile ID
- terrain
- passable
- event
- encounter zone
- layer count

を確認できます。

## 7.2 migration preview

`src/unified-import-preview.mjs` により、apply前に次を確認します。

- source format
- version
- size
- migration changes
- missing information
- validation errors

対応source:

- unified v2
- legacy gameplay
- legacy visual
- unknown / invalid

## 7.3 application plan

`src/unified-import-plan.mjs` によりtarget別のplanを生成します。

対象:

- gameplay
- visual

planは概ね:

- replace
- preserve
- decode operations
- warnings
- rejection reasons

を表します。

現時点では**plan生成のみ**で、stateへapplyしません。

---

# 8. browser integration

## 8.1 unified export

両editorからunified JSONをdownload可能です。

## 8.2 preview handoff

`src/unified-export-browser.mjs` により、明示操作時のみ:

1. unified JSONをsame-origin storageへ保存
2. `unified-preview.html` を開く
3. preview側で1回読み取る
4. storageから削除

というone-shot handoffを行います。

## 8.3 current-cell sync

`BroadcastChannel` で3画面間の `x/y` のみ同期します。

同期しないもの:

- map data
- layer state
- current layer
- tool
- Undo history

---

# 9. tests

主要Node tests:

- `test/p0-static-check.mjs`
- `test/unified-map.test.mjs`
- `test/unified-map-adapters.test.mjs`
- `test/unified-preview-model.test.mjs`
- `test/cell-selection-channel.test.mjs`
- `test/unified-export-browser.test.mjs`
- `test/unified-import-preview.test.mjs`
- `test/unified-import-plan.test.mjs`

PR #33ではこれらが成功しています。

実ブラウザE2Eは依然として限定的です。

---

# 10. 未実装 / 次段階

## 10.1 gameplay unified import apply

次の優先作業。

```text
JSON
 ↓
migration / validation
 ↓
application plan
 ↓
explicit apply
 ↓
index.html gameplay state
```

visualを変更しない片側適用とします。

## 10.2 visual unified import apply

gameplay適用とは別段階。

必要:

- PNG decode
- baked cell restore
- raster / grid / text restore
- opacity / blend / affine / filters restore
- ID collision / remap
- safe current-layer reconstruction

## 10.3 visual map/cell JSON v2

legacy v1とは別に、CELL layer stackを保持する非破壊visual formatが必要です。

## 10.4 UI統合

上記のimport/export round-tripが安定した後に検討します。

`index.html` と `editor.html` の全面統合はまだ実施しません。
