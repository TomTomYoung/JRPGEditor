# DQ1Editor gameplay / visual 統合設計

最終更新: 2026-09-03

## 1. 目的と適用範囲

`index.html` が扱うゲーム進行用データと、`editor.html` が扱う画像・レイヤーデータを、将来ひとつのマップとして保存・編集するための設計を定義します。

この文書は実装前の境界を決めるものです。現段階では両HTMLの統合、既存JSON形式の変更、外部AI APIの追加は行いません。

## 2. 共通データモデル

統合形式のルートには識別可能な形式名とschema versionを必須とします。

```json
{
  "format": "dq1editor-map",
  "version": 2,
  "metadata": {
    "map_id": "new_map",
    "name": "新しいマップ",
    "type": "overworld",
    "bgm_id": ""
  },
  "size": { "width": 16, "height": 12 },
  "gameplay": {
    "tileset": "tiles.png",
    "encounter_enabled": true,
    "default_encounter_rate": 24,
    "encounter_tables": {},
    "start_position": { "x": 0, "y": 0, "facing": "S" }
  },
  "visual": {
    "cell_resolution": 16,
    "background": "#ffffff",
    "cells": []
  },
  "cells": []
}
```

`cells[]` は座標ごとのゲーム上の意味を保持し、`visual.cells[]` は同じ座標の見た目を保持します。ツールレイヤー、選択範囲、Undo履歴、素材ブラウザは保存対象のマップではなくeditor workspace stateとします。

### 2.1 gameplay cell

```json
{
  "x": 3,
  "y": 2,
  "tile_id": 7,
  "terrain": "forest",
  "passable": true,
  "encounter_zone": "plains",
  "event": null
}
```

現行`index.html`のcell schemaを基準とし、未知のgameplay fieldを暗黙にvisual側へ移しません。

### 2.2 visual cell

```json
{
  "x": 3,
  "y": 2,
  "baked": { "encoding": "png-data-url", "data": "data:image/png;base64,..." },
  "layers": [
    {
      "id": "L1",
      "type": "raster",
      "visible": true,
      "opacity": 1,
      "blend_mode": "source-over",
      "affine": [1, 0, 0, 1, 0, 0],
      "filters": [],
      "content": { "encoding": "png-data-url", "data": "data:image/png;base64,..." }
    }
  ]
}
```

最初の統合実装ではraster layerを必須対象とし、grid/text layerは型を保持したまま段階的にserializerを追加します。読めないlayer typeを勝手にraster化せず、import errorまたは明示的な互換表示にします。

## 3. 座標とサイズの対応

- 原点は両エディタと同じ左上 `(0, 0)`。
- `x` / `cx` は右方向、`y` / `cy` は下方向に増加。
- 有効範囲は `0 <= x < width`、`0 <= y < height`。
- 配列へ変換する場合のindexは `y * width + x`。配列順そのものを識別子にはしません。
- gameplay cellとvisual cellは座標キー`(x, y)`で1対1に対応。
- mapの`width` / `height`とvisualの列数 / 行数は常に一致させ、不一致データはimport時に拒否。
- `cell_resolution`はvisual pixel寸法であり、gameplayの座標や`tile_id`には影響しない。

map resize時は共通sizeを先に更新し、範囲外になったgameplay / visual cellを削除する前にユーザー確認を要求します。拡張したセルにはgameplayの既定値と空のvisual cellを同じ座標で作ります。

## 4. `tile_id`とvisual cellの関係

`tile_id`はゲーム上のタイル参照、visual cellは編集済みの表示結果であり、同一概念にはしません。

1. `tile_id`は通行・地形等と共にgameplay cellへ残す。
2. visual cellが存在する場合、統合プレビューではvisual cellを優先表示する。
3. visual cellが空の場合だけ、`tile_id`とtilesetから生成した表示をfallbackとして利用できる。
4. visual編集によって`tile_id`を暗黙に変更しない。
5. 将来素材を共有する場合は、`tile_id`を流用せず任意の`visual_asset_id`を追加する。

これにより同じ`tile_id`のセルへ個別装飾を加えられ、画像を変更してもゲームロジックを破壊しません。

## 5. serialization versioning

- `format: "dq1editor-map"`で画像単体JSONや旧visual map JSONと識別。
- 統合形式の初版を`version: 2`とする。現行のvisual map/cell/image JSONがすでに`version: 1`を使うため、形式名なしでversionだけを判定しない。
- exporterは常に現在versionを書き出す。
- importerは`format`を確認後、versionごとの純粋なmigration関数を順番に適用する。
- 未知の新しいversionは読み込まず、対応versionをエラーに表示する。
- migration前の入力objectは変更せず、変換後にschema検証してからeditor stateへ反映する。
- data URLは初期実装の互換方式とし、将来外部asset参照を導入する場合は`encoding`で区別する。

## 6. migration方針

### 6.1 `index.html` gameplay JSONから

1. `map_id`等を`metadata`へ移す。
2. encounter、start position、tilesetを`gameplay`へ移す。
3. width / heightを`size`へ移す。
4. 既存cellsをルートのgameplay cell配列`cells`として保持する。
5. `visual`は既定解像度と空cellで初期化し、tileset表示をfallbackにする。

### 6.2 `editor.html` visual map JSON version 1から

1. `cols` / `rows`を`size`へ、`n`を`visual.cell_resolution`へ移す。
2. PNG合成結果を座標付きvisual cellの`baked`へ格納する。
3. gameplay cellは安全な既定値で生成するが、`tile_id`等を画像から推測しない。
4. 現行version 1がレイヤースタックを保存していない場合、復元不能なレイヤーを捏造せずbaked rasterだけを移行する。

### 6.3 2形式を結合する場合

結合UIでgameplay JSONとvisual JSONを別々に選択し、size一致を検証します。不一致時の自動crop/stretchは禁止し、どちらをresizeするか明示的に選ばせます。元ファイルは上書きせず、統合形式を新規出力します。

## 7. UI統合方針

一括でHTMLをマージせず、次の順に進めます。

1. **共通serializer / validator**: UIから独立した変換関数とfixture testを作る。
2. **読取専用統合プレビュー**: gameplay属性とvisual合成結果を同一座標で確認する。
3. **選択同期**: マップ上のcurrent cellだけを共有し、各編集panelのstateは分離する。
4. **明示的編集切替**: `gameplay` / `visual` / `image asset` panelを切り替える。画像編集結果の転送と同様、state間の変更は明示的commandを通す。
5. **統合import/export**: migration previewと検証結果を表示してからstateへ反映する。
6. **入口の統合**: 上記が安定した後にのみ、`index.html`と`editor.html`の導線をまとめる。

選択座標以外のUI state、Undo履歴、current layer、選択中ツールは共有しません。gameplay編集のUndoとvisual編集のUndoも別stackとし、統合Undoは別タスクとします。

## 8. 検証と受け入れ条件

- 同じ座標のgameplay / visualが常に対応する。
- visual編集でterrain、passable、event、encounterが変更されない。
- gameplay編集でvisual layerやbaked画像が変更されない。
- 旧gameplay JSONと旧visual map JSONを情報損失の範囲を明示して変換できる。
- export → import → exportで意味的に同じversion 2データになる。
- 未知version、size不一致、不正座標、未対応encodingを明確なエラーとして拒否する。
- current cell以外のworkspace stateを暗黙に共有しない。

## 9. 非対象

- `index.html`と`editor.html`の即時全面統合
- 画像からterrain、event、`tile_id`を推測する処理
- tool layer、Undo履歴、素材一覧のmapデータへの保存
- サーバ側処理、クラウド同期、外部AI API接続
- data URLから外部asset packageへの移行

## 10. 次の実装単位

version 2のserializer、validator、旧gameplay / visual JSON用migration関数、およびfixture testは
`src/unified-map.mjs`と`test/unified-map.test.mjs`へ実装済みです。

既存エディタのstateを直接共有せずversion 2形式へ変換するadapterは、`src/unified-map-adapters.mjs`へ実装済みです。
CanvasのPNG化はcallbackとして注入し、共通moduleをDOMへ依存させません。

fixtureとadapter出力を使った読取専用の統合プレビューは`unified-preview.html`へ実装済みです。

プレビューと既存editor間でcurrent cellの座標だけを同期するmessage境界は`src/cell-selection-channel.mjs`へ実装済みです。
編集stateへの書戻し、Undo履歴、current layer、選択中ツールは共有しません。

version 2統合JSONのdownloadとpreviewへのone-shot受渡しは、両editorへ実装済みです。Importによるstate書戻しは
まだ行いません。

Version 2 importのformat、version、size、変更／欠落情報を適用前に表示するmigration previewは実装済みです。

Import先をgameplayまたはvisualに限定し、対象field、保持field、拒否条件を生成する機械可読な適用計画は実装済みです。

次のPRではまずgameplay側に限り、plan確認後の明示操作でversion 2からstateへ適用するadapterを追加します。
Visual側のPNG decodeとlayer復元は非同期処理を伴うため、gameplay適用とは別PRにします。
