# DQ1Editor documentation

最終更新: 2026-09-06 (JST)
対象: `master`

この `doc/` は、現行実装・進捗・作業引継ぎ・monster asset pipeline・unified editor開発方針を整理するためのドキュメントです。

## 最初に読む文書

作業を引き継ぐ場合は、最初に必ず:

- [HANDOFF.md](./HANDOFF.md) — **現在地、3つの作業トラック、次の一手、禁止事項、検証方法をまとめた引継ぎ正面入口**

を読む。

その後、対象作業に応じて下記へ進む。

## ドキュメント一覧

- [HANDOFF.md](./HANDOFF.md) — 現在の引継ぎ正本。別セッション/別担当はここから開始
- [progress.md](./progress.md) — 現在の到達点、完了済み、残課題、優先順位
- [current-spec.md](./current-spec.md) — `index.html` / `editor.html` / `unified-preview.html` / monster browserの現行仕様
- [unified-editor-design.md](./unified-editor-design.md) — gameplay / visual統合データモデル、migration、import/export/apply境界
- [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md) — Track C: map chip / tileset / atlas editorの大型仕様
- [codex-track-c-instructions.md](./codex-track-c-instructions.md) — Codex向けTrack C現在工程（post-PR37 spec-gap hardening）指示
- [codex-image-mode-instructions.md](./codex-image-mode-instructions.md) — Codex向けunified editor次作業指示。monster作業とは別トラック
- [monster-asset-pipeline.md](./monster-asset-pipeline.md) — monster生成→格納→レビュー→修正→approved候補までの半自動運用
- [monster-roster.md](./monster-roster.md) — 40体 / 5 batchのproduction roster
- [monster-review-2026-09-04.md](./monster-review-2026-09-04.md) — 40体一次レビューの履歴（当時のneeds-edit/holdを含む。現在は40体すべて正式採用済み）
- [monster-rendered-640.md](./monster-rendered-640.md) — **最初から高精細生成する640版の正本。現在19/40、残り21体、次バッチと投入手順**

## 現在の3トラック

### A. unified editor

主要実装:

- PR #29: image mode
- PR #30: asset browser / palette / selection / layer transfer
- PR #31: unified map v2 / migration / validation
- PR #32: editor-state forward adapters / read-only preview / current-cell sync
- PR #33: unified JSON export / migration preview / import application plan
- PR #38: gameplay/visual actual apply + browser integration

現在:

```text
unified JSON
  ↓
validation / migration
  ↓
preview
  ↓
application plan
  ↓
gameplay actual apply   完了
  ↓
visual actual apply     完了
  ↓
visual map/cell JSON v2 non-destructive round-trip   ← 次
```

### B. monster asset pipeline

正式pixel-art側:

- production roster 40
- approved 40 / 40
- rejected 0
- current revision r001 × 40
- `large/640` 単純派生版 40 / 40
- Monsters browser: approved / working / large640切替
- working/approved差分表示 + changed-only filter
- Review queue fingerprint対応
- revision status / plan / approve CLI

高精細生成側:

```text
assets/monsters/rendered/640/
assets/monsters/rendered/manifest.json
```

現在:

```text
rendered high-detail 19 / 40
remaining            21
```

次に生成する5体:

```text
reed_serpent
brass_wisp
dusk_bandit
horned_mole
glass_bat
```

**1体 = 1画像。比較表・sprite sheet・複数体コラージュは禁止。**

詳細手順・残り全IDは [monster-rendered-640.md](./monster-rendered-640.md) を正本とする。

一次レビュー時のhold/needs-editは履歴として保持するが、現在は全40体正式採用済み。

### C. tileset / map chip / atlas editor

状態: **C0〜C7主要機能実装済み、spec-gap hardening未完。**

- PR #34: model / validation / legacy adapter
- PR #35: slicer / deterministic row-major packer / atlas core
- PR #36: `tileset.html` / chip pixel editor / manifest consumer baseline
- PR #37: compact/bundle / animation / explicit bitmask-4 autotile、およびC2〜C4拡張
- Track C runtime: `0f959dc57a8054a36a87af0c42dd3d875ab15005`

未完: stable ID allocator永続化、blank add、unknown-reference delete safety、atlas drag/resize、browser E2E。

仕様: [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md)
Codex指示: [codex-track-c-instructions.md](./codex-track-c-instructions.md)

## runtime / CI基準

monster rendered 19/40 + manifest更新後のmaster:

```text
e914c57a3afa11cb4d371b2a0907e6c838b9294f
```

Node tests workflow run #129 (`34032218833`) success。

Track C runtimeはPR #37の `0f959dc57a8054a36a87af0c42dd3d875ab15005`。PR #38はTrack A apply実装を追加し、Track Cコード自体は変更していない。

## 現在の構成

### `index.html`

DQ1風 gameplay / logical map editor。

- tile / terrain / passable
- encounter
- event
- start position
- YAML / JSON
- Ajv / JSON Schema validation
- unified v2 export
- unified preview handoff
- gameplay unified import plan + explicit atomic apply

### `editor.html`

visual / layer / pixel editor。

- CELL / TOOL layers
- raster / grid / text
- affine / filters / opacity / blend
- bake
- map / cell legacy image I/O
- image mode
- asset folder / palette / pixel editing / selection / transform
- image → CELL / TOOL
- manifest連動 Monsters browser
- monster metadata引継ぎ
- approved候補PNG / manifest更新案export
- Review queue / review JSON import-export
- unified v2 export / preview handoff
- visual unified import plan + async decode + explicit apply / rollback

### `tileset.html`

Track C専用tileset / atlas / chip editor。

- Tile Library search/group + multi-select
- image slicer
- manifest + atlas import/export
- row-major / compact repack、power-of-two option
- atlas preview / swap / coordinate move / selected arrangement
- chip pixel editor / Undo-Redo / selection / copy-paste / transforms / 3×3 repeat
- map usage count / duplicate / individual chip PNG export
- usage情報がある場合のreferenced delete拒否
- deterministic ZIP bundle export
- animation editor + preview
- explicit bitmask-4 autotile rule editor
- dirty warning

未完: blank add、deleted ID非再利用の永続保証、usage未読込時のdelete safety、atlas drag/resize、browser E2E。

### `unified-preview.html`

read-only unified preview / import inspection UI。

- unified v2表示
- legacy gameplay / visual migration preview
- application plan表示
- current-cell座標同期

### `assets/monsters/`

- `manifest.json`: generated / approved pixel-art素材の正本
- `roster.json`: 40体production roster
- `generated/`: working source
- `approved/`: current accepted pixel-art
- `revisions/`: immutable approval snapshots
- `large/640/`: approved pixel-artの決定的拡大
- `rendered/640/`: 最初から高精細生成した別系統
- `rendered/manifest.json`: 高精細生成版の進捗正本
- `reviews/`: 機械可読レビュー

## PNG integrity

`ash_monk.png` で「PNG signatureとIHDRは正常だがIDAT streamが破損」という問題が一度発生した。

修正版へ差し替え済みで、`test/monster-assets.test.mjs` はIDAT zlib展開まで検証する。

今後のmonster PNG追加/置換ではこのテストを必ず通す。

## 基本テスト

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

## 重要な境界

- `index.html` と `editor.html` はまだ全面統合しない
- unified previewはread-only
- gameplay/visual actual applyは実装済み。次はvisual map/cell JSON v2
- legacy visual map/cell JSON v1はflattened PNGでlossy
- gameplayとvisualを互いから推測しない
- monster review履歴とmanifest `approved` を混同しない
- monster 40体は全採用済み。旧hold/needs-editは履歴
- `large/640` と `rendered/640` を混同しない
- rendered追加はapproved revision昇格ではない
- Track Cではtile IDとatlas物理位置を混同しない

詳細は [HANDOFF.md](./HANDOFF.md) と [monster-rendered-640.md](./monster-rendered-640.md) を参照する。
