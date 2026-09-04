# Codex向け作業指示書: DQ1Editor unified editor次期作業

最終更新: 2026-09-04 (JST)
対象: 現行 `master`

## 0. この文書を使う条件

この文書は **Track A: unified editor** の作業指示書である。

ユーザーがmonster asset pipelineの続きを依頼している場合は、このNEXT TASKを勝手に開始してはならない。

まず `doc/HANDOFF.md` を読み、現在どちらのtrackを継続すべきか判断する。

- monster / 画像素材 / 40体 / review / needs-edit の続き → Track B
- unified / import / gameplay / map editor / Codexの実装 → Track A

単に「つづけて」と言われた場合は直前trackを継続する。

---

## 1. 最初に読むこと

Track Aを開始する場合、必ず次を読む。

1. `doc/HANDOFF.md`
2. `doc/progress.md`
3. `doc/current-spec.md`
4. `doc/unified-editor-design.md`
5. この文書
6. `index.html`
7. `editor.html`
8. `unified-preview.html`
9. `src/unified-map.mjs`
10. `src/unified-map-adapters.mjs`
11. `src/unified-import-preview.mjs`
12. `src/unified-import-plan.mjs`
13. `src/unified-export-browser.mjs`
14. `src/cell-selection-channel.mjs`
15. 関連する `test/*.test.mjs`

PR #29〜#33で以下は実装済み。再実装しない。

- image mode
- unified map v2
- forward adapters
- read-only preview
- current-cell sync
- unified JSON export
- preview handoff
- migration preview
- import application plan

---

## 2. 実装基準

unified editor主要実装基準:

```text
PR #33 merge
d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

monster一次レビュー終了時runtime確認基準:

```text
56c5bcfa6967372f7d761d2b1c0bee5a89b7bfdf
```

後続doc-only commitが存在してもruntime差分とはみなさない。

---

## 3. 実装済み: 再実装禁止

### image mode

- PNG/JPEG/WebP
- D&D
- folder assets/thumbnails
- nearest/bilinear
- simple/median-cut/custom palette
- Floyd–Steinberg
- alpha
- pen/eraser/picker/fill/line/rect
- selection/move/copy/paste
- flip/rotate
- exact RGB replace
- matching color→transparent
- Undo/Redo
- PNG/image JSON
- image→CELL
- image→TOOL

monster browser/review queueも既に存在する。unified taskに混ぜて作り直さない。

### unified map v2

`src/unified-map.mjs`:

- validation
- assert
- parse/serialize
- legacy gameplay migration
- legacy visual migration
- legacy merge

### forward adapters

`src/unified-map-adapters.mjs`:

- gameplay state → unified v2
- visual state → unified v2
- combine

visualはbaked、raster/grid/text、opacity、blend、affine、filters、text metadataを扱う。

### read-only preview

- `unified-preview.html`
- preview model
- legacy migration preview
- gameplay/visual座標対応表示

### current-cell sync

`BroadcastChannel`で `x/y` のみ同期。

- `index.html`
- `editor.html`
- `unified-preview.html`

map data/layers/tool/Undoは共有しない。

### unified export / preview handoff

両editor:

- `統合JSON書き出し`
- `統合プレビューへ送る`

browser boundary:

- Blob download
- one-shot localStorage handoff
- consume後削除
- popup/storage error handling

### migration preview / import plan

- `src/unified-import-preview.mjs`
- `src/unified-import-plan.mjs`

対応:

- v2 / legacy gameplay / legacy visual / unknown
- migration defaults
- information loss warning
- validation error
- gameplay/visual target別plan
- replace/preserve
- decode operation
- size mismatch reject
- cross-domain legacy reject

**現時点ではplanまで。actual editor-state applyは未完成。**

---

## 4. NEXT TASK

# gameplay unified import apply

既存のimport preview / import planを利用し、**gameplay側だけ** unified/legacy gameplay dataを `index.html` stateへ明示適用できるようにする。

visual applyは同じPRへ混ぜない。

---

## 5. 必須フロー

```text
input JSON
  ↓
parse / migrate / validate
  ↓
import preview
  ↓
create gameplay application plan
  ↓
user explicit apply
  ↓
pure gameplay state construction
  ↓
validation
  ↓
atomic replace
  ↓
UI / canvas再同期
```

直接JSONから既存stateを書き換えない。

---

## 6. gameplay apply原則

### planを迂回しない

既存 `src/unified-import-plan.mjs` のrejection/preserve境界を利用する。

### explicit applyのみ

ファイル選択、parse、previewだけではstateを変更しない。

`適用` 等の明示操作時のみ変更する。

### visualを変更しない

次を変更しない。

- `editor.html` visual map
- CELL/TOOL layers
- image workspace
- visual current tool
- visual Undo

### size mismatch

- auto resize禁止
- crop禁止
- stretch禁止
- planがrejectしたらapplyしない

### gameplay置換範囲

少なくとも:

metadata:

- map_id
- name
- type
- bgm_id

map/gameplay:

- width/height
- tileset reference
- encounter_enabled
- default_encounter_rate
- encounter_tables
- start_position

cells:

- tile_id
- terrain
- passable
- encounter_zone
- encounter_rate
- damage_per_step
- event

未知fieldを落とす場合は仕様/testで明示する。

### schema validation

apply前に `index.html` gameplay schemaと整合すること。

unified→gameplay state construction後にもvalidationを通す。

### atomicity

途中失敗でpartial mutationを残さない。

推奨:

1. candidate stateをpure dataで構築
2. validate
3. success時のみ一括replace
4. UI再同期

---

## 7. pure module優先

DOMへロジックを直書きしない。

候補:

```text
src/unified-gameplay-import.mjs
```

例:

- `createGameplayEditorStateFromUnified`
- `applyGameplayImportPlan`

実際の命名は既存moduleと整合させる。

pure data部分はNode test可能にする。

---

## 8. UI

最小限。

既存preview/planを活用し、巨大な新UIを作らない。

ユーザーが確認できること:

- source format/version
- size
- migration有無
- warnings
- replace gameplay
- preserve visual
- apply可否

apply buttonはplanがapply可能なときだけ意味を持つ。

---

## 9. tests

最低限:

### valid unified v2

metadata/gameplay/cells/events/encounterが正しく反映。

### legacy gameplay

legacy → migrate → plan → apply。

### legacy visual

gameplay targetへreject。

### size mismatch

reject。

### invalid gameplay

例:

- invalid terrain
- invalid passable
- invalid event
- invalid start_position
- invalid encounter

### atomicity

failure時に元state不変。

### preserve

visual側を変更しない。

### UI/static

既存static checkを壊さない。

---

## 10. 受け入れ条件

1. unified v2 gameplayを `index.html` stateへapply可能
2. import plan必須
3. explicit applyのみ
4. size mismatch reject
5. legacy gameplay対応
6. legacy visual→gameplay reject
7. visual stateを触らない
8. atomic apply
9. schema validation
10. UI fields再同期
11. canvas再描画
12. Node tests追加
13. `node --test test/*.test.mjs` pass
14. `node test/p0-static-check.mjs` pass
15. `git diff --check` pass
16. `doc/HANDOFF.md` 更新
17. `doc/current-spec.md` 更新
18. `doc/progress.md` 更新
19. `doc/unified-editor-design.md` 更新
20. この指示書のNEXT TASKを次段階へ更新

---

## 11. NEXT TASK後

### P1: visual unified import apply

別PR。

```text
unified v2 visual
 ↓
validate plan
 ↓
PNG decode
 ↓
CELL runtime reconstruction
 ↓
editor.html visual state
```

必須:

- baked
- raster
- grid
- text
- order
- visible
- opacity
- blend
- affine
- filters
- text metadata
- ID collision/remap
- current layer safe fallback
- async failure atomicity

### P2: visual map/cell JSON v2

- editor visual DTO
- map non-destructive round-trip
- cell non-destructive round-trip
- v1 backward compatibility
- semantic round-trip tests

### P3: unified UX integration

両側applyが安定した後。

---

## 12. 今回やらないこと

- visual apply
- visual map/cell JSON v2
- TOOL persistence
- unified Undo
- image editor新機能
- monster再生成/レビュー
- external AI API
- React/Vue移行
- index/editor全面統合
- BroadcastChannelでmap data共有

monster作業を依頼された場合は、この「今回やらないこと」が逆に適用されるわけではない。`doc/HANDOFF.md` のTrack B指示へ切り替える。

---

## 13. PR運用

1 PR = gameplay apply。

visual applyを混ぜない。

PR本文:

1. supported source formats
2. migration behavior
3. plan→apply flow
4. replaced gameplay fields
5. preserved state
6. rejection conditions
7. atomicity
8. tests
9. browser verification
10. limitations
11. next task = visual apply

---

## 14. 完了報告

必ず:

1. 実装内容
2. 変更ファイル
3. pure import module構造
4. UI導線
5. source/migration対応
6. rejection条件
7. atomicity
8. test結果
9. browser確認
10. 既知制限
11. 次のvisual apply作業
12. 更新したdoc

を報告する。
