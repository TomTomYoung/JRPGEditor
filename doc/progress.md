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

現在のリポジトリにはブラウザテストスイート、CI設定、package 構成はなく、単一HTMLをブラウザで動かす開発形態です。
P0確認で、Node.js 標準機能だけを使う最小限の静的回帰チェックを追加しました。

これは現在の最重要実装課題です。

### 4.1 2026-09-03 P0 回帰確認

依存パッケージを追加しない静的回帰チェック `test/p0-static-check.mjs` を追加し、
`index.html` と `editor.html` の全インライン JavaScript の構文、および HTML の重複 ID がないことを確認しました。

Chromium / Chrome / Firefox および Playwright が環境に存在せず、Playwright の一時導入も npm registry の
403 応答により失敗したため、実ブラウザでの P0 操作確認は実施できていません。したがって、画像形式別読込、
D&D、各量子化設定、描画ツール、Undo / Redo、PNG / JSON I/O、モード往復、および map / cell の操作回帰は未確認です。
コードの静的確認では、今回修正を必要とする明確な実装不具合は見つかりませんでした。

### 4.2 画像編集結果のレイヤー連携

画像編集モードに「現在セルへ送る」と「ツールレイヤーへ送る」を追加しました。どちらも元の画像編集データを
変更せず、現在のドット編集結果をセル解像度へ nearest neighbor で変換した新規ラスタレイヤーを作成します。
セル転送では current cell のレイヤースタックへ追加し、ツール転送では current cell の位置に raster tool layer を
追加します。作成されたレイヤーはそれぞれ current layer になります。

### 4.3 ドット編集の選択／コピー／変形

矩形選択、選択範囲のドラッグ移動、選択解除、および内部クリップボードへのコピー／貼り付けを追加しました。
さらに、選択範囲または画像全体へ左右反転、上下反転、時計回り／反時計回り90度回転を適用できます。
画像全体の90度回転時は出力キャンバスの幅と高さを入れ替えます。画像を変更する貼り付け、移動、変形は
既存の Undo / Redo 履歴へ記録されます。

完全一致するRGBを対象にした色置換と透過色指定も追加しました。選択範囲がある場合はその範囲内だけに適用し、
未選択時は画像全体へ適用します。通常の色置換では既存alphaを維持し、透過色指定では一致ピクセルを透明化します。
変更があった操作だけを Undo / Redo 履歴へ記録します。

### 4.4 量子化とカスタムパレット

従来の単純量子化を残したまま、色頻度を考慮して分割する median cut と、指定パレットへの nearest color mapping を
選択できるようにしました。カスタムパレットは現在画像から最大256色を抽出でき、色の追加、選択、編集、削除に
対応します。alpha保持とFloyd–Steinberg ditheringは各量子化方式で利用でき、選択方式とカスタムパレットは画像JSONで
round-tripします。

### 4.5 素材ブラウザ／フォルダ入力

`webkitdirectory` を利用した素材フォルダ選択と、PNG / JPEG / WebPだけを抽出するサムネイル一覧を追加しました。
サムネイルのクリックで画像編集元へ読み込めます。複数画像のD&Dでも一覧へまとめて追加し、先頭画像を編集元として
読み込みます。素材一覧は単一画像の編集stateから分離し、明示的に一覧をクリアした際は生成したobject URLも解放します。
ブラウザ内の一時一覧のみで、サーバ側フォルダ監視やAI API呼び出しは行いません。

### 4.6 gameplay / visual 統合設計

`doc/unified-editor-design.md` に、共通データモデル、map/cell座標対応、`tile_id`とvisual cellの分離、
serialization versioning、旧形式のmigration、段階的なUI統合方針を定義しました。現段階では設計だけを追加し、
`index.html`と`editor.html`の実装は統合していません。最初の実装単位をUI変更ではなく、version 2 serializer / validator、
migration関数、fixture testとして切り出しました。

### 4.7 version 2 serializer / migration基盤

`src/unified-map.mjs`に、統合形式のvalidator、assertion、JSON serializer / parserを追加しました。座標の欠落・重複・
範囲外、size、version、画像encoding、layer typeを検証します。また、旧gameplay mapと旧visual mapを入力objectを
変更せずにversion 2へ移行し、sizeが一致する2形式を結合できます。旧visual mapは保存済みのbaked PNGだけを移行し、
存在しないlayer情報は生成しません。

小さな旧形式fixtureとNode.js標準test runnerによるテストを追加し、migration、結合、JSON round-trip、size不一致、
重複座標、未知versionの拒否を確認しました。このmoduleはまだ`index.html` / `editor.html`のUIへ接続していません。

## 5. 現在確認できる技術的な注意点

### 5.1 `toolLayerEditButton` の重複 ID（解消済み）

現行実装では `id="toolLayerEditButton"` は1箇所だけであり、重複は解消済みです。
静的回帰チェックでも、`editor.html` と `index.html` の全 ID が一意であることを検証します。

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

1. open PR #19/#21/#22/#24 の整理・close
2. 実ブラウザ環境で画像編集および map / cell 操作の P0 回帰確認
3. `editor.html` の JSON round-trip を実データで確認
4. filter / affine / opacity / blend mode / bake の保存復元テスト
5. `index.html` と `editor.html` の統合方針決定
6. 最低限のブラウザ自動テスト導入
7. `editor.html` のモジュール分割

まで実装済みです。

したがって次に機能を増やすより、**非破壊編集データを正しく保存・復元できるようにすること**が重要です。

その後、`index.html` の gameplay model と `editor.html` の visual model を統一していく段階です。
