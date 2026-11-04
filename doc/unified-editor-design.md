# DQ1Editor gameplay / visual 統合設計

最終更新: 2026-11-05 (JST)
対象: `master`

引継ぎ時は `doc/HANDOFF.md` を先に読む。

主要実装基準:

```text
PR #38 merge 9cda49dfb94180c327fc1f98c45cdd48fc695a6c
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
- gameplay actual apply
- visual actual apply
- [visual editor専用non-destructive map/cell JSON v2](./visual-document-v2.md)

未完成:

- unified import/export UX整理 / final entry integration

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

## 14. application plan / actual apply

`src/unified-import-plan.mjs` はgameplay/visual target、replace/preserve、decode operation、warnings/rejections、size mismatch、cross-domain legacy rejectionを管理する。

### gameplay actual apply — 実装済み

`src/unified-gameplay-import.mjs`:

- applicable gameplay planのみ受理
- unified mapからeditor gameplay map candidate構築
- injected `validateMap` 必須
- validation failureで現state不変
- success時もdetached stateを返す

`index.html` はpreview/plan後の明示Applyでcandidate validation後にatomic assignmentし、visual/editor stateを保持する。

### visual actual apply — 実装済み

`src/unified-visual-import.mjs`:

- applicable visual planのみ受理
- PNG data URL decodeをcallback注入
- baked/raster/grid/text metadataをdetached candidateへ構築
- decode failureで現state不変

`editor.html` は明示ApplyでCELL runtimeを再構築し、失敗時snapshot rollbackを行う。gameplayは保持する。

**両actual applyを再実装しない。**

---

## 15. visual map/cell JSON v2 — 実装済み

unified mapとは別に[編集用の保存形式](./visual-document-v2.md)を使用します。

目的:

- legacy visual v1 flattened PNGの情報損失を解消
- editor単独workspaceを正式gameplay semanticsから分離
- visual DTOをunifiedMap.visualとのadapter境界にする

保存対象:

- cell resolution / map size / background / display settings
- 焼き付け済みレイヤーの元画素（合成キャッシュは再構築）
- CELL layer order / id / type / name
- visible / opacity / blend
- affine / filters
- raster/grid content
- text metadata
- current CELL layer metadata

原則保存しない:

- TOOL layers
- Undo/Redo history
- selection
- image workspace / asset browser state

要件:

- v2 map save → load → saveでsemantic equality
- v2 cell save/loadも同様
- legacy v1読込を維持
- malformed/unsupported dataでpartial mutationなし
- unsupported layerを暗黙flattenしない
- gameplay stateを変更しない

---

## 16. current-cell同期

`BroadcastChannel`で共有するのはx/yのみ。map data、gameplay、visual layers、current layer、tool、Undoは共有しない。

---

## 17. test strategy

pure moduleはNode tests優先。PR #38 merge時点でfull suiteは **116/116 pass**。

actual apply tests:

- gameplay candidate/schema/atomicity/target isolation
- visual decode/metadata/atomicity/gameplay preservation
- browser explicit-apply static checks

v2 round-tripの検証:

- map/cell semantic equality
- current-layer保持・コピー時のID衝突解消・不正参照の拒否
- malformed/unknown version rejection
- legacy v1 compatibility
- gameplay preservation

実ブラウザE2Eは補完。

---

## 18. 非対象

- index/editor即時全面統合
- visual→gameplay推測
- gameplay→visual自動生成
- unified Undo
- TOOL persistence
- monster asset生成/レビュー
- external AI API
- cloud sync
- React/Vue全面移植

---

## 19. 実装順序

Track A:

1. gameplay unified import apply（完了）
2. visual unified import apply（完了）
3. editor visual map/cell JSON v2（実装済み）
4. unified import/export UX
5. browser regression/E2E強化
6. 必要なら段階的module分割
7. 最後に入口/UI統合

次は統合JSONの入出力操作を整理します。
## 20. 旧実装順序（履歴）

Track A:

1. gameplay unified import apply（完了）
2. visual unified import apply（次）
3. editor visual map/cell JSON v2
4. unified import/export UX
5. browser regression強化
6. 必要なら段階的module分割
7. 最後に入口/UI統合

データ境界とapply境界を先に完成させる。
