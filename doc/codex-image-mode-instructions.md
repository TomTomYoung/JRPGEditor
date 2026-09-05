# Codex向け作業指示書: DQ1Editor Track A 次期作業

最終更新: 2026-09-05 (JST)
対象: `master`
対象Track: **Track A — unified editor**
現在工程: **P2 visual map/cell JSON v2 non-destructive round-trip**

## 0. スコープ判定

- unified / import / visual map/cell / map editor → Track A
- tileset / atlas / map chip → Track C（`doc/codex-track-c-instructions.md`）
- monster / 640 / revision / review → Track B

単に「つづけて」の場合は `doc/HANDOFF.md` の直前Trackルールを優先する。

## 1. 最初に読む

1. `doc/HANDOFF.md`
2. `doc/progress.md`
3. `doc/current-spec.md`
4. `doc/unified-editor-design.md`
5. この文書
6. `editor.html`
7. `src/unified-map.mjs`
8. `src/unified-map-adapters.mjs`
9. `src/unified-import-preview.mjs`
10. `src/unified-import-plan.mjs`
11. `src/unified-gameplay-import.mjs`
12. `src/unified-visual-import.mjs`
13. legacy visual map/cell I/O実装
14. 関連tests

## 2. 現在地

最新overall master:

```text
9cda49dfb94180c327fc1f98c45cdd48fc695a6c
```

PR #38で以下は完了済み。**再実装しない。**

- gameplay actual apply
- visual actual apply
- explicit apply UI
- plan rejection / size mismatch / cross-domain rejection
- gameplay schema validation + atomic replacement
- visual async PNG decode + detached candidate + rollback
- opposite-domain preservation

CI run #111 (`33963398550`): **116/116 pass**。

## 3. NEXT TASK

# visual map/cell JSON v2 non-destructive round-trip

legacy visual v1はflattened PNGでlayer情報を失う。v2ではeditor visual workspaceを非破壊で保存/復元する。

unified mapそのものをeditor-only save formatとして流用せず、**visual DTO v2を定義し、必要に応じてunifiedMap.visualへadapterする**。

## 4. 保存対象

最低限:

- format/version
- cell resolution
- map cols/rows
- background/display settingsの必要部分
- baked cell image
- CELL layers[]
- layer order
- id / type / name
- visible / opacity / blendMode
- affine
- filters
- raster/grid PNG content
- text string/font/color
- cellCurrentIdまたは同等current-layer metadata

## 5. 保存しない

- TOOL layers
- Undo/Redo history
- selection
- transient drag/gizmo state
- image workspace
- asset browser state
- monster review state
- gameplay semantics

これらをv2データから捏造しない。

## 6. 必須設計

### pure DTO/module優先

serialize/parse/validate/normalizeはDOM非依存にする。Canvas→PNG / PNG→runtime imageはcallback注入。

候補module名は既存命名に合わせる。既存名を無意味に変更しない。

### map v2 / cell v2

両方を非破壊round-trip可能にする。cell export/importがmap全体へ不要な副作用を出さない。

### backward compatibility

legacy visual map/cell v1読込を維持する。v1はlossyであることをUI/仕様で明示し、存在しないlayer stackを捏造しない。

### atomicity

parse/decode/validationを完了してdetached candidateを構築してからruntimeをreplaceする。失敗時は現stateを保持する。

### gameplay isolation

visual map/cell I/Oからtile_id / terrain / passable / encounter / event等を変更しない。

## 7. acceptance criteria

1. visual map v2 save→load→saveでsemantic equality
2. visual cell v2 save→load→saveでsemantic equality
3. raster/grid/text layer metadataを保持
4. baked contentを保持
5. layer order / id / current-layer metadataを保持または安全fallback
6. TOOL/Undo/selectionを永続化しない
7. legacy v1 importを維持
8. malformed/unsupported versionをreject
9. decode failureでpartial mutationなし
10. gameplay state不変
11. existing gameplay/visual unified applyを壊さない
12. full Node/static/whitespace checks pass

## 8. tests

必須:

- pure DTO validation/round-trip
- raster/grid/text mixed layers
- current-layer valid/invalid fallback
- map v2 round-trip
- cell v2 round-trip
- v1 compatibility
- malformed/version rejection
- async decode failure atomicity
- gameplay preservation
- browser/static wiring

検証:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

## 9. 今回やらない

- gameplay/visual actual applyの作り直し
- index/editor全面統合
- TOOL persistence
- unified Undo
- BroadcastChannelでmap data共有
- tileset hardening
- monster変更
- React/Vue移植

## 10. PR単位

1 PR = visual map/cell JSON v2 round-trip。unified UX全面統合を混ぜない。

PR本文に:

- v2 format/schema
- map/cell boundaries
- preserved fields
- intentionally non-persistent fields
- legacy v1 behavior
- atomicity
- gameplay isolation
- tests
- browser verification
- known limitations

を記載して停止する。
