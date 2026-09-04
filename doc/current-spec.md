# DQ1Editor 現状仕様

最終更新: 2026-09-04 (JST)
対象: `master`

作業引継ぎは `doc/HANDOFF.md` を先に読む。

runtime確認基準:

```text
56c5bcfa6967372f7d761d2b1c0bee5a89b7bfdf
```

unified editor主要実装基準:

```text
PR #33 merge d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

## 1. 全体構成

現在の主要UI:

| ファイル | 主目的 |
|---|---|
| `index.html` | gameplay / logical map編集 |
| `editor.html` | visual layer / pixel asset / monster asset編集 |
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

### 未完成

unified JSONから `index.html` gameplay stateへのactual applyは未実装。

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

機能:

- image mode開始時manifest取得
- manifest再読込
- name / ID / tag検索
- family filter
- status filter
- thumbnail
- clickでimage modeへ読込
- `recommended_size` 反映
- `recommended_colors` 反映
- `approved_path` があれば優先

local file / D&D / folder browserとは別state。

same-origin `fetch()` を使うため、通常は `file://` 直開きではなくHTTP server経由で利用する。

---

## 6. monster edit / approval candidate workflow

repository monsterを開くとimage workspaceがmonster identityを保持する。

保持対象はimage JSONにも含む。

編集後:

- `approved PNG`
  - `<id>.png` を書き出す
- `manifest更新JSON`
  - 対象を `status: approved` にする候補JSON
  - `approved_path: assets/monsters/approved/<id>.png`

ここでのexportは**候補**。

ブラウザがGitHubへ自動commitしない。

ユーザー明示採用前に正式manifestをapprovedへ変更しない。

---

## 7. Monster Review queue

40体のgenerated素材を順送りレビューするUI。

機能:

- 前
- 次
- 次の未判定
- candidate
- needs-edit
- hold
- 判定解除
- note
- localStorage保存
- review JSON export
- review JSON import
- repository asset直接click時にreview target同期

localStorage key:

```text
dq1editor-monster-review-v1
```

review JSON format:

```text
dq1editor-monster-review
version: 1
```

review decisionとmanifest statusは別。

### 2026-09-04一次レビュー

- candidate: 34
- needs-edit: 5
- hold: 1
- unreviewed: 0

needs-edit:

- `rust_squire`
- `bone_crow`
- `grave_hound`
- `mask_raider`
- `thorn_wyrm`

hold:

- `eclipse_titan`

正本:

```text
assets/monsters/reviews/review-2026-09-04.json
```

---

## 8. monster PNG validation

`test/monster-assets.test.mjs` はmanifest assetについて:

- ID format / duplicate
- path duplicate
- file existence
- PNG signature
- IHDR size
- `recommended_size` consistency
- status/family/tags basic type
- IDAT chunk concat
- zlib inflate

を確認する。

これは `ash_monk.png` がsignature/IHDR正常でもIDAT破損していた問題を受けた強化。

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

## 12. unified preview / import inspection

`unified-preview.html` はread-only。

表示:

- baked visual
- tile ID
- terrain
- passable
- event
- encounter zone
- layer count

`src/unified-import-preview.mjs`:

- v2
- legacy gameplay
- legacy visual
- unknown
- version
- size
- migration changes
- defaults
- information loss
- validation error

`src/unified-import-plan.mjs`:

- gameplay target
- visual target
- replace/preserve
- decode operations
- warnings
- rejection reasons
- size mismatch拒否
- cross-domain legacy拒否

**plan生成のみ。actual applyは未実装。**

---

## 13. browser integration

### unified export

`index.html` / `editor.html` からunified JSON download可能。

### preview handoff

`src/unified-export-browser.mjs`:

1. same-origin storageへ保存
2. preview open
3. preview consume
4. storage entry削除

### current-cell sync

`BroadcastChannel`で3画面の `x/y` のみ同期。

非同期:

- map data
- layers
- current layer
- tool
- Undo

---

## 14. tests

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

主要unified tests:

- `unified-map.test.mjs`
- `unified-map-adapters.test.mjs`
- `unified-preview-model.test.mjs`
- `cell-selection-channel.test.mjs`
- `unified-export-browser.test.mjs`
- `unified-import-preview.test.mjs`
- `unified-import-plan.test.mjs`

monster tests:

- `monster-assets.test.mjs`
- `monster-roster.test.mjs`
- `monster-approval.test.mjs`
- `monster-review.test.mjs`
- `monster-review-data.test.mjs`

一次レビュー後の最終確認で全Node test 34件pass。

実ブラウザE2Eは限定的。

---

## 15. 未実装 / 次段階

### monster track直近

1. needs-edit 5体修正
2. PNG integrity test
3. 再レビュー
4. review JSON/doc更新
5. candidate化
6. ユーザー採用後のみapproved

### unified track P0

Gameplay unified import apply。

```text
JSON
 ↓
validation/migration
 ↓
application plan
 ↓
explicit apply
 ↓
index gameplay state
```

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

全面統合は最後。

---

## 16. Track C planned — tileset / map chip / atlas editor

現状確認:

- `index.html` はtileset画像load、単一 `tileSize`、自動 `tilesPerRow`、click tile選択、`tile_id` map paintを実装済み
- `tile_id` はatlas上のrow-major indexに直接依存
- dedicated chip editor / atlas editor / tileset manifest / stable tile ID / repack / animation / autotileは未実装

大型機能としての仕様は `doc/tileset-atlas-editor-spec.md` に固定。

Track Cでは既存map互換のため `tile_id` integerを維持しつつ、atlas rectからlogical IDを分離する。legacy PNG modeは残し、manifest tilesetは明示導入する。
