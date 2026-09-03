# Codex向け作業指示書: DQ1Editor 次期作業

最終更新: 2026-09-03
対象: 現行 `master`

## 0. 最初に読むこと

作業開始前に必ず次を読む。

1. `doc/progress.md`
2. `doc/current-spec.md`
3. `doc/unified-editor-design.md`
4. この文書
5. `index.html`
6. `editor.html`
7. `unified-preview.html`
8. `src/unified-map.mjs`
9. `src/unified-map-adapters.mjs`
10. `src/unified-import-preview.mjs`
11. `src/unified-import-plan.mjs`
12. `src/unified-export-browser.mjs`
13. `src/cell-selection-channel.mjs`
14. 関連する `test/*.test.mjs`

**PR #29〜#33で image mode、unified map v2、forward adapter、read-only preview、current-cell同期、統合JSON export、migration preview、import plan は実装済みである。同じ機能を作り直してはならない。**

---

# 1. 実装基準

PR #33 merge:

- `d01dd975e8e8f113a619d6d3d95d42282859ff1a`
- `Add unified v2 map format, adapters, read-only preview, image-editor enhancements, and Node.js tests`

この文書更新後は `master` HEAD が進むため、上記SHAは実装確認基準として扱う。

---

# 2. 実装済み: 再実装禁止

## 2.1 image mode

以下は実装済み。

- PNG / JPEG / WebP 読込
- D&D
- asset folder / thumbnails
- nearest / bilinear
- simple quantization / median cut / custom palette
- Floyd–Steinberg dithering
- alpha handling
- pen / eraser / picker / fill / line / rect
- rectangular selection / move / copy / paste
- flip H / V / rotate ±90°
- exact RGB replace / transparent color
- Undo / Redo
- PNG / image JSON import/export
- image → CELL raster layer
- image → TOOL raster layer

新しい画像編集機能は明示指示がない限り追加しない。

## 2.2 unified map v2

`src/unified-map.mjs` に以下が実装済み。

- format/version validation
- `serializeUnifiedMap`
- `parseUnifiedMap`
- legacy gameplay migration
- legacy visual migration
- gameplay + visual merge

## 2.3 editor-state forward adapters

`src/unified-map-adapters.mjs` に以下が実装済み。

- gameplay state → unified v2
- visual state → unified v2
- gameplay + visual combine

visual adapter は baked PNG、raster/grid/text layer、opacity、blend、affine、filters、text metadata 等を保持する。

## 2.4 read-only unified preview

以下は実装済み。

- `unified-preview.html`
- preview model
- legacy gameplay / visual のmigration preview
- unified v2表示
- gameplay / visual座標対応表示

## 2.5 current-cell sync

`BroadcastChannel`により以下の間で current cell の `x/y` のみ同期する。

- `index.html`
- `editor.html`
- `unified-preview.html`

map data、layer、tool、Undoは共有しない。

## 2.6 unified export / preview handoff

PR #33で以下を実装済み。

### index.html

- `統合JSON書き出し`
- `統合プレビューへ送る`

### editor.html

- `統合JSON書き出し`
- `統合プレビューへ送る`

### browser boundary

- Blob download
- one-shot localStorage handoff
- preview側consume後削除
- popup block/error handling

## 2.7 migration preview / import plan

以下は実装済み。

- `src/unified-import-preview.mjs`
- `src/unified-import-plan.mjs`

対応:

- v2 / legacy gameplay / legacy visual / unknown format判定
- migrationで増えるdefault値の表示
- 失われる情報の警告
- validation error表示
- gameplay / visual target別plan
- replace対象
- preserve対象
- decode操作
- size mismatch拒否
- cross-domain import拒否

**現時点ではplanを作るだけで、editor stateへの書戻しはまだ行わない。**

---

# 3. 現在の未解決点

## 3.1 import planはあるが apply がない

現在:

```text
input JSON
  ↓
parse / migrate / validate
  ↓
import preview
  ↓
import plan
  ↓
STOP
```

ここから実際の editor state へ反映する処理が未実装。

## 3.2 gameplay apply と visual apply は分ける

### gameplay

同期的なpure data更新が中心で比較的単純。

### visual

以下を伴うため別PRにする。

- PNG decode
- Canvas復元
- raster/grid/text runtime layer再生成
- affine/filter復元
- layer id / current layer処理
- 非同期エラー処理

**gameplayとvisualを一つの巨大PRで同時に実装しない。**

## 3.3 editor.html の legacy map/cell JSON はまだ flatten

既存の map/cell JSON v1 は合成済みPNG中心であり、CELL layer stackの完全round-tripはできない。

これは visual apply の段階で整理する。

---

# 4. NEXT TASK

## gameplay unified import apply

PR #33で作成済みの import preview / import plan を利用し、**gameplay側だけ** version 2 unified data を `index.html` state に明示適用できるようにする。

visual側にはまだ着手しない。

---

# 5. gameplay apply の原則

## 5.1 planを必ず通す

直接JSONから `state.map` を書き換えない。

必ず:

```text
JSON
 ↓
parse/migrate
 ↓
create import plan
 ↓
plan確認
 ↓ user explicit apply
apply gameplay
```

という経路にする。

## 5.2 明示操作のみ

ファイル選択・preview表示だけでstateを変更しない。

ユーザーが `適用` を押した時だけ変更する。

## 5.3 visual stateを触らない

gameplay importで以下を変更しない。

- editor.html visual map
- visual layers
- image workspace
- current tool
- visual Undo history

## 5.4 size mismatch

既存 import plan の方針を維持する。

- 自動resize禁止
- crop/stretch禁止
- size mismatch時はapply拒否

## 5.5 gameplay置換範囲

少なくとも以下を意味的に反映する。

- metadata
  - map_id
  - name
  - type
  - bgm_id
- size
- tileset reference
- encounter settings
- encounter tables
- start position
- gameplay cells
  - tile_id
  - terrain
  - passable
  - encounter fields
  - damage_per_step
  - event

未知fieldを無断で捨てる場合は仕様・テストで明示する。

## 5.6 schema validation

apply前に現行 `index.html` の gameplay schema と矛盾しないことを確認する。

必要なら unified → gameplay state adapter の出力後にもvalidateする。

## 5.7 atomic apply

途中で例外が発生した場合、半分だけstateを書き換えない。

推奨:

1. new stateをpure dataで構築
2. validation
3. 問題なければ一括replace
4. UI再同期

---

# 6. UI

最小限でよい。

候補:

- `統合JSON読込`
- `取込前チェック`
- `適用計画`
- `gameplayへ適用`

既存 `unified-preview.html` のplan表示を利用してもよいが、巨大な新UIは作らない。

ユーザーが確認すべき項目:

- format/version
- map size
- migration有無
- warning
- preserveされるvisual
- replaceされるgameplay
- apply可能/不可能

---

# 7. gameplay apply adapter

UIへ直接ロジックを埋め込まず、pure moduleを優先する。

例:

- `src/unified-gameplay-import.mjs`
- `applyGameplayImportPlan`
- `createGameplayEditorStateFromUnified`

名前は既存命名と整合させる。

DOM非依存でテスト可能にする。

---

# 8. tests

最低限Node testを追加する。

## 8.1 valid unified v2

- metadata
- map size
- gameplay settings
- cells
- events
- encounter data

が正しく反映される。

## 8.2 legacy gameplay

legacy gameplay → migrate → plan → apply が通る。

## 8.3 visual-only legacy

gameplay applyを拒否する。

## 8.4 size mismatch

拒否する。

## 8.5 invalid data

- invalid terrain
- invalid passable
- invalid event
- invalid start position
- invalid encounter data

等を適切に拒否する。

## 8.6 atomicity

validation failure時に元stateを変更しない。

## 8.7 preserve

visual側データを入力・出力で変更しないことをplanレベルで確認する。

---

# 9. NEXT TASK 受け入れ条件

1. unified v2 gameplay を `index.html` stateへ適用できる
2. apply前に import plan を必ず作る
3. user explicit applyのみで変更
4. size mismatchを拒否
5. legacy gameplayをmigration経由で適用可能
6. legacy visual→gameplay適用を拒否
7. visual stateを変更しない
8. atomic apply
9. UI fieldsがstateと再同期
10. map canvasが再描画
11. schema validation成功
12. Node tests追加
13. `node --test` 成功
14. `node test/p0-static-check.mjs` 成功
15. `git diff --check` 成功
16. `doc/current-spec.md` 更新
17. `doc/progress.md` 更新

---

# 10. NEXT TASK後の作業

## P2: visual unified import apply

次のPRで実装する。

目的:

```text
unified v2 visual
 ↓
PNG decode
 ↓
CELL runtime layer reconstruction
 ↓
editor.html visual state
```

必須対象:

- baked raster
- raster layer
- grid layer
- text layer
- layer order
- visible
- opacity
- blend mode
- affine
- filter stack
- text metadata
- layer ID collision/remap
- safe current layer reconstruction

この段階で `editor.html` の map/cell JSON v2 非破壊round-tripも整理する。

## P3: visual save/load round-trip

- map visual JSON v2
- cell visual JSON v2
- v1 backward compatibility
- forward → inverse → forward semantic equality test

## P4: unified import/export UI integration

両側applyが安定した後に、gameplay + visualを一つの統合操作導線へまとめる。

---

# 11. 今回やらないこと

NEXT TASKでは以下を実装しない。

- visual layer復元
- editor.html map/cell JSON v2化
- TOOL workspace persistence
- unified undo
- image editor新機能
- external AI API
- React/Vue移行
- index/editor全面統合
- BroadcastChannelでmap data共有

---

# 12. PR運用

今回は **gameplay applyだけで1 PR**。

visual applyを混ぜない。

PR本文には必ず以下を書く。

1. supported input formats
2. migration behavior
3. plan→apply flow
4. replaced gameplay fields
5. preserved fields/state
6. rejection conditions
7. atomicity strategy
8. tests
9. browser未確認項目
10. next task = visual apply

---

# 13. Codex完了報告

作業完了時は以下を報告する。

1. 実装内容
2. 変更ファイル
3. gameplay apply adapter構造
4. UI導線
5. migration対応
6. rejection条件
7. atomicity
8. tests結果
9. browser確認の有無
10. 既知の制限
11. 次に進むべき visual apply 作業
