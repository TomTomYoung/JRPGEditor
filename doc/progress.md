# DQ1Editor 開発進捗

最終調査日: 2026-09-03 (JST)

## 1. 現在地

現行 `master` は `ca5782e600ba7c7ce6832158ec58302f6772da64`（2025-09-30）です。

開発は大きく2段階に分かれています。

- `index.html`: DQ1風マップの論理データ編集基盤
- `editor.html`: セル／画像レイヤー編集基盤

直近の開発はほぼ `editor.html` に集中しており、特に「セルごとのレイヤースタック」と「焼き付け用ツールレイヤー」を整理し、操作対象となる current layer を統一する方向で進んでいます。

## 2. 実装済みの主な進捗

### 2.1 初期の表示・編集系

PR #1〜#2 で以下を追加。

- 背景色選択
- マップグリッド表示切替
- セル内部グリッド表示切替

### 2.2 非破壊フィルタ

PR #3〜#7 でレイヤーフィルタを段階的に追加・整理。

現在のフィルタ種別:

- grayscale
- binarize
- erosion
- dilation
- gaussian

最終的に単純なチェックボックス群ではなく、順序を持つ filter stack として管理される構造になっています。

### 2.3 アフィン変形

PR #8、#13、#14 などで以下を追加・修正。

- 平行移動
- 拡大縮小
- 回転
- shear X/Y
- mirror X/Y
- セル中央基準での拡大縮小
- セル中央基準での回転
- ドラッグ操作用アフィンギズモ
- ギズモ操作時のセル誤選択防止

### 2.4 マップ／セル編集モード

PR #9〜#12 で以下を実装。

- マップモード
- セルモード
- ズーム +/-
- ズームスライダー
- セルモードでは current cell のみを拡大表示
- 選択セルと current cell の区別
- current cell の強調表示

### 2.5 レイヤー合成

PR #15〜#16 でレイヤーごとに以下を追加。

- blend mode
- opacity
- 焼き付け時に opacity を反映するかの切替

表示時・焼き付け時の両方でレイヤー属性を利用する設計です。

### 2.6 マップ／セル I/O

PR #17 で以下を追加。

- マップ画像書き出し
- マップ画像読み込み
- マップJSON書き出し
- マップJSON読み込み
- セル画像書き出し
- セル画像読み込み
- セルJSON書き出し
- セルJSON読み込み

### 2.7 セル単位レイヤースタック

PR #18 で構造が大きく変更されました。

- 各セルが独自の `layers` を保持
- 各セルが `cellCurrentId` を保持
- raster / grid / text のセルレイヤー追加
- レイヤー移動、削除、消去
- セルレイヤーをマップ合成に参加

これが現在の `editor.html` の中核です。

### 2.8 焼き付け用ツールレイヤー

PR #18〜#20 で、セルレイヤーとは別に「焼き付けレイヤーツール」を導入。

主な仕様:

- ツールレイヤーは current cell を基準位置として保持
- raster / grid / text を追加可能
- 非破壊焼き付け
- 焼き付け後にツールレイヤーを削除する破壊的焼き付け
- 可視ツールレイヤーの一括焼き付け
- bake tool が非選択時はツールレイヤーを通常表示から外す
- bake tool 中はアフィンギズモを再利用可能

### 2.9 current layer の統一

PR #23、#25、#26 で current layer 周りを整理。

現行実装は以下の3つを同期しています。

- セルスコープの current: `cellCurrentId`
- ツールスコープの current: `toolCurrentId`
- 全体 current: `globalCurrent = { scope, id }`

操作対象をセルレイヤー／ツールレイヤー間で一意に切り替える設計です。

### 2.10 ツールレイヤー編集 UI

PR #27〜#28 で以下を追加。

- `ツールレイヤーを編集` ボタン
- bake tool を開いた時のみレイヤー管理部を展開
- ツールレイヤー管理パネルを常時露出させない UI

### 2.11 軽量画像編集モード

`editor.html` に map / cell とは独立した image mode を追加しました。

- ファイル選択およびドラッグ＆ドロップによる PNG / JPEG / WebP 読込
- nearest / bilinear 縮小、色数制限、alpha 保持、ディザリング
- ピクセルグリッド付き拡大表示と抽出パレット
- ペン、消しゴム、スポイト、塗りつぶし、直線、矩形
- Undo / Redo
- PNG と version 付き JSON の書き出し、JSON 再読込

画像ワークスペースの状態と入力イベントは既存のセル／ツールレイヤーから分離しています。

## 3. 現在 open の PR

調査時点で open PR は次の4件です。

- #19 `Improve layer scope routing and serialization fidelity`
- #21 `Align tool layers with current cell and centralize layer selection`
- #22 同上の別ブランチ
- #24 同上の別ブランチ

ただし #21/#22/#24 と同趣旨の変更は #23、#25、#26 等を経て既に `master` 側へ取り込まれているため、これらは実質的に重複・旧ブランチ化している可能性が高いです。

#19 は serialization fidelity や affine/filter/bake データ保持改善を含むため、現行 `master` と差分比較して有効部分が残っているか確認する価値があります。

## 4. テスト状況

GitHub 上の各 PR では、多くが以下の状態です。

- automated test: なし
- UI変更: 未テスト、または手動確認のみ

現在のリポジトリにはテストスイート、CI設定、package 構成は見当たらず、単一HTMLをブラウザで動かす開発形態です。

そのため、機能量に対して回帰テストの保証は弱い状態です。

## 5. 現在確認できる技術的な注意点

### 5.1 `editor.html` に同一 id が2個ある

現行 `master` では `id="toolLayerEditButton"` のボタンが2箇所存在します。

JavaScript は `document.querySelector('#toolLayerEditButton')` で取得しているため、原則として最初の要素だけが参照されます。

PR #28 は「bake tool properties section に移す」という意図ですが、旧ボタンが残っているように見えるため、DOM ID 重複として整理した方が安全です。

### 5.2 2つのエディタが未統合

`index.html` は DQ1ゲームデータ寄り、`editor.html` は画像レイヤー寄りで、データ構造も別です。

そのため現状は、1つの DQ1 マップを作る際に

- 論理情報
- 見た目／レイヤー情報

を同じデータモデルで扱うところまでは到達していません。

### 5.3 `editor.html` の責務が大きい

HTML/CSS/状態管理/レンダリング/I/O/フィルタ/アフィン/レイヤー管理が1ファイルに集中しています。

今後変更量が増える場合、少なくとも以下の分離が有効です。

- state/model
- renderer
- layer/filter/affine
- import/export
- UI binding

## 6. 次に進めるなら優先度が高い項目

1. open PR #19/#21/#22/#24 の整理・close
2. `toolLayerEditButton` の DOM ID 重複解消
3. `editor.html` の JSON round-trip を実データで確認
4. filter / affine / opacity / blend mode / bake の保存復元テスト
5. `index.html` と `editor.html` の統合方針決定
6. 最低限のブラウザ自動テスト導入
7. `editor.html` のモジュール分割

## 7. 進捗の要約

現状は「単純なマップペイント試作」段階を越えており、`editor.html` には画像編集ソフトに近いレイヤー操作基盤がかなり実装されています。

一方で、DQ1ゲームデータ編集機能を持つ `index.html` と画像レイヤー編集機能を持つ `editor.html` がまだ別系統なので、プロジェクト全体としては「編集機能の部品は揃ってきたが、最終的な統一 DQ1Editor には未統合」という段階です。
