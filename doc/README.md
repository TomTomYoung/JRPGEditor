# DQ1Editor documentation

最終調査日: 2026-09-03 (JST)

この `doc/` は、現行 `master` の実装と GitHub 上の開発履歴を基準に、DQ1Editor の現在地を整理したものです。

- [progress.md](./progress.md) — 開発進捗、主要な実装履歴、未マージPR、課題
- [current-spec.md](./current-spec.md) — 現状の機能仕様、データ構造、操作モデル、ファイルごとの役割
- [codex-image-mode-instructions.md](./codex-image-mode-instructions.md) — Codex向け実装指示書。軽量画像編集モード、画像取込、ドット化、ドット編集、保存要件
- [unified-editor-design.md](./unified-editor-design.md) — gameplayとvisualの共通データモデル、座標、versioning、migration、段階的UI統合設計

## 基準リビジョン

- default branch: `master`
- 調査時点の HEAD: `ca5782e600ba7c7ce6832158ec58302f6772da64`
- HEAD 日時: 2025-09-30 07:21:40 UTC
- HEAD 内容: PR #28 `Gate bake tool layer controls behind edit button` のマージ

2026-09-03 の調査時点では、2025-09-30 以降に `master` へ新しいコミットは確認できませんでした。

## 現在のリポジトリ構成

実装は現状ほぼ単一 HTML + JavaScript で、ルートに次の2系統があります。

1. `index.html`
   - DQ1風マップの「ゲームデータ」編集を主目的とするエディタ。
   - タイル、地形、通行可否、エンカウント、イベント、開始位置を編集。
   - JSON Schema / Ajv による検証、YAML/JSON 入出力を持つ。

2. `editor.html`
   - セル／マップの「画像・レイヤー」編集を主目的とするエディタ。
   - セル単位レイヤー、ツールレイヤー、アフィン、フィルタ、焼き付け、画像/JSON 入出力を持つ。
   - 2025-09-24〜09-30 の開発の大部分はこちらに集中している。

3. `unified-preview.html`
   - version 2統合JSON、または旧gameplay / visual JSONを読み込む読取専用プレビュー。
   - gameplay属性とvisualのbaked画像を同じ座標のカードに表示する。

現時点では編集UIは統合されておらず、統合プレビューから既存editor stateへの書戻しも行いません。
