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

Gameplay actual applyは実装済み。Visual actual applyは未完成。

---

## 4. NEXT TASK

# visual map/cell JSON v2

Gameplay/visual unified import applyは実装済み。次はeditor visual DTOによるmap/cell JSON v2 non-destructive round-tripを実装する。既存applyを再実装しない。

Gameplay applyを作り直さない。

---

## 5. 必須フロー

```text
input JSON → parse/migrate/validate → visual application plan → explicit apply
           → async PNG decode → detached visual runtime construction
           → validation → atomic replace → UI/canvas sync
```

ファイル選択やpreviewだけでstateを変更しない。

## 6. visual apply原則

- 既存 `src/unified-import-plan.mjs` のvisual target planを迂回しない
- size mismatch、legacy gameplay→visual、invalid inputをrejectする
- gameplay metadata / gameplay settings / root cellsを変更しない
- baked/raster/grid PNG decode失敗時にpartial mutationを残さない
- layer order、ID、type、visible、opacity、blend、affine、filters、text metadataを保持する
- TOOL layers、Undo、selection、image workspaceをimport dataから捏造・復元しない
- current layerが無効な場合だけ安全なfallbackを選ぶ

## 7. pure module優先

visual DTO構築とvalidationはDOMから分離する。Canvas/Image decodeはcallback注入し、Node testではfake decoderを利用できる形にする。

候補: `src/unified-visual-import.mjs`。

## 8. UI

`editor.html` にsource kind/version、size、migration、warnings、replace visual / preserve gameplay、apply可否を表示する最小UIを追加する。Applyはplanがapplicableのときだけ有効化する。

## 9. tests

- valid unified v2 visual layers/bakedの復元
- legacy visual migration
- legacy gameplay→visual reject
- size mismatch / invalid layer / decode failure reject
- async failure atomicity
- gameplay preservation
- TOOL/Undo/selection非永続化
- UI/static checks

## 10. 受け入れ条件

1. unified v2 / legacy visualをvisual editorへ明示Apply可能
2. application plan必須
3. async decode後のatomic replace
4. gameplay state不変
5. layer/baked metadata保持
6. failure時に現行visual state不変
7. Node/static/full tests pass
8. 関連docを次段階へ更新

## 11. NEXT TASK後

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

1 PR = visual apply。visual map/cell JSON v2を混ぜない。

PR本文:

1. supported source formats
2. migration behavior
3. plan→apply flow
4. replaced visual fields/layers
5. preserved gameplay state
6. rejection conditions
7. atomicity
8. tests
9. browser verification
10. limitations
11. next task = visual map/cell JSON v2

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
11. 次のvisual map/cell JSON v2作業
12. 更新したdoc

を報告する。
