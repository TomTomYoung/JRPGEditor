# DQ1Editor gameplay / visual 統合設計

最終更新: 2026-09-04 (JST)
対象: `master`

引継ぎ時は `doc/HANDOFF.md` を先に読む。

主要実装基準:

```text
PR #33 merge d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

monster asset pipelineは別trackであり、この統合設計と混ぜない。

## 1. 目的

`index.html` のgameplay dataと `editor.html` のvisual dataを、互いを暗黙に破壊せず1つのmapとして扱う。

実装済み:

- unified v2 data model
- validation / parse / serialize
- legacy migration
- gameplay/visual forward adapters
- read-only unified preview
- current-cell coordinate sync
- unified JSON export
- one-shot preview handoff
- migration preview
- target別application plan

未完成:

- application plan → actual gameplay state apply（実装済み）
- application plan → actual visual state apply
- visual editor専用non-destructive map/cell JSON v2

---

## 2. 共通データモデル

root:

```json
{
  "format": "dq1editor-map",
  "version": 2,
  "metadata": {
    "map_id": "new_map",
    "name": "新しいマップ",
    "type": "overworld",
    "bgm_id": ""
  },
  "size": {
    "width": 16,
    "height": 12
  },
  "gameplay": {
    "tileset": "",
    "encounter_enabled": true,
    "default_encounter_rate": 24,
    "encounter_tables": {},
    "start_position": {
      "x": 0,
      "y": 0,
      "facing": "S"
    }
  },
  "visual": {
    "cell_resolution": 16,
    "background": "#ffffff",
    "cells": []
  },
  "cells": []
}
```

原則:

- root `cells[]` = gameplay semantics
- `visual.cells[]` = visual state
- 同じ座標を共有するが責務は別
- visualからterrain/event/passable/tile_idを推測しない
- gameplay編集からvisual layerを暗黙変更しない

---

## 3. gameplay cell

例:

```json
{
  "x": 3,
  "y": 2,
  "tile_id": 7,
  "terrain": "forest",
  "passable": true,
  "encounter_zone": "plains",
  "event": null
}
```

基準は `index.html` の現行schema。

unknown fieldをvisualへ逃がさない。

---

## 4. visual cell

例:

```json
{
  "x": 3,
  "y": 2,
  "baked": {
    "encoding": "png-data-url",
    "data": "data:image/png;base64,..."
  },
  "layers": [
    {
      "id": "L1",
      "type": "raster",
      "visible": true,
      "opacity": 1,
      "blend_mode": "source-over",
      "affine": [1, 0, 0, 1, 0, 0],
      "filters": [],
      "content": {
        "encoding": "png-data-url",
        "data": "data:image/png;base64,..."
      }
    }
  ]
}
```

forward adapter対応:

- raster
- grid
- text
- id
- visible
- opacity
- blend
- affine
- filters
- raster/grid content
- text string/font/color

unsupported layerを勝手にrasterへ変換しない。

---

## 5. tile_idとvisual

- `tile_id` = gameplay reference
- visual cell = 個別見た目
- visual empty時のみtileset fallbackを検討可能
- visual編集でtile_idを変更しない
- shared visual assetが必要なら将来別IDを導入

---

## 6. 座標とサイズ

- origin `(0,0)` = left-top
- x→right
- y→down
- index = `y * width + x`
- valid rangeを超えない
- gameplay/visualはcoordinate対応
- size mismatchを自動crop/stretch/resizeしない
- `cell_resolution` はvisual pixel size

import planはsize mismatchをrejectする。

---

## 7. versioning

- format + version両方を見る
- format `dq1editor-map`
- current version `2`
- image JSON / legacy visualとversionだけで混同しない
- unknown future version reject
- migrationはinput mutate禁止
- migration後validation必須

---

## 8. legacy migration

### gameplay legacy

- metadata移送
- encounter/start/tileset → gameplay
- width/height → size
- cells保持
- visualは空

### visual map v1

legacy:

```text
version: 1
n / cols / rows
cells[] = flattened PNG
```

migration:

- `n` → `visual.cell_resolution`
- cols/rows → size
- composite PNG → baked
- 存在しないlayer stackを捏造しない
- gameplay defaultは画像から推測した値ではない

### merge

size一致必須。

---

## 9. forward adapter

`src/unified-map-adapters.mjs`:

- `adaptGameplayEditorState()`
- `adaptVisualEditorState()`
- combine

Canvas→PNGはcallback注入。

DOM依存をpure moduleへ持ち込まない。

---

## 10. export境界

### gameplay

```text
index state
 ↓
adaptGameplayEditorState
 ↓
unified v2
 ↓
download / preview handoff
```

### visual

```text
editor visual state
 ↓
adaptVisualEditorState
 ↓
unified v2
 ↓
download / preview handoff
```

visual editor単独snapshotで補完されるgameplay defaultは正式gameplay結果ではない。

---

## 11. preview handoff

`src/unified-export-browser.mjs`:

1. JSONをsame-origin storageへ保存
2. preview open
3. previewが1回consume
4. storage削除

暗黙同期には使わない。

---

## 12. read-only preview

`unified-preview.html` / `src/unified-preview*.mjs` はread-only。

用途:

- gameplay/visual対応確認
- migration確認
- baked/layer count確認
- import前inspection

previewからstateを直接書き換えない。

---

## 13. migration preview

`src/unified-import-preview.mjs`:

- source format
- version
- size
- validation
- migration changes
- default追加
- information loss

input stateを変更しない。

---

## 14. application plan

`src/unified-import-plan.mjs`:

plan target:

- gameplay
- visual

原則:

- target側のみreplace
- opposite側preserve
- required decode operation明示
- warnings / rejection reasons
- size mismatch reject
- legacy gameplay→visual reject
- legacy visual→gameplay reject

Gameplay targetはactual applyまで実装済み。Visual targetはplan生成まで。

---

## 15. actual apply

### 15.1 gameplay apply — 実装済み

```text
source JSON
 ↓
parse/migrate/validate
 ↓
application plan
 ↓
explicit user apply
 ↓
pure gameplay state construction
 ↓
validation
 ↓
atomic replace
 ↓
index UI/canvas sync
```

要求:

- visual不変
- plan rejection迂回禁止
- apply前validation
- failure時partial mutationなし
- schema/UI再同期

### 15.2 visual apply — 実装済み

`src/unified-visual-import.mjs` のplan認可、async PNG decode、detached candidate構築に加え、`editor.html` の明示Apply、CELL runtime reconstruction、失敗時rollbackを実装済み。次はvisual map/cell JSON v2。

必要:

- PNG decode
- baked reconstruction
- raster reconstruction
- grid reconstruction
- text reconstruction
- order
- opacity/blend
- affine
- filters
- text metadata
- ID validation/remap
- current layer fallback
- async failure atomicity

---

## 16. visual map/cell JSON v2

unified mapとは別にeditor-only non-destructive save formatが必要。

理由:

- editor単独は正式gameplay dataを持たない
- legacy v1はflatten済み
- editor workspace復元情報とmap semanticsを分離する

想定:

```text
editor runtime
   ↕
editor visual DTO v2
   ↕ adapter
unifiedMap.visual
```

保存候補:

- cell resolution
- map size
- background/display settings
- baked
- CELL layers
- type/order/name
- visible/opacity/blend
- affine
- filters
- text metadata
- current layer metadata

原則保存しない:

- TOOL layers
- Undo
- selection
- asset browser state

---

## 17. current-cell同期

`BroadcastChannel`で共有:

- x
- y

共有しない:

- map data
- gameplay
- visual layers
- current layer
- tool
- Undo

同期範囲を安易に拡張しない。

---

## 18. test strategy

pure moduleはNode tests優先。

現行:

- unified-map
- unified-map-adapters
- unified-preview-model
- cell-selection-channel
- unified-export-browser
- unified-import-preview
- unified-import-plan
- p0 static check

actual apply時に追加:

- atomicity
- target isolation
- size mismatch
- invalid input
- legacy source
- round-trip semantics

実ブラウザE2Eは補完。

---

## 19. 非対象

- index/editor即時全面統合
- visual→gameplay推測
- gameplay→visual自動生成
- unified Undo
- TOOL persistence
- monster asset生成/レビュー
- external AI API
- cloud sync
- React/Vue全面移植

monster作業は `doc/HANDOFF.md` Track Bへ切り替える。

---

## 20. 実装順序

Track A:

1. gameplay unified import apply（完了）
2. visual unified import apply（次）
3. editor visual map/cell JSON v2
4. unified import/export UX
5. browser regression強化
6. 必要なら段階的module分割
7. 最後に入口/UI統合

データ境界とapply境界を先に完成させる。
