# DQ1Editor 現状仕様

最終更新: 2026-09-05 (JST)
対象: `master`

作業引継ぎは `doc/HANDOFF.md` を先に読む。

overall master確認基準:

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

現行 `editor.html` のmap/cell JSON UIはversion 1 flattened形式。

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

**gameplay/visual actual applyは両方実装済み。** 次はvisual map/cell JSON v2 non-destructive round-trip。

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

**visual map/cell JSON v2 non-destructive round-trip**。

- editor visual DTO v2
- map v2 / cell v2 save/load
- legacy v1 backward compatibility
- CELL layersのtype/order/name/visible/opacity/blend/affine/filters/text metadata保持
- current layer metadataの安全なround-trip
- TOOL / Undo / selection / asset browser stateは保存しない
- semantic round-trip tests

### Track B直近

基盤は完成済み。実際にworking差し替え指示が来た個体だけ次revisionへ進める。r002+採用後は640派生版を再ビルドする。

### Track C直近

C0〜C7主要機能は実装済みだがhardening未完。

- stable ID allocator永続化 / deleted ID非再利用
- blank tile add
- unknown-reference delete拒否
- atlas drag / resize / row-column append
- lifecycle / semantic round-trip tests
- browser smoke/E2E

---

## 16. Track C — tileset / map chip / atlas editor

状態: **C0〜C7主要機能実装済み。spec-gap hardening未完。**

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

現実装のgap:

- blank addなし
- duplicateは `max(existing id)+1` でdeleted-max-IDを再利用し得る
- reference state unknownでもdelete可能
- atlas drag / resize / appendなし
- browser E2E未整備

仕様: `doc/tileset-atlas-editor-spec.md`
Codex工程指示: `doc/codex-track-c-instructions.md`
## 16. Track C — tileset / map chip / atlas editor

状態: **C0〜C7完了**。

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

C5はcompact packing、power-of-two option、map usage count、reference-safe delete、duplicate、individual chip export、multi-select rect arrangement、ZIP/source bundleまで完了。C6はanimation validation、編集、preview、gameplay renderingまで完了。C7はexplicit bitmask-4 rule編集とgameplay autotile brushまで完了。

仕様: `doc/tileset-atlas-editor-spec.md`
Codex工程指示: `doc/codex-track-c-instructions.md`
