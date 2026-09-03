# DQ1Editor 開発進捗

最終更新: 2026-09-03 (JST)
対象ブランチ: `master`

## 1. 現在地

確認済みの最新主要実装は PR #33 です。

- PR #33 merge: `d01dd975e8e8f113a619d6d3d95d42282859ff1a`
- title: `Add unified v2 map format, adapters, read-only preview, image-editor enhancements, and Node.js tests`

その後、Codex向け作業指示書と本ドキュメント群を更新しているため、現在の `master` HEAD はこのSHAより先に進みます。

現在のDQ1Editorは次の4層に整理できます。

1. `index.html`
   - gameplay / logical map editor
2. `editor.html`
   - visual / layer / pixel editor
3. `unified-preview.html`
   - read-only unified preview / import inspection UI
4. `src/*.mjs`
   - unified data model、adapter、migration preview、application plan、browser境界

現在の主課題は、**統合JSONを実際のeditor stateへ安全に適用すること**です。

---

## 2. 画像編集モード

PR #29〜#30を中心に実装済みです。

### 入力

- PNG / JPEG / WebP
- drag & drop
- `webkitdirectory` asset folder
- thumbnail asset browser
- 最大500素材

### ドット化

- arbitrary output size
- nearest neighbor
- bilinear
- simple quantization
- median cut
- custom palette nearest mapping
- Floyd–Steinberg dithering
- alpha handling

### 編集

- pen
- eraser
- picker
- fill
- line
- rectangle
- rectangular selection
- selection move
- copy / paste
- flip H / V
- rotate ±90°
- exact RGB replace
- matching color → transparent
- Undo / Redo

### 出力・連携

- PNG export
- image JSON import/export
- image → current CELL raster layer
- image → TOOL raster layer

画像機能の追加自体は一旦完了扱いです。明示指示がない限り、次作業では新しい画像ツールを増やしません。

---

## 3. visual editor基盤

`editor.html` には次が実装済みです。

- map / cell / image mode
- CELL layer stack
- TOOL layer stack
- raster / grid / text
- current layer routing
- visibility
- opacity
- blend mode
- affine transform
- affine gizmo
- non-destructive filter stack
- bake workflow
- map / cell image I/O
- legacy map / cell JSON I/O

現行legacy map/cell JSONは依然としてversion 1のflattened PNG形式です。このため既存のmap/cell JSON UIだけではCELL layer stackを非破壊保存できません。

---

## 4. unified map v2

PR #31以降で統合基盤が追加されました。

### format

```text
format: dq1editor-map
version: 2
metadata
gameplay
size
cells[]
visual
visual.cells[]
```

### `src/unified-map.mjs`

実装済み:

- `validateUnifiedMap`
- `assertUnifiedMap`
- `serializeUnifiedMap`
- `parseUnifiedMap`
- `migrateGameplayMap`
- `migrateVisualMap`
- `mergeLegacyMaps`

対応:

- legacy gameplay → unified v2
- legacy visual map v1 → unified v2
- gameplay / visual legacy merge
- version / size / coordinate / image encoding等のvalidation

---

## 5. editor-state adapter

PR #32で `src/unified-map-adapters.mjs` が追加されました。

### forward adapter

- `adaptGameplayEditorState`
- `adaptVisualEditorState`
- `combineEditorStates`

visual側では少なくとも次をunified v2へ変換します。

- baked cell PNG
- raster layer
- grid layer
- text layer
- layer id
- visibility
- opacity
- blend mode
- affine
- filter stack
- raster/grid canvas content
- text string / font / color

Canvas serializationはcallback注入でDOM依存を避けています。

### 現在の限界

forward方向はありますが、unified v2 visual dataから `editor.html` runtime layer stateへ戻す完全なinverse適用はまだ未実装です。

---

## 6. read-only unified preview

PR #32で以下が追加されました。

- `unified-preview.html`
- `src/unified-preview.mjs`
- `src/unified-preview-model.mjs`

表示できるもの:

- gameplay attributes
- baked visual
- tile ID
- terrain
- passable
- event
- encounter zone
- layer count

legacy gameplay / visual JSONもmigration経由で確認できます。

プレビューはread-onlyです。editor stateへ直接書き戻しません。

---

## 7. current-cell同期

`src/cell-selection-channel.mjs` に `BroadcastChannel` ベースの座標同期があります。

対象:

- `index.html`
- `editor.html`
- `unified-preview.html`

共有するもの:

- current cellの `x / y`

共有しないもの:

- map data
- layers
- current layer
- tool
- Undo history

API非対応時はno-op fallbackです。

---

## 8. PR #33: unified export / import inspection

PR #33で統合導線がさらに進みました。

### 8.1 unified JSON export

`index.html` と `editor.html` に以下を追加済みです。

- 統合JSON書き出し
- 統合プレビューへ送る

Gameplay editorは現在stateをgameplay側snapshotへ、visual editorは現在のbaked cell / CELL layersをvisual側snapshotへ変換します。

### 8.2 one-shot preview handoff

`src/unified-export-browser.mjs` にbrowser境界を分離しています。

- Blob URL download
- `localStorage` one-shot handoff
- preview open
- handoff consume後に削除

popup block / storage error等は既存editor stateを変更せずエラー扱いにします。

### 8.3 migration preview

`src/unified-import-preview.mjs` を追加済みです。

入力をstateへ適用せず、次を判定・表示します。

- unified v2
- legacy gameplay
- legacy visual
- unknown format
- version
- size
- migrationで追加されるdefault
- 欠落情報
- validation errors

### 8.4 import application plan

`src/unified-import-plan.mjs` を追加済みです。

対象を明示的に分けます。

- gameplay apply plan
- visual apply plan

planには概ね以下を含みます。

- replace対象
- preserve対象
- decode処理
- warnings
- rejection reasons
- validated map

拒否対象:

- size mismatch
- legacy gameplay → visualへの誤適用
- legacy visual → gameplayへの誤適用
- invalid target / invalid JSON

**重要:** 現時点ではplan生成までで、editor stateへの本適用はまだ未完成です。

---

## 9. テスト状況

Node.js標準機能中心でテストがあります。

主要ファイル:

- `test/p0-static-check.mjs`
- `test/unified-map.test.mjs`
- `test/unified-map-adapters.test.mjs`
- `test/unified-preview-model.test.mjs`
- `test/cell-selection-channel.test.mjs`
- `test/unified-export-browser.test.mjs`
- `test/unified-import-preview.test.mjs`
- `test/unified-import-plan.test.mjs`

PR #33ではNode test群とstatic checkが成功しています。

### 実ブラウザE2E

依然として弱いです。

自動保証されていない主な領域:

- image D&D / folder chooser
- 長いpixel edit操作列
- affine / filter / bake UI
- map / cell / image mode往復
- popup / storageを含む実ブラウザ統合導線
- 将来のunified import apply

Playwright / Chromiumが利用できない環境では、同じ導入失敗を繰り返すよりpure moduleのNode testsを優先します。

---

## 10. 既知の注意点

### legacy visual JSON

`editor.html` の既存map/cell JSONはflatten済みPNGを保存します。

したがってlegacy JSONからは、元のCELL layer stack、affine、filter、text metadata等を復元できません。

### visual unified export

forward adapterによりlayer情報をunified v2へ出せますが、既存のlegacy map/cell JSON UIとは別経路です。

### fake gameplay

visual editor単独snapshotでは安全な既定gameplayを補完する経路がありますが、これはvisualからgameplayを推測したものではありません。正式なgameplay編集データと混同しないことが必要です。

### open PR

旧PR #19 / #21 / #22 / #24 は現行masterと乖離・重複している可能性が高いです。

特に #19 はserializationの考え方を参照する価値はありますが、そのままmergeする対象ではありません。

---

## 11. 現在の優先順位

### P0: gameplay unified import apply

次のPRではまずgameplay側に限定します。

```text
input JSON
  ↓
migration / validation
  ↓
application plan
  ↓
explicit user apply
  ↓
index.html gameplay state
```

要求:

- plan確認後の明示操作
- visual stateを変更しない
- size mismatch拒否
- legacy / unified sourceの境界維持
- schema / UI再同期
- Node tests

### P1: visual unified import apply

P0とは別PR。

必要:

- PNG decode
- baked cell復元
- raster / grid / text復元
- opacity / blend / affine / filters復元
- layer ID collision/remap
- current layer fallback
- asynchronous failure時に既存stateを壊さない

### P2: visual map/cell JSON v2

- editor専用visual DTO
- non-destructive map JSON round-trip
- non-destructive cell JSON round-trip
- legacy v1 compatibility

### P3: UI統合

上記が安定した後に、入口・導線をまとめます。

全面的なHTML統合や大規模リファクタはまだ優先しません。

---

## 12. 現在の評価

画像編集、unified v2 data model、forward adapters、preview、export、migration preview、application planまで揃い、統合は設計段階から**実適用直前の段階**へ進みました。

現在欠けている中心部分は次です。

```text
unified JSON
    ↓
validated application plan
    ↓
actual editor state apply   ← 次の実装
```

まずgameplay、次にvisualの順で書戻しを完成させるのが現在の方針です。
