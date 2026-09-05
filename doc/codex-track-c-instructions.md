# Codex向け Track C 実装指示

最終更新: 2026-09-05 (JST)
対象ブランチ: `master`
対象Track: **Track C — tileset / map chip / atlas editor**
現在工程: **P0 gap closure（post-C4 baseline / pre-C5）**

## 1. 最初に読む

1. `doc/HANDOFF.md`
2. `doc/tileset-atlas-editor-spec.md`
3. `doc/current-spec.md`
4. `doc/progress.md`
5. `tileset.html`
6. `src/tileset-browser.mjs`
7. `src/pixel-editor-core.mjs`
8. `src/tileset-map-refs.mjs`
9. C0/C1 pure modules
10. `index.html` のlegacy/manifest tileset処理
11. `test/tileset-*.test.mjs` と `test/pixel-editor-core.test.mjs`

## 2. 現在地

- PR #34: C0 完了
- PR #35: C1 完了
- PR #36: C2/C3/C4 baseline実装済み

master runtime基準:

```text
56464794d4d7b6b3a40dccfe7380f69960d05322
```

CI run #96 (`33941657082`): success / 89 tests pass。

**C0〜C4を再実装しない。**

ただし仕様書P0の全acceptance criteriaはまだ満たしていない。C5へ進む前にそのgapを閉じる。

## 3. 今回のスコープ: P0 gap closure

優先対象:

### A. tile lifecycle

- blank tile add
- selected tile duplicate
- duplicateは新しいstable IDを発行する
- deleteは参照確認を前提とし、referenced tileを既定で拒否する
- old IDを自動再利用しない
- lifecycle操作後も他tile IDを変更しない

### B. atlas P0不足

- drag moveまたは同等の明示interactive move
- atlas canvas resizeの最低限
- row/column appendまたはresizeを使った安全な拡張
- overlap / out-of-boundsは既存validationで拒否
- move/rebuildでstable IDを変更しない

### C. round-trip / tests

- add / duplicate / delete / move / resizeのpure testを追加
- manifest semantic round-tripを維持
- atlas pixel内容を壊さないことを検証
- legacy grid modeを壊さない
- manifest consumerを壊さない

### D. browser validation

- static testsを更新
- 可能ならHTTP/browser smoke test
- E2Eを実行できない場合はPR本文へ明記

## 4. 今回やらない

- compact packing
- ZIP/source bundle
- full usage-count analytics
- animation
- autotile
- unified editor import apply
- terrain/passable/eventの自動推測/自動適用
- tile ID remap
- map cell自動書換え
- React/Vue等への移植

これらはC5/C6/C7または別Track。

## 5. 絶対不変条件

```text
map cell.tile_id
  -> stable logical tiles[].id
  -> atlas rect
  -> atlas pixels
```

- atlas reorder / move / repack / resizeでtile IDを変更しない
- legacy PNG modeを維持する
- manifest modeはstable IDでrectを解決する
- gameplay semanticsをvisual tileから推測しない
- destructive auto-repair禁止
- duplicate ID / overlap / out-of-boundsを黙って直さない

## 6. 既存APIを再利用する

C0/C1:

- `createTileset`
- `reorderTiles`
- `withTileRects`
- `validateTileset` / `assertTileset` / `serializeTileset` / `parseTileset`
- `adaptLegacyGridTileset`
- `sliceImageGrid` / `assignSliceIds`
- `packRowMajor`
- `moveTileRect` / `swapTileRects` / `applyAtlasLayout` / `buildAtlasPixels`

PR #36:

- `src/pixel-editor-core.mjs`
- `src/tileset-map-refs.mjs`
- `src/tileset-browser.mjs`

既存の意味をDOM側へ重複実装しない。

## 7. acceptance criteria

1. add blankで新stable IDを発行できる
2. duplicateで元IDを変えず新IDを作れる
3. referenced deleteを既定拒否できる
4. unreferenced delete後も他IDを変えない
5. atlas interactive move後もID不変
6. atlas拡張後も既存rect/IDを破壊しない
7. invalid overlap/boundsをrejectする
8. manifest export/importのsemantic equalityを維持
9. atlas pixel内容を保持する
10. legacy consumerを壊さない
11. manifest consumerを壊さない
12. full Node tests pass
13. static check pass
14. `git diff --check` pass
15. C5/C6/C7へ越境しない

## 8. 必須検証

```bash
node test/p0-static-check.mjs
node --test test/tileset-*.test.mjs test/pixel-editor-core.test.mjs
node --test test/*.test.mjs
git diff --check
```

## 9. PR単位

このP0 gap closureを1 PRとして完了させて停止する。

PR本文に:

- closed P0 gaps
- stable ID invariantの維持方法
- reference-safe deleteの扱い
- atlas resize/moveのvalidation
- tests
- browser smoke/E2E実施有無
- C5以降未着手

を明記する。
