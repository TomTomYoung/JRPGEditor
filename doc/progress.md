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

現在のリポジトリにはブラウザテストスイート、CI設定、package 構成はなく、単一HTMLをブラウザで動かす開発形態です。
P0確認で、Node.js 標準機能だけを使う最小限の静的回帰チェックを追加しました。

そのため、機能量に対して回帰テストの保証は弱い状態です。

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

### 4.8 editor state adapter

`src/unified-map-adapters.mjs`に、`index.html`の`state.map`またはそのwrapperと、`editor.html`相当のvisual state snapshotを
version 2へ変換するadapterを追加しました。visual adapterはbaked cellに加え、raster / gridのPNG、text属性、opacity、
blend mode、affine、filter stackを保持します。Canvas serializerはcallback注入とし、共通moduleをDOMから分離しています。

adapter testでは入力stateを変更しないこと、layer属性の保持、gameplay / visual結合、size不一致、未対応layer type、
PNG以外のserializer出力の拒否を確認しました。次はadapter出力を利用する読取専用統合プレビューです。

### 4.9 読取専用統合プレビュー

`unified-preview.html`を追加し、version 2統合JSON、または旧gameplay / visual JSONの組合せを読み込んで、
gameplay属性とbaked visualを座標ごとに表示できるようにしました。統合形式のvalidator / migrationを通過したデータだけを
表示し、通行可否、tile ID、terrain、event、encounter zone、layer数を確認できます。既存editor stateへの書戻しは行いません。

DOM非依存の`createUnifiedPreviewModel`とunit testも追加し、座標順、gameplay / visual対応、baked画像、layer数、
不正な統合データの拒否を確認しました。

### 4.10 current cell座標同期

`src/cell-selection-channel.mjs`に、`BroadcastChannel`を使うversion付きの座標message境界を追加しました。
`index.html`、`editor.html`、`unified-preview.html`の間で、ユーザーが選択したcurrent cellの非負整数`x` / `y`だけを
送受信します。送信元messageの無視、範囲外座標のeditor側拒否、API非対応時のno-op fallbackを備えています。

Map data、layer、tool、Undo履歴は送信しません。protocol validation、peer間送信、自己message除外、close、fallbackは
fake channelを用いたunit testで確認しました。

### 4.11 version 2 export / preview受渡し

`index.html`と`editor.html`へversion 2統合JSONの書出しボタンと「統合プレビューへ送る」ボタンを追加しました。
Gameplay editorは`state.map`を、visual editorは現在のbaked cellとcell layerを既存adapterで変換します。

DownloadはBlob URLを使用します。プレビュー受渡しはユーザーの明示操作時だけ同一originの`localStorage`へJSONを保存し、
新しく開いた`unified-preview.html`が一度だけ取得して削除します。Popup block、storage quota、非PNG Canvas等のエラーは
既存editor stateを変更せず表示します。Browser境界は依存注入可能なmoduleとして分離し、download、one-shot handoff、
popup blockをunit testで確認しました。Importによるstate書戻しは未実装です。

### 4.12 migration preview

`src/unified-import-preview.mjs`と統合プレビューの「取込前チェック」を追加しました。入力を変更・適用せず、統合v2、
旧gameplay、旧visual、未知形式を判定し、format、version、size、取込可否、migrationによる変更、欠落情報、validation
errorを表示します。旧gameplayでは空visual cell、旧visualでは既定gameplay cellと復元不能なlayer stackを明示します。

Unit testでは有効なv2、両旧形式の変更／情報損失、壊れたJSON、未知形式、未対応versionを確認しました。
Editor stateへのimport書戻しや自動migration適用はまだ行いません。

### 4.13 取込先別の適用計画

`src/unified-import-plan.mjs`を追加し、gameplayまたはvisualの片側だけを対象とする機械可読な適用計画を生成します。
Planには置換／decode操作、保持する反対側のデータとworkspace state、警告、拒否理由、検証済みmapを含めます。
現在sizeとの不一致、旧gameplayからvisualへの適用、旧visualからgameplayへの適用、不正target / size / JSONを拒否します。

`unified-preview.html`にも取込先と現在sizeを指定する読取専用plan表示を追加しました。Unit testでgameplay / visualの
分離、保持field、PNG decode指定、cross-domain拒否、automatic resize拒否を確認しています。Stateへの適用は未実装です。

## 5. 現在確認できる技術的な注意点

### 5.1 `toolLayerEditButton` の重複 ID（解消済み）

現行実装では `id="toolLayerEditButton"` は1箇所だけであり、重複は解消済みです。
静的回帰チェックでも、`editor.html` と `index.html` の全 ID が一意であることを検証します。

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
2. 実ブラウザ環境で画像編集および map / cell 操作の P0 回帰確認
3. `editor.html` の JSON round-trip を実データで確認
4. filter / affine / opacity / blend mode / bake の保存復元テスト
5. `index.html` と `editor.html` の統合方針決定
6. 最低限のブラウザ自動テスト導入
7. `editor.html` のモジュール分割

## 7. 進捗の要約

現状は「単純なマップペイント試作」段階を越えており、`editor.html` には画像編集ソフトに近いレイヤー操作基盤がかなり実装されています。

一方で、DQ1ゲームデータ編集機能を持つ `index.html` と画像レイヤー編集機能を持つ `editor.html` がまだ別系統なので、プロジェクト全体としては「編集機能の部品は揃ってきたが、最終的な統一 DQ1Editor には未統合」という段階です。
