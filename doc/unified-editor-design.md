# DQ1Editor gameplay / visual 統合設計

最終更新: 2026-09-03
実装基準: PR #33 merge `d01dd975e8e8f113a619d6d3d95d42282859ff1a`

## 1. 目的

`index.html` のgameplay dataと `editor.html` のvisual dataを、互いを暗黙に破壊せず1つのmapとして扱うための境界を定義します。

現在は設計だけではなく、以下まで実装済みです。

- unified v2 data model
- validator / serializer / parser
- legacy migration
- gameplay / visual forward adapters
- read-only unified preview
- current-cell coordinate sync
- unified JSON export
- previewへのone-shot handoff
- migration preview
- target別application plan

未完成なのは**validated planを実際のeditor stateへapplyする部分**です。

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
- gameplayとvisualは同じ座標を共有するが別責務
- visual編集からterrain / event / passable等を推測しない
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

基準は `index.html` の現行schemaです。

未知fieldをvisualへ移動したり、visual情報からgameplayを推測しません。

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

現行forward adapterではraster / grid / textを扱います。

readできないlayer typeを勝手にraster化しません。

---

## 5. tile_idとvisualの関係

`tile_id` とvisual cellは同一概念にしません。

1. `tile_id` はgameplay参照
2. visual cellは個別編集された見た目
3. visualが空の場合のみtileset表示をfallbackにできる
4. visual編集で `tile_id` を変更しない
5. shared visual assetが必要なら将来 `visual_asset_id` 等を別途導入する

---

## 6. 座標とサイズ

- origin: left-top `(0, 0)`
- x: right
- y: down
- valid: `0 <= x < width`, `0 <= y < height`
- linear index: `y * width + x`
- gameplay / visualはcoordinateで対応
- map size mismatchは自動crop/stretchしない
- `cell_resolution` はvisual pixel sizeでありgameplay coordinateへ影響しない

現行import planではsize mismatchを拒否します。

---

## 7. versioning

- format名とversionを両方見る
- unified format: `dq1editor-map`
- current version: `2`
- versionだけでlegacy visual / image JSONと混同しない
- unknown future versionは拒否
- migrationは入力objectをmutateしない
- migration後にvalidationしてから次段階へ渡す

---

## 8. legacy migration

### 8.1 gameplay legacy

- metadataへ移送
- encounter / start / tilesetをgameplayへ移送
- width / height → `size`
- existing cellsをgameplay cellsとして保持
- visualは空で初期化

### 8.2 visual map v1

legacy visual map:

```text
version: 1
n / cols / rows
cells[] = flattened PNG
```

migration:

- `n` → `visual.cell_resolution`
- cols / rows → size
- composite PNG → `visual.cells[].baked`
- legacyに存在しないlayer stackは生成しない
- gameplayは安全なdefaultを補完できるが、画像から推測した値ではない

### 8.3 legacy merge

- gameplay / visual size一致を必須
- mismatch時の自動resizeは禁止

---

## 9. forward adapter

`src/unified-map-adapters.mjs` に実装済みです。

### gameplay

`adaptGameplayEditorState()`

### visual

`adaptVisualEditorState()`

visual adapterの対象:

- baked canvas
- raster
- grid
- text
- id
- visible
- opacity
- blend mode
- affine
- filters
- raster/grid content
- text string/font/color

Canvas→PNGはcallback注入です。

DOM依存をpure moduleへ持ち込みません。

---

## 10. export境界

PR #33時点で両editorからunified v2をexportできます。

### gameplay editor

```text
index state
 ↓
adaptGameplayEditorState
 ↓
unified v2
 ↓
download / preview handoff
```

### visual editor

```text
editor visual snapshot
 ↓
adaptVisualEditorState
 ↓
unified v2
 ↓
download / preview handoff
```

visual editor単独snapshotで補完されるgameplay defaultは正式なgameplay編集結果ではありません。

---

## 11. preview handoff

`src/unified-export-browser.mjs` をbrowser boundaryとします。

明示操作時のみ:

1. JSONをsame-origin storageへ保存
2. previewをopen
3. previewが1回consume
4. storage entryを削除

暗黙同期には使いません。

---

## 12. read-only preview

`unified-preview.html` / `src/unified-preview*.mjs` はread-onlyです。

用途:

- gameplay / visualの対応確認
- legacy migration確認
- layer count / baked visual確認
- import前のinspection

previewからeditor stateを直接書き換えません。

---

## 13. migration preview

`src/unified-import-preview.mjs` に実装済みです。

apply前に:

- source format
- version
- size
- validation result
- migration changes
- default追加
- information loss

を表示します。

入力をstateへ適用しないpure inspection段階です。

---

## 14. application plan

`src/unified-import-plan.mjs` に実装済みです。

plan target:

- gameplay
- visual

基本原則:

- 片側だけをreplace
- 反対側をpreserve
- decode等の必要操作を明示
- warnings / rejection reasonsを返す
- size mismatchを拒否
- legacy gameplayをvisualへ適用しない
- legacy visualをgameplayへ適用しない

現在は**plan生成まで**です。

---

## 15. actual apply設計

次段階です。

### 15.1 gameplay apply

最初に実装します。

```text
source JSON
 ↓
migration preview
 ↓
application plan
 ↓
explicit user action
 ↓
gameplay apply adapter
 ↓
index.html state
```

要求:

- visualを変更しない
- existing planのrejectionを迂回しない
- state mutation前に必要validation完了
- apply後にUI / schema validation再同期
- failure時にpartial stateを残さない

### 15.2 visual apply

gameplayとは別PRで実装します。

必要処理:

- PNG decode
- baked cell reconstruction
- raster layer reconstruction
- grid layer reconstruction
- text layer reconstruction
- opacity / blend
- affine
- filter stack
- layer ID validation / remap
- current layer safe fallback

非同期decode失敗時に既存stateを壊さないことが重要です。

---

## 16. visual map/cell JSON v2

unified mapとは別に、`editor.html` 単体の非破壊保存形式が必要です。

理由:

- editor単体は正式gameplay dataを持たない
- legacy map/cell JSON v1はflatten済み
- editor workspace復元情報とmap semanticsを分離したい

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
- background
- display settings
- baked raster
- CELL layers
- type / order / name
- visible / opacity / blend
- affine
- filters
- text metadata
- editor-specific current layer metadata

TOOL layers、Undo、selection、asset browserは原則map dataへ自動保存しません。

---

## 17. current-cell同期

`BroadcastChannel`で同期するのはcoordinateだけです。

共有:

- x
- y

非共有:

- map data
- gameplay
- visual layers
- current layer
- tool
- Undo

同期範囲を安易に拡大しません。

---

## 18. test strategy

pure data / plan / adapterはNode testsを優先します。

現行主要tests:

- unified-map
- unified-map-adapters
- unified-preview-model
- cell-selection-channel
- unified-export-browser
- unified-import-preview
- unified-import-plan
- p0 static check

actual apply実装時は:

- no partial mutation
- target isolation
- size mismatch
- invalid input
- legacy source
- round-trip semantics

を追加します。

実ブラウザE2Eは補完的に扱います。

---

## 19. 非対象

現時点で優先しないもの:

- `index.html` / `editor.html` の即時全面統合
- visualからterrain / event / tile_idを推測
- gameplayからvisual layerを自動生成
- unified Undo
- tool layer永続化
- external AI API
- server-side processing
- cloud sync
- React/Vue等への全面移植

---

## 20. 実装順序

現在の順序:

1. gameplay unified import apply
2. visual unified import apply
3. editor visual map/cell JSON v2 round-trip
4. unified import/export UX整理
5. 実ブラウザ回帰確認強化
6. 必要に応じてeditor.htmlの段階的module分割
7. 最後に入口/UI統合

一括でHTMLをマージせず、データ境界とapply境界を先に完成させます。
