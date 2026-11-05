# DQ1Editor 現状仕様

最終更新: 2026-11-05 (JST)
対象: `master`

作業引継ぎは `doc/HANDOFF.md` を先に読む。

[全体進捗](./project-status.md)に、素材の到達点・エディターの残作業・次工程・最新CIをまとめました。素材の棚卸し対象はPR #106反映後のmaster `5f7302012699e4f51f505520f52aa70ccc774173` です。

[PR #106](https://github.com/TomTomYoung/DQ1Editor/pull/106) の最終head `49e10138a2f059e1decfb9359258e3d7ab9642a6` で全体Node153件・素材管理ブラウザ23件・子供/魔術師専用検証が成功しました。反映後masterのNode workflowも成功しています。対象headと実行リンクは[全体進捗の検証欄](./project-status.md#最新の検証)へ記録しました。

以下は2026-09-05時点の主要実装・テスト基準の履歴です。当時のvisual専用map/cell出力はversion 1でした。現在は[編集用v2](./visual-document-v2.md)で保存し、v1も読み込めます。Track Cの現行仕様は[タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)を参照してください。

overall master確認基準（当時）:

```text
9cda49dfb94180c327fc1f98c45cdd48fc695a6c
```

Node tests workflow run #111 (`33963398550`) success。**116 tests / 116 pass / 0 fail**。

Track C runtime基準:

```text
0f959dc57a8054a36a87af0c42dd3d875ab15005  PR #37 merge
```

unified editor主要実装基準:

```text
PR #38 merge 9cda49dfb94180c327fc1f98c45cdd48fc695a6c
```

## 1. 全体構成

現在の主要UI:

素材管理の `assets.html` と5地域の表示見本 `minimum-maps.html` もあります。素材管理の現行仕様は第17節、配置見本の範囲は[最小構成](./minimum-region-maps-r001.md)を参照します。

| ファイル | 主目的 |
|---|---|
| `index.html` | gameplay / logical map編集 |
| `editor.html` | visual layer / pixel asset / monster asset編集 |
| `tileset.html` | tileset / map chip / atlas専用編集 |
| `unified-preview.html` | unified dataのread-only表示、migration/import plan確認 |

主要module:

- `src/unified-map.mjs`
- `src/unified-map-adapters.mjs`
- `src/unified-preview-model.mjs`
- `src/unified-preview.mjs`
- `src/cell-selection-channel.mjs`
- `src/unified-export-browser.mjs`
- `src/unified-import-preview.mjs`
- `src/unified-import-plan.mjs`
- `src/unified-gameplay-import.mjs`
- `src/unified-visual-import.mjs`
- `src/tileset-model.mjs`
- `src/tileset-validation.mjs`
- `src/tileset-legacy-adapter.mjs`
- `src/tileset-slicer.mjs`
- `src/tileset-packer.mjs`
- `src/tileset-atlas.mjs`
- `src/tileset-browser.mjs`
- `src/pixel-editor-core.mjs`
- `src/tileset-map-refs.mjs`

主要asset data:

- `assets/monsters/manifest.json`
- `assets/monsters/roster.json`
- `assets/monsters/reviews/review-2026-09-04.json`

`index.html` と `editor.html` はまだ1つの編集UIへ全面統合していない。

---

## 2. `index.html` — gameplay editor

### metadata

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

### gameplay cell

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

### terrain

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

### event type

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

### tools

- paint
- rectangle
- start position
- picker

shortcut:

- `1`: paint
- `2`: rectangle
- `3`: start position
- `4`: picker

### validation / I/O

- Ajv 8
- JSON Schema draft 2020-12
- YAML import/export
- JSON import/export
- unified v2 JSON export
- unified preview handoff

### unified import apply

- unified/legacy gameplay → preview/plan → 明示Apply
- candidateをeditor schemaでvalidation後にatomic replace
- visual/editor stateを保持
- size mismatch / cross-domain / schema invalidをreject

`src/unified-gameplay-import.mjs` と `test/unified-gameplay-import*.test.mjs` で検証する。

---

## 3. `editor.html` — visual editor

### modes

- map
- cell
- image

### map settings

- cell resolution `n × n`: 4〜128
- cols / rows: 1〜64
- zoom
- bilinear
- background
- map grid
- cell grid

### layer scopes

#### CELL

各cell:

- `layers[]`
- `cellCurrentId`

#### TOOL

bake用一時layer。

### layer types

- raster
- grid
- text

概念的record:

```text
id
type
scope
cx/cy
name
visible
opacity
blendMode
canvas/ctx
affine
filters
filterCache
text
```

### current layer

- `cell.cellCurrentId`
- `toolCurrentId`
- `globalCurrent = { scope, id }`

### affine

- translation
- scale
- rotation
- shear X/Y
- mirror X/Y
- center pivot
- gizmo

runtime matrix:

```text
a,b,c,d,e,f
```

### filters

- grayscale
- binarize
- erosion
- dilation
- gaussian

filter cacheはruntime cacheで、永続データではない。

### opacity / blend

- opacity 0〜1
- Canvas 2D composite operation
- default `source-over`

### bake

- selected TOOL → CELL bake
- selected TOOL → bake + source delete
- visible TOOL all bake
- alpha respect

### text

最低限:

- string
- font
- color

text typeをrasterへ暗黙flattenしない。

---

## 4. image mode

### input

- PNG
- JPEG
- WebP
- file input
- drag & drop
- `webkitdirectory`
- thumbnail asset list
- 最大500asset

### pixelation

- output width/height
- aspect lock
- nearest
- bilinear
- simple quantization
- median cut
- custom palette nearest mapping
- 4/8/16/32/64/256 colors
- Floyd–Steinberg
- alpha handling

### editing

- pen
- eraser
- picker
- fill
- line
- rectangle
- selection
- selection move
- copy/paste
- flip H/V
- rotate ±90°
- exact RGB replace
- matching color → transparent
- Undo/Redo

### palette

- extracted palette
- custom palette
- add/edit/remove
- current imageから抽出

### output

- PNG
- image JSON

### layer transfer

- image → current CELL raster
- image → TOOL raster

image workspaceはlayer transfer後も保持する。

---

## 5. Monsters repository browser

`editor.html` image modeにリポジトリ内monster browserがある。

source:

```text
assets/monsters/manifest.json
```

現在のsource切替:

- `現在採用版` = `approved_path`
- `作業版 generated` = `path`
- `640版` = `assets/monsters/large/640/<id>.png`

機能:

- name / ID / tag検索
- family / status filter
- thumbnail
- source/revision表示
- working/approved PNGのバイト比較
- `working≠approved` / `working=approved` 表示
- changed-only filter
- diff summary
- Review queueの「次の変更あり」
- selected sourceをimage modeへ読込

`source_kind` は `approved` / `working` / `large640`。

---

## 6. monster approval / revision

現在の正式状態:

```text
approved 40 / 40
rejected  0 / 40
current revision r001 × 40
r002+ 0
large/640 40 / 40
```

asset層:

```text
generated/<batch>/<id>.png = working source
approved/<id>.png          = current accepted
revisions/rNNN/<id>.png    = immutable accepted snapshot
large/640/<id>.png         = current approved派生640版
```

差し替えは `scripts/monster-revision.mjs` の status / plan / approveで管理し、ユーザー明示採用なしにrevisionを進めない。

---

## 7. Monster Review queue

review decisionとmanifest approvalは別。

現在のbrowser review stateはv2でworking画像fingerprintへ紐づく。

- working画像変更後の旧判定はstaleとして保持
- stale判定はUI上未判定扱い
- 再レビュー時に旧判定をhistoryへ退避
- review JSON exportはv2
- importはv1/v2両対応
- approved済み個体もworking版を再レビュー可能

2026-09-04一次レビュー時のcandidate/hold記録は品質評価履歴であり、現在の正式採用状態を表さない。全40体はユーザー判断で正式採用済み。

---

## 8. monster PNG / approved set validation

monster testsはPNG signature/IHDRだけでなくIDAT zlib展開まで確認する。approved setについては current approved と current revision snapshot の一致、40体全採用、revision path整合等も検証する。

---

## 9. legacy visual map/cell I/O

現行 `editor.html` は[編集用v2](./visual-document-v2.md)で保存します。以下は現在も読み込める旧version 1形式です。

### map v1

```text
version: 1
n
cols
rows
backgroundColor
showGrid
showCellGrid
cells[] = composite PNG
```

### cell v1

```text
version: 1
n
cx
cy
data = composite PNG
```

この形式からは元のCELL layer stackを復元できない。

失われる代表例:

- layer type/order/name
- visible
- opacity
- blend
- affine
- filters
- text metadata
- individual raster/grid content
- `cellCurrentId`

---

## 10. unified map v2

format:

```text
format: dq1editor-map
version: 2
```

概念:

```text
Map
 ├─ metadata
 ├─ size
 ├─ gameplay
 ├─ cells[]
 └─ visual
     ├─ cell_resolution
     ├─ background
     └─ cells[]
         ├─ baked
         └─ layers[]
```

root `cells[]` はgameplay semantics。

`visual.cells[]` はvisual state。

互いから暗黙推測しない。

---

## 11. unified forward adapter

`src/unified-map-adapters.mjs`:

- `adaptGameplayEditorState`
- `adaptVisualEditorState`
- combine

visualで保持:

- baked
- raster/grid/text
- id
- visible
- opacity
- blend
- affine
- filters
- raster/grid content
- text string/font/color

DOM依存を避けるためCanvas serializationはcallback注入。

---

## 12. unified preview / import / apply

`unified-preview.html` はread-only。

`src/unified-import-preview.mjs`:

- v2 / legacy gameplay / legacy visual / unknown
- version / size / migration changes / defaults / information loss / validation error

`src/unified-import-plan.mjs`:

- gameplay / visual target
- replace/preserve
- decode operations
- warnings / rejection reasons
- size mismatch / cross-domain legacy reject

actual apply:

- `src/unified-gameplay-import.mjs`: gameplay plan→candidate→validation→detached state
- `index.html`: 明示Apply、atomic map assignment、visual/editor state保持
- `src/unified-visual-import.mjs`: visual plan→async PNG decode→detached candidate
- `editor.html`: 明示Apply、CELL runtime reconstruction、rollback、gameplay保持

**gameplay/visual actual applyは両方実装済み。** visual専用map/cell JSON v2による非破壊保存も実装済みです。

---

## 13. browser integration

### unified export

`index.html` / `editor.html` からunified JSON download可能。

### explicit import apply

- gameplay: `gameplayUnifiedImportFile` → preview/plan → `applyGameplayUnifiedImport`
- visual: `visualUnifiedImportFile` → plan → `visualUnifiedImportApply`
- file selection/previewだけではstateを変更しない
- rejection/decode/validation failure時はpartial mutationを残さない

### preview handoff

`src/unified-export-browser.mjs`: same-origin storage → preview open → one-shot consume → cleanup。

### current-cell sync

`BroadcastChannel`で3画面の `x/y` のみ同期。map data/layers/current layer/tool/Undoは同期しない。

---

## 14. tests

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

PR #38 merge後 Node tests workflow run #111 (`33963398550`) success。**116/116 pass**。

主要unified apply tests:

- `unified-gameplay-import.test.mjs`
- `unified-gameplay-import-browser.test.mjs`
- `unified-visual-import.test.mjs`
- `unified-visual-import-browser.test.mjs`

主要tileset tests:

- model / validation / legacy adapter / slicer / packer / atlas
- pixel-editor-core / browser static / manifest consumer / map refs
- io / animation / autotile

browser実E2Eは限定的。pure Node tests + static assertionsが中心。

---

## 15. 未実装 / 次段階

### Track A直近

[visual専用の保存・復元](./visual-document-v2.md)は実装済みです。[統合JSONの編集と再書き出し](./unified-editor-design.md#統合jsonの編集と再書き出し)を実装しました。旧形式入力とファイル切替のブラウザ試験を追加しました。旧画像JSONの平坦配列・二次元配列・空セルを同じように読み込めます。透明セルを除外する切り出しも実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠への移動・複製・空白追加も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。次は選択タイルの整列・均等配置です。

### Track B直近

基盤は完成済み。実際にworking差し替え指示が来た個体だけ次revisionへ進める。r002+採用後は640派生版を再ビルドする。

### Track C直近

空白追加・複製・画像の切り出しは、Manifestに記録した最終発行IDの続きから採番します。削除は明示選択された全マップで参照が0件のときだけ可能です。アトラスではドラッグ移動、寸法変更、行・列の追加に対応しました。 [完全に透明なセルの除外](./tileset-atlas-editor-spec.md#透明セルの除外)も切り出し時に選べます。 [隣接タイルの継ぎ目プレビュー](./tileset-atlas-editor-spec.md#隣接タイルの継ぎ目プレビュー)では周囲8方向を指定できます。 [アトラスの空き枠](./tileset-atlas-editor-spec.md#アトラスの空き枠)を選んだ配置にも対応しました。 [複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)ではドラッグ・移動量指定・空き枠への配置を使えます。 [タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)に保存形式と参照確認の範囲を記載します。

---

## 16. Track C — tileset / map chip / atlas editor

状態: **C0〜C7とタイルID・削除・アトラスの追加要件を実装済み。**

PR #34 — C0: model / validation / legacy adapter。

PR #35 — C1: slicer / deterministic row-major packing / atlas rect core。

PR #36 — C2/C3/C4 baseline: `tileset.html` / pixel editor / manifest consumer。

PR #37 — C5/C6/C7主要機能:

- `packCompact()` / power-of-two
- map usage count
- duplicate / tile PNG export / multi-select arrangement
- usage情報がある場合のreferenced delete拒否
- deterministic ZIP bundle
- animation validation / CRUD / frame resolution
- explicit bitmask-4 autotile rules / gameplay brush

重要不変条件:

- tile IDとatlas rectは分離
- reorder / move / repack / compactでtile IDを変更しない
- legacy row-major互換を維持
- gameplay semanticsをvisual tileから推測しない
- deleted IDを自動再利用しない

空白追加・複製・画像の切り出しは、Manifestに記録した最終発行IDの続きから採番します。削除は明示選択された全マップで参照が0件のときだけ可能です。アトラスではドラッグ移動、寸法変更、行・列の追加に対応しました。

仕様: `doc/tileset-atlas-editor-spec.md`
Codex工程指示: `doc/codex-track-c-instructions.md`
### 16.1 PR #34〜#37の機能履歴

以下はPR #34〜#37時点の機能履歴です。

PR #34 — C0:

- `dq1editor-tileset` version 1 manifest model
- stable logical tile ID
- manifest validation / parse / serialize
- duplicate ID / overlap / bounds validation
- legacy fixed-grid row-major adapter

PR #35 — C1:

- `sliceImageGrid()`
- `assignSliceIds()`
- `packRowMajor()`
- `moveTileRect()`
- `swapTileRects()`
- `applyAtlasLayout()`
- `buildAtlasPixels()`

PR #36 — C2/C3/C4 baseline:

- `tileset.html`
- `src/tileset-browser.mjs`
- `src/pixel-editor-core.mjs`
- `src/tileset-map-refs.mjs`
- manifest+atlas import/export
- slicer UI
- atlas preview / coordinate move / swap / row-major repack
- chip editor / history / selection / copy-paste / 3×3 repeat
- `index.html` legacy/manifest dual consumer
- stable ID → rect rendering

PR #37 — C5/C6/C7主要機能:

- `packCompact()` / power-of-two option
- map usage count
- tile duplicate / individual chip export / multi-select arrangement
- usage情報がある場合のreferenced delete拒否
- `src/tileset-io.mjs`: deterministic stored ZIP + tileset bundle
- `src/tileset-animation.mjs`: animation validation / CRUD / frame resolution
- `src/tileset-autotile.mjs`: explicit bitmask-4 rules / affected-neighbor brush
- `index.html`: animation frame rendering / explicit autotile brush
- manifest validationへanimation/autotile検証統合

重要不変条件:

- tile IDとatlas rectは分離
- reorder / move / repack / compactでtile IDを変更しない
- legacy row-major変換時は既存tile IDを維持
- gameplay semanticsをvisual tileから推測しない
- deleted IDを自動再利用しない

現時点の仕様gap:

`index.html` はlegacy grid PNG consumerとmanifest tileset consumerの両方に対応する。manifest modeはlogical tile IDをrectへ解決し、missing referenceを警告する。

C2 UI、C3 pixel editor、C4 index consumerまで完了。

C5はcompact packing、power-of-two option、map usage count、usage情報で参照が判明した場合のdelete拒否、duplicate、individual chip export、multi-select rect arrangement、ZIP/source bundleまで完了。C6はanimation validation、編集、preview、gameplay renderingまで完了。C7はexplicit bitmask-4 rule編集とgameplay autotile brushまで完了。

仕様: `doc/tileset-atlas-editor-spec.md`
Codex工程指示: `doc/codex-track-c-instructions.md`


## 17. 素材管理 — PR #106反映後

`assets.html` はcatalog・Manifest・Atlas・原稿・配置見本を読み、素材検索、PNG保存、編集への受け渡し、アニメーション、ブラウザー内の個人メモを提供します。[王](./king-generated-r001.md)と[姫](./princess-generated-r001.md)、主人公の[待機](./hero-idle-generated-r001.md)と[道具使用](./hero-item-use-generated-r001.md)の4方向・両寸法を含む登録数は108コレクション（tileset 107、monsters 1）です。固定100件上限を撤廃し、セット名/ID検索、種類絞り込み、25件ページ切替、選択中セットへの復帰に対応します。

検索・ページ移動では現在の素材や未保存メモを切り替えず、実際のセット選択時に確認します。画像は選択セットだけを読み込み、既存のJSON読込上限8MiBとID・パス検査を維持します。1,001件ブラウザfixtureと10,001件モデルを検証済みです。詳細は[素材管理](./asset-library.md)と[件数制限解消](./asset-library-capacity.md)を参照します。
