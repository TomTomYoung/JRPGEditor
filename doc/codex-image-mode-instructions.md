# Codex向け作業指示書: DQ1Editor 次期作業

最終更新: 2026-09-03
対象: 現行 `master`

## 0. 最初に読むこと

作業開始前に必ず次を読む。

1. `doc/progress.md`
2. `doc/current-spec.md`
3. この文書
4. `editor.html`
5. 必要に応じて `index.html`
6. serialization作業時のみ open PR #19 の差分

**過去のP1〜P4画像機能はPR #30でほぼ実装済みである。同じ機能を作り直してはならない。**

---

# 1. 現在の基準リビジョン

確認時点の `master` HEAD:

- `96a7c2ad1fd9c68f0e3f69b169cef1316cf42134`
- PR #30 merge

PR #30:

`Image editor: asset browser, quantization/palette, selection/transform, layer transfer, and add static checks`

---

# 2. 実装済み: 再実装禁止

## 2.1 基本 image mode

以下は実装済み。

- map / cell / image mode
- PNG / JPEG / WebP 読込
- D&D
- preview
- width / height
- aspect ratio lock
- nearest / bilinear
- alpha保持
- Floyd–Steinberg dithering
- pixel grid
- zoom
- pen
- eraser
- picker
- fill
- line
- rect
- Undo / Redo
- PNG export
- image JSON export/import

## 2.2 PR #29後の修正

以下も修正済み。

- fill後 palette更新
- line / rect の mouseup終点
- 左クリック限定
- 同一file再読込
- aspect ratio双方向同期
- 大画像のzoom上限
- image JSON入力検証
- sampling / colors / dithering / alpha復元

## 2.3 PR #30

以下も実装済み。

### asset browser

- `webkitdirectory`
- folder input
- thumbnail list
- PNG / JPEG / WebP filtering
- multi-file D&D
- 最大500素材
- asset object URL管理

### quantization / palette

- simple quantization
- median cut
- custom palette
- nearest palette mapping
- palette add
- palette edit
- palette remove
- imageからpalette抽出
- image JSONへquantization/customPalette保存復元

### selection / transform

- rectangular selection
- selection move
- internal copy / paste
- selection cancel
- horizontal flip
- vertical flip
- 90° clockwise
- 90° counter-clockwise

### layer transfer

- image → current cell raster layer
- image → raster tool layer
- nearest neighbor `n×n` conversion
- transferred layerをcurrentに設定

### static test

- `test/p0-static-check.mjs`
- inline JS syntax check
- duplicate id check
- required image control existence check

---

# 3. 現在の最重要問題

## map/cell JSONが非破壊編集を保存していない

現行 `editor.html` の map JSON export は各cellについて、概ね次の形で保存している。

```js
cell.canvas.toDataURL("image/png")
```

cell JSONも同様に、合成済みcell canvasをPNG data URLとして保存する。

つまりJSON export/importを行うと、見た目はある程度戻っても、**レイヤー編集可能な状態は失われる**。

失われる主な情報:

- `layers[]`
- layer type
- layer order
- layer id
- name
- visible
- opacity
- blendMode
- affine matrix
- filter stack
- text metadata
- cell current layer
- tool layer workspace state

現在の `editor.html` が非破壊レイヤー編集を主機能にしている以上、これは最優先で修正する。

---

# 4. NEXT TASK — serialization fidelity

**次のCodex作業はこれだけを行う。画像編集の新機能追加や index/editor 統合には着手しない。**

## 4.1 目的

`editor.html` の map JSON / cell JSON を、レイヤー構造を保ったまま export → import できるようにする。

## 4.2 versioning

既存の flattened JSON を壊さないこと。

推奨:

- legacy flattened format: version 1
- layer-aware format: version 2

version 2 exporterをデフォルトにしてよい。

importは最低限:

- version 1 を読める
- version 2 を読める

こと。

## 4.3 cell serialization

cellごとに最低限以下を保存する。

```text
cellCurrentId
layers[]
```

各layer:

```text
id
type
name
visible
opacity
blendMode
affine
filters
text
image data
```

### raster / grid

layer canvasのRGBAまたはPNG data URLを保存する。

### text

少なくとも:

- str
- font
- color

を保存する。

text layer canvasを再生成できる場合でも、互換性確保のためmetadataを正として扱う。

### affine

`a,b,c,d,e,f` をそのまま保存する。

### filters

filter stackの順序と各parameterを保存する。

### composite

- visible
- opacity
- blendMode

を保存する。

## 4.4 map serialization

最低限:

```text
version
n
cols
rows
backgroundColor
showGrid
showCellGrid
cells[]
```

を保存する。

各 `cells[]` は前項のlayer-aware cell recordとする。

## 4.5 tool layers

tool layerは「マップ本体データ」ではなく editor workspace state とみなす。

ただし現状の用途を考え、map JSON version 2 に optional workspace として保存してよい。

例:

```text
workspace
 ├─ toolLayers[]
 ├─ toolCurrentId
 └─ globalCurrent
```

重要:

- gameplay/save data と editor temporary state を概念上区別する
- field名で区別する
- import時にworkspaceが無くても正常動作する

## 4.6 ID restoration

import後にlayer ID collisionが起きないこと。

現行 `idgen()` が単純連番であるため、importした既存IDと新規作成layerのIDが衝突する可能性を考慮する。

対策例:

- import時にIDを再採番しcurrent referenceをmapping
- またはid generatorを既存最大IDより先へ進める

どちらでもよいが、current referenceが壊れないこと。

## 4.7 backward compatibility

version 1 import時は現行のflattened画像読込を維持する。

version 1をversion 2相当に読み込む場合:

- 1 cell = 1 raster layer

として復元してよい。

## 4.8 import validation

壊れたJSONで既存map stateを途中まで破壊しないこと。

可能なら:

1. parse
2. validate / normalize
3. temporary model構築
4. 成功後にcurrent state置換

の順にする。

全面的なstate architecture変更は不要。

---

# 5. テスト要件

## 5.1 static testは必須

毎回:

```bash
node test/p0-static-check.mjs
```

を実行する。

加えて:

- `git diff --check`

を実行する。

## 5.2 serialization testを追加

今回のPRでは、serializationのround-tripを自動検証できるテストを追加する。

ブラウザ依存を最小化するため、可能ならserialization / normalizationのpure functionをテスト可能な境界へ寄せる。

ただしテストのためだけの大規模リファクタは禁止。

最低限テストするケース:

1. raster layer 2枚の順序
2. visible false
3. opacity
4. blendMode
5. affine
6. filter stack順序
7. filter parameter
8. text metadata
9. cellCurrentId
10. map size / background / grid
11. version 1 import
12. version 2 round-trip

## 5.3 browser automation

PR #30作業時、Codex環境では Playwright導入が npm registry 403 で失敗した。

**同じ導入失敗を理由なく繰り返さないこと。**

既にbrowser runtimeが利用可能なら使ってよい。
利用できない場合は、静的／Nodeテストを実行し、browser未確認項目をPR本文に明記する。

---

# 6. open PR #19 の扱い

PR #19:

`Improve layer scope routing and serialization fidelity`

には serialization改善案が含まれる。

ただしbaseが古く、現行masterとは大きく乖離している。

## 禁止

- PR #19 をそのままmerge
- PR #19 をrebaseして無理に取り込む
- 現行のPR #29/#30機能を巻き戻す

## やること

- diffを参考資料として読む
- serialization関連の有効な考え方だけ抽出
- 現行masterへ新規実装としてport

実装完了後、#19が不要になったことを報告する。

---

# 7. image modeで追加確認するedge case

serialization作業のついでに大改造してはならないが、明確なバグを発見した場合は同PRで小修正してよい。

確認対象:

- non-square selectionの90° rotation
- selectionをcanvas端へmove
- pasteのclipping
- transparent selection move
- Undo / Redo後のselection state
- image → cell transfer後のcurrent layer
- image → tool transfer後のbake / affine / filter

ただし、serializationと無関係な新UIは追加しない。

---

# 8. serialization完了後の次段階

## P1: `index.html` + `editor.html` 統合設計

serializationが安定してから進める。

**最初は設計文書だけ。巨大統合実装は禁止。**

設計項目:

1. unified map schema
2. gameplay / visual separation
3. cell coordinate mapping
4. tile_id と visual cell の関係
5. assetsの扱い
6. serialization version
7. migration
8. editor workspace state
9. schema validation
10. UI統合方法

推奨概念:

```text
Map
 ├─ metadata
 ├─ gameplay
 │   ├─ tile_id
 │   ├─ terrain
 │   ├─ passable
 │   ├─ encounter
 │   └─ events
 ├─ visual
 │   ├─ settings
 │   └─ cells[]
 │       └─ layers[]
 └─ editorWorkspace (optional)
     ├─ toolLayers
     └─ current state
```

## P2: 統合実装

設計合意後のみ着手する。

---

# 9. 今はやらないこと

明示指示があるまで実装しない。

- 外部AI API直接接続
- 自動AI画像生成
- サーバ常駐folder watcher
- cloud storage sync
- Photoshop級機能追加
- React/Vue等への全面移行
- `editor.html` 全面書き直し
- `index.html` / `editor.html` 一括巨大merge
- unrelated refactor

---

# 10. 実装ルール

## 10.1 現行機能を壊さない

必ず維持する。

- map mode
- cell mode
- image mode
- cell layers
- tool layers
- current layer routing
- bake
- affine
- filters
- image editor
- asset browser
- image → cell/tool transfer

## 10.2 最小変更

必要なhelper関数追加は可。

「コードをきれいにするため」だけの大規模変更は禁止。

## 10.3 PR単位

**次のPRは serialization fidelity だけで1本にまとめる。**

細かいcommitは複数でもよいが、PRは機能単位でまとめる。

別PRに分けるもの:

- index/editor統合設計
- 統合実装
- unrelated image UI enhancements

## 10.4 docs

実装完了時:

- `doc/current-spec.md`
- `doc/progress.md`
- この指示書

を現状に合わせて更新する。

---

# 11. NEXT TASK 完了条件

serialization PRは次を満たしたら完了。

1. map JSON version 2 export
2. map JSON version 2 import
3. cell JSON version 2 export
4. cell JSON version 2 import
5. layer order保持
6. raster/grid/text保持
7. affine保持
8. filters保持
9. opacity保持
10. blendMode保持
11. visibility保持
12. text metadata保持
13. current layer reference保持
14. version 1 backward compatibility
15. ID collision対策
16. `node test/p0-static-check.mjs`成功
17. serialization round-trip test成功
18. `git diff --check`成功
19. 既存image mode機能を削除していない
20. docs更新

---

# 12. 完了報告形式

CodexはPR作成時に必ず報告する。

1. 実装内容
2. serialization schema
3. version 1との互換方式
4. 変更ファイル
5. 実行したテスト
6. browser確認済み項目
7. browser未確認項目
8. 既知の制限
9. open PR #19から参考にした内容の有無
10. 次の推奨作業
