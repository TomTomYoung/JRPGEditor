# DQ1Editor 開発進捗

最終調査日: 2026-09-03 (JST)
対象ブランチ: `master`

## 1. 現在地

確認時点の `master` HEAD:

- `d6fd9256d1ceaeec3d70c176deff73d6cf219b0f`
- PR #31 merge
- `Add unified map v2 + image-mode features and minimal Node static tests`

現在のDQ1Editorは大きく3層に分かれています。

1. `index.html`
   - DQ1風マップの gameplay / logical data 編集
2. `editor.html`
   - map / cell visual layer 編集
   - image asset / pixel editing
3. `src/unified-map.mjs`
   - gameplay と visual を将来統合するための UI 非依存 v2 data model / migration / validation 基盤

画像編集機能はかなり揃いました。現在の主要課題は **live editor state の非破壊 serialization** と、その後の gameplay / visual 統合です。

---

## 2. 既存 visual editor の到達点

`editor.html` には以下が実装済みです。

### map / cell editing

- map mode / cell mode
- cell resolution / map size / zoom
- selecting cell / current cell 分離
- CELL layer stack
- TOOL layer stack
- raster / grid / text layer
- unified current layer routing
- opacity / blend mode / visibility
- affine transform / gizmo
- non-destructive filter stack
- bake workflow
- map / cell image import/export

### image mode

PR #29〜#31 で以下まで実装済みです。

- PNG / JPEG / WebP load
- single file / multi-file D&D
- `webkitdirectory` asset folder
- thumbnail asset browser
- nearest / bilinear resampling
- simple quantization
- median cut
- custom palette nearest mapping
- Floyd–Steinberg dithering
- alpha handling
- pen / eraser / picker / fill / line / rect
- rectangular selection
- selection move
- internal copy / paste
- flip horizontal / vertical
- rotate ±90°
- exact RGB replace
- matching color to transparent
- Undo / Redo
- PNG export
- image JSON round-trip
- image -> current CELL raster layer
- image -> TOOL raster layer

画像編集の基本機能追加は一旦完了扱いとします。

---

## 3. PR #31: unified map v2 foundation

PR #31 で `src/unified-map.mjs` と `doc/unified-editor-design.md` が追加されました。

### unified format

- `format: "dq1editor-map"`
- `version: 2`
- `metadata`
- `size`
- `gameplay`
- `cells[]` gameplay cells
- `visual`
- `visual.cells[]`

### 実装済み関数

- `validateUnifiedMap`
- `assertUnifiedMap`
- `serializeUnifiedMap`
- `parseUnifiedMap`
- `migrateGameplayMap`
- `migrateVisualMap`
- `mergeLegacyMaps`

### migration

- legacy gameplay JSON -> unified v2
- legacy `editor.html` visual map JSON v1 -> unified v2
- gameplay / visual legacy JSON の size 一致時 merge

### tests

`test/unified-map.test.mjs` に Node built-in test runner を使ったテストを追加。

- validation
- gameplay migration
- visual migration
- legacy merge
- JSON round-trip

`test/p0-static-check.mjs` では引き続き以下を確認します。

- inline JavaScript syntax
- duplicate HTML id
- required controls

PR #31 ではこれらが成功しています。

---

## 4. 重要: unified v2 と editor serialization はまだ接続されていない

PR #31 により unified format の**純粋データ層**はできましたが、`editor.html` の既存 map / cell JSON I/O はまだ旧方式です。

### 現行 map JSON export

現行コードは概ね次です。

```js
{
  version: 1,
  n,
  cols,
  rows,
  backgroundColor,
  showGrid,
  showCellGrid,
  cells: mapCells.map(cell => cell.canvas.toDataURL("image/png"))
}
```

各 cell の composite canvas を PNG 化して保存するため、保存時に layer stack は flatten されます。

### 現行 cell JSON export

同様に cell 単体も:

```js
{
  version: 1,
  n,
  cx,
  cy,
  data: mapCells[index].canvas.toDataURL("image/png")
}
```

であり、editable layer structure は保存されません。

### 現時点で失われる情報

- layer id
- type
- order
- name
- visible
- opacity
- blendMode
- affine
- filter stack
- text metadata
- `cellCurrentId`
- raster/grid layer の個別内容

したがって、**`src/unified-map.mjs` の存在だけでは editor の非破壊保存問題は解決していません。**

---

## 5. unified v2 の現在の限界

`src/unified-map.mjs` は統合形式の骨格として有効ですが、まだ runtime editor adapter ではありません。

現在未実装:

- `editor.html` live state -> serializable visual layer model
- serializable visual layer model -> `editor.html` live state
- raster/grid/text 各 layer の完全 round-trip
- affine/filter/opacity/blend/text の round-trip
- cell current layer の復元
- imported layer id の collision handling
- `index.html` live state adapter
- unified v2 をUIから import/exportする導線
- read-only unified preview

また validator は format / coordinates / raster content 等の基礎検証が中心で、layer の全編集属性を厳密に検証する段階にはまだ到達していません。

---

## 6. テスト状況

### 自動で確認済み

- Node static check
- duplicate ID check
- unified v2 migration unit tests
- unified v2 JSON semantic round-trip

### 未確認 / 弱い

ブラウザ自動化環境がないため、実UI E2Eは依然弱いです。

- image D&D
- folder chooser
- pixel tools の長い操作列
- image -> CELL / TOOL transfer
- affine / filter / bake UI 回帰
- map / cell JSON live round-trip
- unified format UI integration

Playwright導入が環境要因で失敗する場合、同じ導入試行を繰り返すより純粋関数のNode testsを増やす方を優先します。

---

## 7. open PR

旧PRとして以下が残っています。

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

#21/#22/#24 は既に master に取り込まれた機能と重複する旧ブランチの可能性が高いです。

#19 は serialization 関連のアイデアを含むため参照価値はありますが、現在の master から大きく乖離しています。**そのまま merge せず、必要な考え方だけを現行コードへ移植する対象**とします。

---

## 8. 現在の優先順位

1. **editor live visual state の非破壊 serialization / deserialization**
2. raster / grid / text + affine / filter / opacity / blend / text の round-trip tests
3. legacy visual JSON v1 backward compatibility
4. visual serializer と `src/unified-map.mjs` の adapter 接続
5. `index.html` gameplay state adapter
6. read-only unified preview
7. unified import/export UI
8. 最後に入口 / UI 統合

`index.html` と `editor.html` の全面マージはまだ行いません。

---

## 9. 現在の評価

画像素材制作機能は実用域に近づいています。またPR #31で gameplay / visual 統合のデータ設計も始まりました。

1. open PR #19/#21/#22/#24 の整理・close
2. 実ブラウザ環境で画像編集および map / cell 操作の P0 回帰確認
3. `editor.html` の JSON round-trip を実データで確認
4. filter / affine / opacity / blend mode / bake の保存復元テスト
5. `index.html` と `editor.html` の統合方針決定
6. 最低限のブラウザ自動テスト導入
7. `editor.html` のモジュール分割

```text
editor runtime layer state
        ↓  未接続
non-destructive visual serialization
        ↓
unified map v2
```

の中央部分が欠けています。

次の実装では新しい画像機能を増やすより、この保存・復元経路を完成させることが最優先です。
