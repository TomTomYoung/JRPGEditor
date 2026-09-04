# DQ1Editor documentation

最終更新: 2026-09-04 (JST)
対象: `master`

この `doc/` は、現行実装・統合基盤・Codex向け次作業を整理するためのドキュメントです。

## ドキュメント一覧

- [progress.md](./progress.md) — 現在の到達点、PR進捗、テスト状況、残課題、次の優先順位
- [current-spec.md](./current-spec.md) — `index.html` / `editor.html` / `unified-preview.html` と共通moduleの現行仕様
- [unified-editor-design.md](./unified-editor-design.md) — gameplay / visual統合データモデル、migration、import/export境界、段階的統合方針
- [codex-image-mode-instructions.md](./codex-image-mode-instructions.md) — Codex向け作業指示書。現在は画像機能追加ではなく unified import適用を中心に管理
- [monster-asset-pipeline.md](./monster-asset-pipeline.md) — オリジナルモンスター素材の画像規格、生成→格納→レビュー→ドット編集→approved候補書出しの半自動運用方針
- [monster-roster.md](./monster-roster.md) — 40体を5バッチ×8体で管理するproduction roster。機械可読な正本は `assets/monsters/roster.json`

一次レビューの機械可読結果:

- `assets/monsters/reviews/review-2026-09-04.json`
- 40 / 40体レビュー済み
- candidate 34体
- needs-edit 5体
- hold 1体
- approved への自動昇格は行っていない

## 実装基準

2026-09-03時点で確認済みの主要実装基準は次です。

- PR #29: 軽量画像編集モード
- PR #30: 素材ブラウザ、量子化、選択/変形、image→layer転送
- PR #31: unified map v2、migration / validation基盤
- PR #32: editor-state adapters、read-only統合プレビュー、current-cell同期
- PR #33: unified JSON export、preview受渡し、migration preview、import application plan

PR #33 merge commit:

- `d01dd975e8e8f113a619d6d3d95d42282859ff1a`

その後のドキュメント更新とmonster asset pipeline実装で `master` HEAD は進むため、このSHAは統合基盤の基準点として扱います。

## 現在の構成

### `index.html`

DQ1風マップの gameplay / logical data editor。

- tile / terrain / passable
- encounter
- event
- start position
- YAML / JSON
- Ajv / JSON Schema validation
- unified v2 JSON export
- unified previewへのone-shot受渡し

### `editor.html`

visual / pixel / layer editor。

- CELL / TOOL layers
- raster / grid / text
- affine / filters / opacity / blend
- bake
- map / cell image I/O
- image mode
- asset folder / palette / pixel editing / selection / transform
- image → CELL / TOOL layer転送
- manifest連動 `Monsters` asset browser
- monster ID / metadataをimage workspaceへ引継ぎ
- approved候補PNG / manifest更新案の書出し
- generated 40体のReview queue（candidate / 要修正 / 保留、localStorage保存、review JSON入出力、次の未判定送り）
- unified v2 JSON export
- unified previewへのone-shot受渡し

### `assets/monsters/`

モンスター素材pipeline。

- `manifest.json`: 実在するgenerated / approved素材
- `roster.json`: 40体production plan
- `generated/`: 未調整素材
- `approved/`: 採用済み素材
- `reviews/`: 一次レビュー結果
- 現在 `batch-001`〜`batch-005` の40体をgenerated登録済み
- `ash_monk.png` はレビュー時の実デコード検査で破損を検出し、48×48の有効なPNGへ差し替え済み

### `unified-preview.html`

read-only unified preview / import inspection UI。

- unified v2表示
- legacy gameplay / visual migration preview
- gameplay / visualを座標単位で確認
- import前の変更・欠落・エラー表示
- target別application plan表示
- current-cell座標同期

### `src/`

UI非依存の統合処理を段階的に分離しています。

主要module:

- `unified-map.mjs`
- `unified-map-adapters.mjs`
- `unified-preview-model.mjs`
- `unified-preview.mjs`
- `cell-selection-channel.mjs`
- `unified-export-browser.mjs`
- `unified-import-preview.mjs`
- `unified-import-plan.mjs`

## 現在の重要な境界

統合JSONの **export・validation・migration preview・application plan生成までは実装済み**です。

一方、統合JSONを既存editor stateへ実際に書き戻す処理はまだ未完成です。

現在の統合エディタ側の次段階は:

1. gameplay側の明示的 import apply
2. visual側のPNG decode / layer復元
3. visual map/cell JSONの非破壊round-trip
4. その後に統合UIを進める

monster asset pipelineは40 / 40体 generated・一次レビュー完了。次段階は `needs-edit` 5体の修正、`hold` 1体の方向性判断、candidate 34体の順次approved化。
