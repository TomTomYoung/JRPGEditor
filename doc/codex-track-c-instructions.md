# Codex向け Track C 実装指示

最終更新: 2026-09-04 (JST)
対象ブランチ: `master`
対象Track: **Track C — tileset / map chip / atlas editor**

## 1. 最初に読む

必ず以下の順で読むこと。

1. `doc/HANDOFF.md`
2. `doc/tileset-atlas-editor-spec.md`
3. `doc/current-spec.md`
4. `doc/progress.md`
5. `src/tileset-model.mjs`
6. `src/tileset-validation.mjs`
7. `src/tileset-legacy-adapter.mjs`
8. `src/tileset-slicer.mjs`
9. `src/tileset-packer.mjs`
10. `src/tileset-atlas.mjs`
11. `test/tileset-*.test.mjs`
12. `index.html` の既存tileset処理

## 2. 現在地

C0/C1は完了してmasterへmerge済み。

- PR #34: C0 model / validation / legacy-grid adapter
- PR #35: C1 slicer / deterministic row-major packer / atlas core

現在のmaster基準:

```text
65e5f147f0543fa05ee5b58f84ad4c6221ae4c27
```

Node tests workflow run #83 (`33866068386`) success。

**C0/C1を再実装しない。**

既存pure APIを前提にC2へ進む。

## 3. 今回の作業: C2 `tileset.html` UI

今回のスコープは **C2のみ**。

新規:

```text
tileset.html
```

必要なら小さなbrowser helper moduleを `src/` に追加してよい。ただしpure coreの責務をDOMへ戻さない。

### C2で実装する

- Tile Library
  - tile thumbnail
  - stable ID表示
  - name表示
  - search
  - group/tag filterの最低限
  - tile selection
- Slice UI
  - PNG/JPEG/WebP load
  - tile width/height
  - offset X/Y
  - margin
  - spacing X/Y
  - columns/rows auto detect
  - slice overlay preview
  - selected/all import
  - ID assignmentは `assignSliceIds()` を使う
- Atlas UI
  - atlas preview
  - tile rect overlay
  - ID/name overlay
  - zoom
  - tile selection
  - move/swap等は既存 `tileset-atlas.mjs` のAPIを利用
  - row-major repackは `packRowMajor()` + `applyAtlasLayout()` を利用
- Properties
  - IDは表示中心。自動再採番しない
  - name
  - tags
  - group
  - rect表示
- import/export
  - manifest JSON import/export
  - atlas PNG import
  - atlas PNG export
  - manifest validationを必ず通す
- dirty state
  - working dirty表示
  - page離脱時warningの最低限

## 4. C2では実装しない

以下は次段階なので今回触らない。

- C3 map chip pixel editor
- C4 `index.html` manifest consumer integration
- animation
- autotile
- compact packing
- ZIP/source bundle
- map使用数解析
- React/Vue等への移植
- `editor.html`へのTrack C UI統合
- `tile_id`の自動再採番
- map cellの自動書換え

`index.html` / `editor.html` は、C2のために不要なら変更しない。

## 5. 絶対に維持する不変条件

### stable tile ID

```text
map tile_id
  -> logical tiles[].id
  -> atlas rect
```

atlas move / reorder / repackで `tiles[].id` を変えない。

### legacy互換

legacy grid PNGを明示変換する場合、row-major IDを維持する。

### gameplayとの境界

- visual tileからterrain/passable/eventを推測しない
- suggested gameplayがあってもmapへ暗黙適用しない
- map dataをC2から書き換えない

### validation

破壊的な自動修復をしない。

- duplicate ID: reject
- overlap: reject
- out-of-bounds: reject
- invalid atlas dimensions: reject

## 6. 既存API

### C0

`src/tileset-model.mjs`

- `createTileset()`
- `reorderTiles()`
- `withTileRects()`

`src/tileset-validation.mjs`

- `validateTileset()`
- `assertTileset()`
- `serializeTileset()`
- `parseTileset()`

`src/tileset-legacy-adapter.mjs`

- `adaptLegacyGridTileset()`

### C1

`src/tileset-slicer.mjs`

- `sliceImageGrid()`
- `assignSliceIds()`

`src/tileset-packer.mjs`

- `packRowMajor()`

`src/tileset-atlas.mjs`

- `moveTileRect()`
- `swapTileRects()`
- `applyAtlasLayout()`
- `buildAtlasPixels()`

これらの意味を重複実装しない。

## 7. C2 acceptance criteria

最低限:

1. `tileset.html` が存在し、単独でHTTP server経由で開ける
2. manifest JSONを読み込める
3. atlas PNGを読み込める
4. manifest tileを一覧・選択できる
5. stable tile IDを表示する
6. slicer previewが動く
7. slice import時にstable IDを発行できる
8. atlas previewでtile rectを確認できる
9. move/swap/repack後もtile IDが変わらない
10. manifest JSONを書き出せる
11. atlas PNGを書き出せる
12. invalid manifestは明示エラーでrejectする
13. C3/C4へ越境しない
14. `test/tileset-browser-static.test.mjs` を追加する
15. existing tileset pure testsを壊さない
16. full Node testsを通す

## 8. 必須検証

```bash
node test/p0-static-check.mjs
node --test test/tileset-*.test.mjs
node --test test/*.test.mjs
git diff --check
```

可能ならHTTP smoke testも行う。

browser E2Eを実行できない場合は、その事実をPR本文に明記する。

## 9. PR単位

C2完了時点でPRを作成して停止する。

**C3以降へ自動的に進まない。**

PR本文には:

- 変更範囲
- stable ID invariantの維持方法
- 使用した既存pure API
- tests
- browser E2E実施有無
- C3/C4未実装であること

を明記する。
