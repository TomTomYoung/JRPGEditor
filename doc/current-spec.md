# DQ1Editor 現状仕様

最終調査日: 2026-09-03 (JST)
対象: `master`

## 1. 全体構成

DQ1Editor は現在、用途の異なる2つの単一HTMLアプリで構成されています。

| ファイル | 主目的 |
|---|---|
| `index.html` | DQ1風マップの論理データ編集 |
| `editor.html` | セル／マップ画像のレイヤー編集 |
| `unified-preview.html` | gameplay / visual統合データの読取専用表示 |

両者は現時点では直接統合されていません。

統合準備として、`src/unified-map.mjs`にversion 2共通形式のvalidator / serializerと、既存gameplay / visual
map JSONからのmigration関数があります。`src/unified-map-adapters.mjs`は両エディタのstate snapshotを共通形式へ
変換し、visual layerのCanvasは注入されたcallbackでPNG化します。現時点では両HTMLのUIからは呼び出していません。

`unified-preview.html`ではversion 2統合JSONを検証して表示できるほか、旧gameplay JSONと旧visual map JSONを
size検証付きで結合できます。各座標についてbaked画像、tile ID、terrain、通行可否、event、encounter zone、
layer数を表示します。

3画面は`BroadcastChannel`上のversion付き座標messageにより、current cellの`x` / `y`だけを同期します。
プレビューのセル選択は各editorの該当セルを選択しますが、map内容、current layer、tool、Undo履歴は共有しません。
`BroadcastChannel`非対応環境では同期だけを無効化し、各画面の単独機能は維持します。

`index.html`と`editor.html`はそれぞれ現在stateをversion 2統合JSONとして書き出せます。Gameplay側は空のvisual、
visual側は安全な既定gameplayを補完する単独snapshotです。「統合プレビューへ送る」は明示操作時だけJSONを
同一originの一時storageへ置き、プレビューが一度読み取った後に削除します。統合JSONのimportやeditor stateへの
書戻しはまだ行いません。

プレビューの「取込前チェック」は入力をstateへ適用せず、統合v2、旧gameplay、旧visual、未知形式を判定します。
Format、version、size、取込可否に加え、migrationで追加される既定データと、旧形式に存在しないため保持できない
visual / gameplay / layer情報を変更・警告・エラーとして表示します。

「適用計画を作成」は取込先をgameplayまたはvisualへ限定し、置換対象、保持対象、decode操作、拒否理由を
機械可読なplanとして生成して表示します。現在mapと入力mapのsize不一致、旧形式を情報のない側へ適用する操作、
不正な取込先は拒否します。この段階でもplanを表示するだけでstateは変更しません。

---

# 2. `index.html` 仕様

## 2.1 目的

タイルベースの DQ1風マップを編集し、ゲームロジックに必要なセル属性・イベント・エンカウント情報を YAML / JSON として扱うエディタです。

## 2.2 UI 構成

### タイル／ツール

- タイルセット画像読込
- タイルサイズ指定
- タイル列数自動計算
- タイルセットプレビュー
- タイル選択
- ペイント
- 矩形塗り
- 開始位置設定
- スポイト

ショートカット:

- `1`: ペイント
- `2`: 矩形塗り
- `3`: 開始位置
- `4`: スポイト

### マップ表示

- width / height
- zoom
- grid 表示切替
- Canvas 上でクリック／ドラッグ編集

### マップ情報

- `map_id`
- `name`
- `type`
- `tileset`
- `bgm_id`
- `encounter_enabled`
- `default_encounter_rate`
- `encounter_tables`
- `start_position`

`type`:

- overworld
- town
- castle
- dungeon
- interior

## 2.3 セルデータ

必須:

```text
x
y
tile_id
terrain
passable
```

任意:

```text
encounter_zone
encounter_rate
damage_per_step
event
```

### terrain

- grass
- forest
- desert
- mountain
- water
- swamp
- bridge
- town
- castle
- cave
- barrier
- stairs
- floor
- wall

## 2.4 event

対応 event type:

### npc

- `npc_id`
- `dialog_id`
- `facing`: N/S/E/W
- `move_type`: static/random/patrol

### chest

- `item_id`
- `gold`
- `flag_id`

### sign

- `text_id`

### door

- `requires_item`
- 現状 schema 上は `magic_key`
- `flag_id`

### stairs / warp

- `to_map`
- `to_x`
- `to_y`

### boss

- `battle_id`
- `flag_id`

### inn

- `price`

### shop

- `shop_id`

### healer

- `price`

### quest_flag

- `flag_id`
- `value`

## 2.5 encounter_tables

マップ単位で encounter table を保持します。

概念構造:

```json
{
  "plains": {
    "entries": [
      {
        "monster_id": "スライム",
        "weight": 5
      }
    ]
  }
}
```

各セルは `encounter_zone` により table を参照する想定です。

## 2.6 start_position

```json
{
  "x": 0,
  "y": 0,
  "facing": "S"
}
```

## 2.7 入出力

- YAML 読込
- JSON 読込
- YAML 書出し
- JSON 書出し

タイルセットは保存時に data URL として埋め込む設計です。

## 2.8 検証

- Ajv 8
- JSON Schema draft 2020-12
- `CELL_SCHEMA`
- `MAP_SCHEMA`

保存前に schema 検証できる UI を持ちます。

---

# 3. `editor.html` 仕様

## 3.1 目的

セルごとの画像レイヤーと、セルへ焼き付ける一時的なツールレイヤーを合成しながら編集する、ピクセル／レイヤー系エディタです。

基本思想は「破壊命令を出すまで元レイヤーを保持する非破壊編集」です。

## 3.2 マップ基本設定

- セル解像度 `n × n`
  - min 4
  - max 128
  - default 16
- map 列数 `cols`
- map 行数 `rows`
  - 各 1〜64
- 表示倍率
  - 2〜40
- 双一次補間 ON/OFF
- 背景色
- マップグリッド ON/OFF
- セル内部グリッド ON/OFF

## 3.3 編集ツール

- `rasterPen`
- `gridPen`
- `picker`
- `bakeLayer`
- `cellAffine`

共通入力:

- brush size
- color

Grid pen:

- 整数スナップ ON/OFF

## 3.4 編集モード

### map mode

マップ全体を表示し、セル選択と編集を行います。

### cell mode

current cell のみを表示し、セルを拡大して編集します。

選択状態は以下を分離して管理しています。

- selecting cell
- current cell

### image mode

既存の map / cell レイヤー状態から独立した、軽量なドット画像編集ワークスペースです。

- PNG / JPEG / WebP の単一ファイル選択と複数ファイルのドラッグ＆ドロップ
- `webkitdirectory` による素材フォルダ選択、画像抽出、サムネイル一覧からの読込
- 元画像プレビュー
- 1〜512 px の出力幅・高さとアスペクト比維持
- nearest neighbor / bilinear リサンプリング
- 単純量子化または median cut による 4 / 8 / 16 / 32 / 64 / 256 色への量子化
- alpha 保持と Floyd–Steinberg ディザリング
- カスタムパレットの画像からの抽出、色の追加／編集／削除、nearest color mapping
- ペン、消しゴム、スポイト、塗りつぶし、直線、矩形
- 最大50件の全体スナップショットによる Undo / Redo
- 2〜40倍ズーム、ピクセルグリッド、抽出パレット
- PNG 書き出し
- version 付き JSON の書き出し・再読込（RGBA を base64 で保持）
- 編集結果を current cell の新規ラスタレイヤーへ nearest neighbor で転送
- 編集結果を current cell 位置の新規 raster tool layer へ nearest neighbor で転送
- 矩形範囲の選択／ドラッグ移動と、内部クリップボードによるコピー／貼り付け
- 選択範囲（未選択時は画像全体）の左右反転、上下反転、時計回り／反時計回り90度回転
- 選択範囲（未選択時は画像全体）の完全一致RGB色置換、透過色指定

画像モードの作業データは既存の `current layer` とは別に管理されます。明示的に「現在セルへ送る」または
「ツールレイヤーへ送る」を実行した場合だけ、新規レイヤーを作成して current layer にします。

範囲選択中の変形は選択範囲だけを書き換えます。画像全体の90度回転ではキャンバスの幅と高さも入れ替わります。
色置換はalphaを維持し、透過色指定は一致したピクセルのRGBAを透明へ変更します。

量子化方式とカスタムパレットは画像JSONの `settings` に保存され、再読込時に復元されます。

素材一覧は画像編集キャンバスとは別の一時stateで、最大500件を保持します。サーバ監視や外部AI APIとの接続は行いません。

UI上でも両方を表示します。

## 3.5 レイヤースコープ

現行実装には2種類のレイヤースコープがあります。

### CELL scope

各 map cell が独自の layer stack を保持します。

### TOOL scope

焼き付けレイヤーツール用の一時レイヤーです。

current cell が変わるとツールレイヤーもそのセル座標へ追従します。

## 3.6 current layer 管理

current layer は一意に決定する設計です。

保持値:

```text
cell.cellCurrentId
toolCurrentId
globalCurrent.scope
globalCurrent.id
```

`globalCurrent.scope` は CELL / TOOL のどちらかです。

セル選択、ツール切替、レイヤー削除時には fallback を行い、可能な範囲で current layer を維持します。

## 3.7 layer type

CELL / TOOL 共通で以下を作成できます。

- raster
- grid
- text

各レイヤーは独立した offscreen canvas を保持します。

## 3.8 layer record

概念上、各レイヤーは少なくとも以下を保持します。

```text
id
type
scope
cx
cy
visible
opacity
blendMode
name
canvas
ctx
affine
filters
filterCache
text
```

### opacity

0〜1。

### blendMode

Canvas 2D の composite operation を利用する設計です。デフォルトは `source-over`。

### visible

合成対象かどうかを制御します。

## 3.9 CELL layer 操作

current cell に対して:

- raster layer 追加
- grid layer 追加
- text layer 追加
- 上へ移動
- 下へ移動
- 削除
- layer 内容消去

## 3.10 TOOL layer 操作

bake tool 選択時に管理します。

- raster layer 追加
- grid layer 追加
- text layer 追加
- 上へ移動
- 下へ移動
- 削除
- layer 内容消去

管理UIは `ツールレイヤーを編集` 操作で展開する設計です。

## 3.11 bake

### 選択レイヤー -> セルに非破壊焼き付け

ツールレイヤーを保持したまま current cell へ結果を書き込みます。

### 選択レイヤー -> セルに焼き付け後レイヤー削除

焼き付け後、元ツールレイヤーを削除します。

### 可視レイヤーを全て非破壊焼き付け

visible なツールレイヤーをまとめてセルへ反映します。

### opacity

`bakeRespectAlpha` により、焼き付け時にレイヤー opacity を反映するか切替できます。

## 3.12 affine

選択レイヤーへ非破壊で affine matrix を適用します。

パラメータ:

- tx
- ty
- sx
- sy
- rot
- kx
- ky
- mirror X
- mirror Y

追加オプション:

- セル中央を中心に scale
- セル中央を中心に rotate

レイヤー内部では `a,b,c,d,e,f` の2D affine matrix として保持します。

## 3.13 affine gizmo

`cellAffine` または bake tool 内の affine 操作時に表示されます。

- 四隅ハンドル: scale
- 内側: move
- 辺中央付近: rotate

ギズモ付近のクリックでセル選択が誤発火しないようガード処理があります。

## 3.14 filter stack

filter は非破壊でレイヤーへ適用されます。

対応:

- grayscale
- binarize
- erosion
- dilation
- gaussian

filter は単独フラグではなく stack として保持し、順番に適用します。

ベース canvas 自体は変更せず、必要に応じて filter cache を生成する方式です。

## 3.15 text layer

text layer は少なくとも以下を保持します。

- string
- font
- color

UIで文字列、CSS font、色を指定できます。

## 3.16 合成／表示

最終表示は概念的に:

```text
背景
+ 焼き付け済み cell canvas
+ visible cell layers
+ bake tool 選択時の visible tool layers
```

を合成して生成します。

レイヤーごとに:

- affine
- filter stack
- opacity
- blend mode

を反映します。

## 3.17 画像 I/O

### map

- map image export
- map image import

### cell

- selected cell image export
- selected cell image import

## 3.18 JSON I/O

### map

- map JSON export
- map JSON import

### cell

- cell JSON export
- cell JSON import

UI 上は textarea へ出力／貼付する方式です。

レイヤー、affine、filter 等も JSON へ保持することを意図した実装になっていますが、round-trip の自動テストはありません。

---

# 4. `index.html` と `editor.html` の差

| 項目 | `index.html` | `editor.html` |
|---|---|---|
| 主対象 | ゲームロジック | 画像／レイヤー |
| タイルID | あり | 必須概念ではない |
| terrain | あり | なし |
| passable | あり | なし |
| encounter | あり | なし |
| NPC/event | あり | なし |
| JSON Schema | あり | なし |
| YAML | あり | なし |
| cell layer | なし | あり |
| tool layer | なし | あり |
| affine | なし | あり |
| filter stack | なし | あり |
| blend/opacity | なし | あり |
| bake | なし | あり |
| image I/O | tileset中心 | map/cell image I/O |

つまり、現状の最大の構造的課題は「ゲームマップとしての意味」と「画像レイヤーとしての見た目」が別のモデルに分離している点です。

# 5. 現状を統一仕様として捉える場合の推奨モデル

実装前の詳細な統合方針は [`unified-editor-design.md`](./unified-editor-design.md) に定義しています。

将来統合する場合は、概念的に次のような構造へ寄せると整理しやすいです。

```text
Map
 ├─ metadata
 │   ├─ map_id
 │   ├─ name
 │   ├─ type
 │   ├─ bgm
 │   └─ encounter_tables
 ├─ visual settings
 │   ├─ cell_resolution
 │   ├─ background
 │   └─ tileset/assets
 └─ cells[]
     ├─ gameplay
     │   ├─ tile_id
     │   ├─ terrain
     │   ├─ passable
     │   ├─ encounter
     │   └─ event
     └─ visual
         ├─ baked raster
         └─ layers[]
             ├─ raster/grid/text
             ├─ affine
             ├─ filters
             ├─ opacity
             └─ blendMode
```

ツールレイヤーは保存済みマップデータとは別の editor workspace state として扱うのが自然です。

# 6. 現在の既知注意点

- `toolLayerEditButton` の重複 ID は解消済み。
- `test/p0-static-check.mjs` による JavaScript 構文／HTML ID 一意性チェックのみで、ブラウザ自動テストはない。
- `editor.html` が1ファイルに集中している。
- `index.html` と `editor.html` のモデルが未統合。
- open PR に既に master と重複している可能性の高い旧ブランチが残っている。

以上が 2026-09-03 調査時点の現行仕様です。
