# DQ1Editor 開発進捗

最終調査日: 2026-09-03 (JST)
対象ブランチ: `master`

## 1. 現在地

現行 `master` の確認時点 HEAD は次です。

- `96a7c2ad1fd9c68f0e3f69b169cef1316cf42134`
- `Merge pull request #30 from TomTomYoung/codex-s1zsri`
- PR #30: `Image editor: asset browser, quantization/palette, selection/transform, layer transfer, and add static checks`

プロジェクトは現在も2系統です。

- `index.html`: DQ1風マップの論理データ編集
- `editor.html`: セル／画像レイヤー／画像素材編集

2026-09-03 の作業で `editor.html` の画像編集機能が大きく進み、単なる補助画像エディタではなく、**素材取込 → ドット化 → 手修正 → セル／ツールレイヤーへ転送**まで通る状態になりました。

一方、プロジェクト全体の最大課題は次の2点です。

1. `editor.html` の map/cell JSON がレイヤー構造を保存せず、合成済み PNG へ flatten している
2. `index.html` のゲームロジックモデルと `editor.html` の visual layer モデルが未統合

---

## 2. 実装済みの主な進捗

### 2.1 表示・編集基盤

PR #1〜#2:

- 背景色
- マップグリッド
- セル内部グリッド

### 2.2 非破壊フィルタ

PR #3〜#7:

- grayscale
- binarize
- erosion
- dilation
- gaussian
- 順序付き filter stack
- filter cache

### 2.3 アフィン変形

PR #8、#13、#14 など:

- translation
- scale
- rotation
- shear X/Y
- mirror X/Y
- center pivot
- affine gizmo
- ギズモ操作時のセル誤選択防止

### 2.4 map / cell 編集モード

PR #9〜#12:

- map mode
- cell mode
- zoom +/-
- zoom slider
- current cell の単独拡大表示
- selecting cell / current cell の分離

### 2.5 レイヤー合成

PR #15〜#16:

- blend mode
- opacity
- bake時のalpha反映切替

### 2.6 map / cell I/O

PR #17:

- map image import/export
- cell image import/export
- map JSON import/export
- cell JSON import/export

ただし **JSONは現行実装では非破壊レイヤー構造を保存していません**。詳細は後述。

### 2.7 CELL layer stack

PR #18:

- セルごとの `layers[]`
- `cellCurrentId`
- raster / grid / text
- add / remove / reorder / clear
- map合成への参加

### 2.8 TOOL layer / bake

PR #18〜#20:

- raster / grid / text tool layer
- current cell追従
- non-destructive bake
- bake後のsource削除
- visible tool layers一括bake
- bake tool非選択時の通常表示除外

### 2.9 current layer 統一

PR #23、#25、#26:

- cell current: `cellCurrentId`
- tool current: `toolCurrentId`
- global current: `{ scope, id }`
- scope間 fallback / synchronization

### 2.10 tool layer UI

PR #27〜#28:

- `ツールレイヤーを編集`
- bake layer panel の展開制御

`toolLayerEditButton` の重複IDはその後解消済みです。

---

## 3. 画像編集モードの進捗

### 3.1 PR #29: 初期画像編集モード

PR #29 で `image` mode を追加。

実装:

- PNG / JPEG / WebP 読込
- D&D
- 元画像 preview
- width / height
- aspect ratio lock
- nearest / bilinear
- simple quantization
- alpha保持
- Floyd–Steinberg dithering
- pixel grid / zoom
- pen / eraser / picker / fill / line / rect
- palette表示
- Undo / Redo
- PNG export
- version付き image JSON import/export

PR #29 後、`1df286a8f324f62cf375c4dc0489056223388f5a` で以下を追加修正済み。

- fill後のpalette更新
- line / rect の mouseup 終点処理
- 左クリック限定
- 同一ファイル再選択
- aspect ratio双方向同期
- zoom安全上限
- image JSON入力検証と設定復元

### 3.2 PR #30: 画像モード実用化

PR #30 で、前回ロードマップの P1〜P4 相当がほぼ一括実装されました。

#### 素材ブラウザ

- `webkitdirectory` によるフォルダ選択
- PNG / JPEG / WebP 抽出
- サムネイル一覧
- 最大500素材
- 複数画像D&D
- サムネイルクリック読込
- object URL の明示解放

#### 量子化 / palette

- simple quantization
- median cut
- custom palette nearest mapping
- custom palette追加 / 編集 / 削除
- 現在画像からpalette抽出
- quantization方式とcustom paletteのimage JSON round-trip

#### selection / clipboard / transform

- 矩形選択
- 選択範囲移動
- 内部clipboard copy / paste
- selection cancel
- horizontal flip
- vertical flip
- clockwise 90° rotation
- counter-clockwise 90° rotation

#### image → layer transfer

- image work → current cell の新規 raster layer
- image work → current cell 位置の新規 raster tool layer
- nearest neighborで `n×n` へ変換
- 転送先を current layer に設定
- image work 自体は非破壊で保持

---

## 4. テスト状況

### 4.1 静的チェック

PR #30 で `test/p0-static-check.mjs` が追加されました。

Node.js標準機能だけで以下を確認します。

- `index.html` の inline JavaScript syntax
- `editor.html` の inline JavaScript syntax
- duplicate HTML id
- 画像モードの主要control ID存在

PR #30 ではこのチェックが成功しています。

### 4.2 実ブラウザテスト

依然として弱いです。

Codex環境では Chromium / Chrome / Firefox / Playwright が利用できず、Playwright導入も npm registry 403 により実行できませんでした。

そのため以下は実ブラウザE2Eとしては未保証です。

- PNG / JPEG / WebP 実読込
- folder chooser
- multi-file D&D
- simple / median cut / custom palette の表示上の挙動
- selection / move / copy / paste
- flip / rotate
- image → cell/tool transfer
- Undo / Redo の長い操作列
- map / cell / image モード往復
- bake / affine / filter のUI回帰

**Codexに同じPlaywright導入失敗を毎回繰り返させるのは優先しません。** 実ブラウザ確認ができない環境では静的チェックを維持し、ユーザー側で発見された再現可能な不具合を優先して修正します。

---

## 5. 現在の重要な技術課題

### 5.1 map JSON が layer stack を保存していない

現行 `editor.html` の map JSON export は、各cellを `cell.canvas.toDataURL("image/png")` に変換して `cells[]` に保存しています。

したがって保存時に次が失われます。

- layer type
- layer順序
- layer name
- visibility
- opacity
- blendMode
- affine
- filter stack
- text layer metadata
- `cellCurrentId`

import後は、合成済み画像をラスタとして復元するだけです。

これは現在の最重要実装課題です。

### 5.2 cell JSON も flatten される

cell JSON も `mapCells[index].canvas.toDataURL("image/png")` を `data` として保存するため、同じくレイヤー構造を失います。

### 5.3 open PR #19

PR #19 `Improve layer scope routing and serialization fidelity` は古いbaseですが、affine / filter / bake data の serialization 改善を意図しています。

**そのままmergeしてはいけません。**

現在の `master` と比較し、serializationに有効な考え方・コードだけを移植候補として扱う価値があります。

### 5.4 selection / transform edge cases

PR #30 の selection / transform は実装済みですが、実ブラウザ確認がありません。

特に確認対象:

- 選択範囲をcanvas端へ移動した時のclipping
- 非正方形selectionの90°回転
- paste時に画像外へはみ出す場合
- Undo / Redo後のselection state
- 透明pixelを含むmove / transform

### 5.5 `editor.html` の責務集中

HTML / CSS / state / renderer / layer / filter / affine / image editor / serialization が単一ファイルに集中しています。

ただし現時点で全面リファクタは行いません。serializationや統合に必要な範囲でのみ関数境界を整理します。

### 5.6 `index.html` / `editor.html` 未統合

- `index.html`: gameplay / logical map
- `editor.html`: visual / layer / asset

が別モデルです。

最終的な DQ1Editor には統合設計が必要です。

---

## 6. open PR

確認時点:

- #19 `Improve layer scope routing and serialization fidelity`
- #21 `Align tool layers with current cell and centralize layer selection`
- #22 同系統
- #24 同系統

#21/#22/#24 は後続PRで同趣旨の変更が `master` に入っており、旧ブランチとして整理対象です。

#19 は serialization の参考資料として確認後、必要コードを現行masterへportしてからcloseする方針が適切です。

---

## 7. 次の優先順位

### P0: serialization fidelity

`editor.html` の map/cell JSON を **非破壊layer stackとしてround-trip** できるようにする。

要件:

- 新しい version を導入
- raster / grid / text layerを保存
- image data保存
- affine保存
- filter stack保存
- opacity / blendMode / visible / name保存
- text metadata保存
- current layer情報保存
- backward compatibilityとして既存version 1 flattened JSONを読める
- import/export round-tripの静的またはNodeテスト追加

### P1: serialization回帰テスト

- map JSON round-trip
- cell JSON round-trip
- layer順序
- affine
- filters
- opacity
- blendMode
- text
- backward compatibility v1

### P2: image mode edge-case修正

ユーザー操作または再現可能なテストで見つかった問題だけを直す。

### P3: `index.html` + `editor.html` 統合設計

まず設計文書のみ。

- common map schema
- gameplay / visual の境界
- cell座標対応
- tile_id と visual layer の関係
- serialization versioning
- migration
- workspace state

### P4: 実装統合

P3の設計合意後に行う。

---

## 8. 進捗要約

画像編集側はかなり進みました。

現在は、

**画像を持ち込む → ドット化する → paletteを調整する → ドット編集する → selection/transformする → セルまたはツールレイヤーへ送る**

まで実装済みです。

したがって次に機能を増やすより、**非破壊編集データを正しく保存・復元できるようにすること**が重要です。

その後、`index.html` の gameplay model と `editor.html` の visual model を統一していく段階です。
