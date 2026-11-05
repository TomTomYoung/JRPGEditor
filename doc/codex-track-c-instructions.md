# Codex向け Track C 実装指示

最終更新: 2026-09-05 (JST)
対象ブランチ: `master`
対象Track: **Track C — tileset / map chip / atlas editor**
この文書はpost-PR37の実装指示です。対応した処理と確認範囲は[タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)を参照してください。

## 1. 最初に読む

1. `doc/HANDOFF.md`
2. `doc/tileset-atlas-editor-spec.md`
3. `doc/current-spec.md`
4. `doc/progress.md`
5. `tileset.html`
6. `src/tileset-browser.mjs`
7. `src/tileset-model.mjs` / `src/tileset-validation.mjs`
8. `src/tileset-packer.mjs` / `src/tileset-atlas.mjs`
9. `src/tileset-map-refs.mjs` / `src/tileset-io.mjs`
10. `src/tileset-animation.mjs` / `src/tileset-autotile.mjs`
11. `index.html` のlegacy/manifest/animation/autotile処理
12. `test/tileset-*.test.mjs` と `test/pixel-editor-core.test.mjs`

## 2. 現在地

- PR #34: C0
- PR #35: C1
- PR #36: C2/C3/C4 baseline
- PR #37: C5/C6/C7主要機能 + C2〜C4拡張

Track C runtime基準:

```text
0f959dc57a8054a36a87af0c42dd3d875ab15005  PR #37 merge
```

overall master: `9cda49dfb94180c327fc1f98c45cdd48fc695a6c` (PR #38)。PR #38はTrack Cコードを変更していない。

latest full CI run #111 (`33963398550`): success / 116 tests pass。

**C0〜C7を再実装しない。**

ただし仕様完全完了ではない。今回は工程追加ではなく既存仕様gapを閉じる。

## 3. 今回のスコープ: spec-gap hardening

### A. stable ID lifecycle correctness

最優先。

現duplicateは `Math.max(...manifest.tiles.map(...))+1` なので、最大IDを削除した後は削除済みIDを再利用し得る。仕様の「削除済みIDを自動再利用しない」をround-trip後も保証すること。

要件:

- 新規ID allocatorを永続化する
- deleteでallocatorを巻き戻さない
- export/import後も次IDが維持される
- legacy manifestとの互換を保つ
- 既存tile IDは一切変更しない

推奨: version 1互換のoptional top-level `next_tile_id` 等を導入し、validation/model/legacy adapter/importで整合させる。ただし同等以上に安全な永続方式なら可。

### B. blank tile add

- logical tile sizeの透明blank tileを追加
- allocatorから新stable IDを発行
- pixelsByIdへ透明RGBA bufferを追加
- atlas layoutを安全に拡張/repack
- 既存IDは変更しない

### C. reference-safe delete境界

現状はusage map未読込でもdelete可能。P0ではforce deleteを実装しない方針なので、安全側へ倒す。

- reference stateがunknownならdeleteを拒否
- usage mapを明示読込して0参照を確認した場合のみdelete可能
- referencedなら拒否
- 「1 mapだけ確認済み」と「repository全map安全」を混同しない
- 複数map横断を実装しない場合はUI/docで境界を明示

### D. atlas P0不足

最低限:

- atlas canvas上のdrag move
- atlas width/height resize
- row/column appendまたは同等の安全な拡張操作
- overlap / out-of-boundsはvalidationでreject
- move/resizeでtile IDを変更しない

### E. tests / browser validation

追加必須:

- deleted-max-ID後も新IDが再利用されない
- export/import後もallocatorが継続
- blank add
- unknown-reference delete reject
- referenced delete reject
- unreferenced delete preserves other IDs
- drag/resize preserves stable IDs
- invalid overlap/bounds reject
- existing compact/animation/autotile testsを維持

可能ならHTTP/browser smoke/E2Eを追加。実行不能ならPR本文に明記。

## 4. 今回やらない

- C0〜C7の作り直し
- animation/autotileの別方式への全面再設計
- gameplay semanticsの画像推測
- tile ID remap
- map cellの暗黙書換え
- force delete
- React/Vue移植
- unified editor import apply

## 5. 絶対不変条件

```text
map cell.tile_id
  -> stable logical tiles[].id
  -> atlas rect
  -> atlas pixels
```

- atlas reorder / move / repack / compact / resizeでtile IDを変更しない
- deleted IDを自動再利用しない
- legacy PNG modeを維持
- manifest modeはstable IDでrectを解決
- gameplay semanticsをvisual tileから推測しない
- destructive auto-repair禁止
- duplicate ID / overlap / out-of-boundsを黙って修復しない

## 6. 既存実装を再利用する

- C0/C1 pure APIs
- `src/pixel-editor-core.mjs`
- `src/tileset-map-refs.mjs`
- `src/tileset-io.mjs`
- `src/tileset-animation.mjs`
- `src/tileset-autotile.mjs`
- `packCompact`

意味をDOM側へ重複実装しない。

## 7. acceptance criteria

1. deleted IDをexport/import後も再利用しない
2. blank addが新stable IDで動く
3. unknown reference stateではdelete拒否
4. referenced delete拒否
5. unreferenced deleteで他ID不変
6. drag moveでID不変
7. atlas resize/appendで既存ID/rectを意図せず破壊しない
8. invalid overlap/bounds reject
9. legacy consumerを壊さない
10. manifest/compact/animation/autotileを壊さない
11. full Node tests pass
12. static check pass
13. `git diff --check` pass

## 8. 必須検証

```bash
node test/p0-static-check.mjs
node --test test/tileset-*.test.mjs test/pixel-editor-core.test.mjs
node --test test/*.test.mjs
git diff --check
```

## 9. PR単位

このhardeningを1 PRとして完了させて停止する。

PR本文に:

- stable ID allocatorの永続方式
- deleted ID非再利用の保証方法
- blank add
- delete safetyの境界
- atlas drag/resize
- tests
- browser smoke/E2E実施有無
- C0〜C7既存機能を壊していないこと

を明記する。
