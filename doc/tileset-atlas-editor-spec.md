# DQ1Editor Tileset / Map Chip / Atlas Editor 仕様

最終更新: 2026-11-05 (JST)
状態: **設計正本。PR #37まででC0〜C7主要機能実装済み。spec-gap hardening未完**
作業トラック: **Track C — Tileset / Map Chip / Atlas Editor**

## 1. 背景と現状判定

Track CはPR #34〜#37で段階実装済み。

現在:

```text
C0 model / validation / legacy adapter                 完了
C1 slicer / deterministic row-major pack / atlas core 完了
C2 tileset.html UI                                     主要実装済み
C3 chip pixel editor                                   主要実装済み
C4 index.html manifest consumer                        主要実装済み
C5 advanced atlas / bundle                             主要実装済み
C6 animation                                           主要実装済み
C7 explicit bitmask-4 autotile                         主要実装済み
post-PR37 ID / delete / atlas hardening               実装済み
```

Track C runtime: `0f959dc57a8054a36a87af0c42dd3d875ab15005` (PR #37 merge)。overall masterは `9cda49dfb94180c327fc1f98c45cdd48fc695a6c` (PR #38) だがPR #38はTrack Cコードを変更していない。latest full CI run #111 `33963398550` は116 tests pass。

PR #37でC5 compact packing / power-of-two / ZIP bundle / usage count、C6 animation、C7 explicit 4-neighbor autotileまで実装された。

ただし、**工程ラベルC0〜C7が埋まったことと本仕様のacceptance criteria完全達成は同義ではない。**

### タイルIDと参照確認

Manifest v1の任意項目 `last_tile_id` に最終発行番号を保存します。既存のIDと穴はそのままです。履歴のない旧Manifestでは現存IDの最大値（空なら−1）を起点にします。空白追加・複製・スライス追加は同じ採番処理を使い、複数枚なら連番を発行します。最大IDを削除する場合も、削除前の最大値を保存します。Manifest・ZIPの再読込後も続きから採番します。旧ファイルを読み込む以前に消えた最大IDは復元できません。

`tileset.html` の **参照元マップJSON** で、このセットを使う全マップをまとめて選びます。通常のマップと統合v2に対応し、格子全体の座標とタイルID、セットの参照先を検査します。タイルセットのID、ID付きの書き出しファイル名、読み込んだ固有のManifest名、または素材管理から開いたManifestのパス・URLで照合します。単独の `manifest.json` だけではセットを特定できないため、マップ側にセットのIDまたは固有の参照先を指定してください。

ファイル再選択は確認対象の全件を置き換えます。未読込・確認中・読込失敗・Manifest切替時は削除を止めます。選択した全ファイルで0参照でも、アニメーション・オートタイルの定義で使うIDと最後の1枚は削除を拒否します。対象ファイルの選択は利用者が行います。リポジトリ全マップの自動列挙は対象外です。

アトラスではタイルをドラッグして移動でき、右または下へ1列・1行ずつ追加できます。幅・高さを適用するときは全タイルが収まることを検査します。重なり・領域外への移動・タイルが欠ける縮小を拒否し、失敗時はID・座標・画素を保持します。

スライスの完全透明セル除外を実装しました。隣接タイルを並べる継ぎ目確認も実装しました。アトラスの空き枠への移動・複製・空白追加も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。次は選択タイルの整列・均等配置です。

## 2. 設計上の最重要原則

### 2.1 `tile_id` をatlas物理位置から分離する

現行の最大の制約は、`tile_id` が実質的に「atlas上のrow-major index」になっていること。

これをTrack Cでは以下へ変更する。

```text
map cell.tile_id
      ↓ logical reference
Tileset Manifest tiles[].id
      ↓
atlas rect { x, y, w, h }
      ↓
atlas.png
```

**atlasを並べ替えたり再packしても `tile_id` は変えない。**

これにより:

- atlas整理で既存mapが壊れない
- tileを追加しても既存IDをずらさない
- atlasの横幅を変えてもmap semanticsを維持できる
- compact repackが可能になる

### 2.2 tile IDは安定ID

P0では既存互換のため `tile_id` は非負整数を維持する。

ルール:

- IDは一度発行したら原則変更しない
- 削除済みIDを自動再利用しない
- atlas順序とID順序を同一視しない
- reorder/repackでIDを採番し直さない

### 2.3 gameplay semanticsとvisual assetを混同しない

既存方針を維持する。

- `tile_id` = visual asset reference
- `terrain` / `passable` / `event` = map cell gameplay semantics
- tile manifest側に推奨属性を持たせても、既存map cellへ暗黙適用しない
- visual画像からterrain/passableを推測しない

---

## 3. UI構成

`editor.html` は既に大きいため、Track Cの主要UIは新規 `tileset.html` とする。

想定構成:

```text
index.html
  = gameplay map editor / tileset consumer

editor.html
  = visual layer / generic pixel editor

tileset.html
  = tileset / map chip / atlas dedicated editor
```

将来的に入口をまとめても、内部state/moduleは分離する。

### 3.1 画面レイアウト

#### 左: Tile Library

- tile一覧
- thumbnail
- ID
- name
- tags
- search
- group filter
- unused / referenced filter
- multi-select
- drag reorder（表示順のみ）

#### 中央: Chip Editor / Atlas Preview

モード切替:

- `Chip`
- `Atlas`
- `Slice`
- `Autotile`（後段）

#### 右: Properties

選択tile:

- ID
- name
- tags
- group
- atlas rect
- source provenance
- animation membership
- suggested terrain/passable（任意・明示適用専用）

Tileset:

- tileset_id
- name
- logical tile width / height
- atlas width / height
- packing mode
- margin
- spacing
- background alpha

---

## 4. Tileset manifest format

新規format:

```text
format: dq1editor-tileset
version: 1
```

概念例:

```json
{
  "format": "dq1editor-tileset",
  "version": 1,
  "tileset_id": "overworld",
  "name": "Overworld",
  "tile_size": {
    "width": 16,
    "height": 16
  },
  "atlas": {
    "image": "atlas.png",
    "width": 256,
    "height": 256,
    "margin": 0,
    "spacing": 0,
    "packing": "manual"
  },
  "tiles": [
    {
      "id": 0,
      "name": "grass",
      "rect": { "x": 0, "y": 0, "w": 16, "h": 16 },
      "tags": ["field", "grass"],
      "group": "terrain",
      "source": {
        "kind": "slice",
        "source_id": "legacy-import",
        "source_rect": { "x": 0, "y": 0, "w": 16, "h": 16 }
      },
      "suggested_gameplay": {
        "terrain": "grass",
        "passable": true
      }
    }
  ],
  "animations": [],
  "autotiles": [],
  "groups": []
}
```

### 必須条件

- `tiles[].id` unique non-negative integer
- `tiles[].rect` overlap禁止（明示aliasを除く）
- rectはatlas bounds内
- P0ではrect w/h = logical tile size
- `atlas.image` はPNGを基本とする
- map側はrectを保持しない

---

## 5. legacy grid tileset互換

現行PNGを壊さない。

### legacy mode

`index.html` の従来形式:

```text
image + tileSize + tilesPerRow
```

は引き続き読める。

### manifest conversion

ユーザーが「Tileset化」を明示した場合のみ:

```text
legacy PNG
  ↓
grid slicer
  ↓
tiles[].id = existing row-major index
  ↓
manifest + atlas
```

これにより変換直後の `tile_id` は既存mapと完全一致する。

### 禁止

- legacy PNG読込だけで勝手にmanifest化しない
- tile IDを自動remapしない
- mapを書き換えない

---

## 6. Slice機能

P0必須。

入力:

- PNG
- JPEG
- WebP

設定:

- tile width
- tile height
- offset X/Y
- margin
- spacing X/Y
- columns/rows auto detect
- transparent/empty tile skip option

preview:

- slice grid overlay
- slice index
- crop preview
- selected slices import
- all import

ID assignment:

- 新規tileset: 0から連番
- 既存tileset追加: `last_tile_id + 1` 以降（旧Manifestは現存IDの最大値から開始）
- explicit ID指定可能

通常の切り出し画面は取り込む枚数だけ連番を発行し、除外したセルは番号を消費しません。元画像のセル番号とタイルの論理IDは別です。既存マップ向けのrow-major互換変換は別APIで扱い、`assignSliceIds`の`preserveIndexGaps`を指定すると元のセル番号の穴を維持できます。画面の通常importにはこの互換モードの切替はありません。

### 透明セルの除外

`tileset.html`のImage Slicerで「完全に透明なセルを除外」をオンにします。初期状態はオフです。元画像の原寸RGBAを読み取り、各切出し矩形の全画素がalpha 0の場合だけ除外します。alphaが1でもあるセル、半透明セル、不透明な黒・白・単色セルは残します。JPEGは透明度を持たないため、通常すべてのセルが残ります。色を透明に変える処理や閾値による薄い画素の除去は行いません。

元画像のセル番号は変更せず、全セルを一覧に残します。除外セルは「透明・除外」と表示し、チェック操作を無効にします。全セル数・透明除外数・取込予定数を表示します。「Select all」は除外されていないセルだけを選びます。取込予定が0なら取込を無効にします。

除外オプションだけの切替では、利用者が手動で外したチェックを保持します。画像や格子設定を変更した場合は選択を作り直します。offset・margin・spacingの領域は透明判定の対象外です。縮小プレビューの見た目から判定しません。

画像選択の開始時に古いプレビューと取込候補を破棄します。画像の選び直し、選択解除、復号失敗、無効な格子設定の間は古い候補を取り込めません。遅れて完了した読込は新しい画像を上書きしません。現在のタイルセットは、明示的な取込で寸法・採番・配置がすべて成功した時だけ変更します。

`src/tileset-slicer.mjs`の`classifySliceTransparency(slices, { imageWidth, imageHeight, pixels })`がDOMに依存しない判定を担当します。入力は矩形とRGBAバイト配列、出力は各セルの`transparent`を付加した配列です。元の番号・座標・画素は変更しません。

回帰試験はNodeのalpha 0/1・隠れたRGB・矩形境界・間隔・不正入力と、Chromiumの実操作を使います。ブラウザでは空白のみの画像、不透明黒JPEG、手動選択と除外切替、取込失敗時の保持、元画像の切替、ZIP保存・再読込後のID連番、既存タイル・新規タイル・アトラスのRGBA一致を検査します。

---

## 7. Map Chip編集

P0では専用Chip canvasを用意しつつ、pixel editing primitiveは可能な限り `editor.html` image modeの実装をmoduleへ切り出して再利用する。

必要ツール:

- pen
- eraser
- picker
- fill
- line
- rectangle
- selection
- selection move
- copy/paste
- flip H/V
- rotate ±90
- RGB replace
- color→transparent
- Undo/Redo
- palette

追加:

- neighboring tile ghost preview
- seamless edge preview
- 2×2 / 3×3 repeat preview
- transparent checkerboard
- logical pixel grid

### 隣接タイルの継ぎ目プレビュー

Map Chip Pixel Editorの「隣接タイルの継ぎ目（3×3）」を開くと表示します。中央は編集中のタイルで、周囲8方向に「中央と同じ」「空白」「指定IDのタイル」を個別に選べます。初期状態は全方向が「中央と同じ」です。指定IDは中央の選択を変えても維持し、「中央と同じ」の箇所は新しい中央へ追従します。倍率は1〜12倍、境界線は任意表示です。透明部分は市松模様の背景上で確認できます。

現在の各IDのRGBAバッファを直接合成し、描画・Undo・Redo・反転等の編集を即時反映します。アトラス上の位置が変わっても指定IDは維持します。長方形のタイルは縦横比を保持し、整数倍率で補間せず拡大します。境界線はプレビュー表示だけに重ねます。

プレビュー操作は画素・Manifest・論理ID・dirty状態・Undo履歴を変更しません。周囲の指定は実行中だけ保持し、Manifest/ZIPには保存しません。別Manifestを読み込むと周囲の指定を初期状態へ戻します。指定したタイルの削除後は選択欄に削除済みと表示し、その箇所を透明にして不足IDを示します。Atlas未読込時も不足画像を明示し、古い画素を表示しません。パネルを閉じている間は合成描画を省きます。

`src/tileset-seam-preview.mjs`の`buildSeamPreview({ tileWidth, tileHeight, centerId, neighbors, pixelsById })`がDOMに依存しない画像合成です。`neighbors`のキーは`nw/n/ne/w/e/sw/s/se`で、値は論理ID、`center`、または空白を表す`null`です。省略時は中央と同じになります。出力は3倍幅・3倍高さのRGBA、寸法、画像のない位置とIDです。入力を変更せず、不正なID・画素配列・過大な画像寸法を拒否します。

Nodeでは8方向配置、長方形、alpha、入力の不変性、欠損画像と不正入力を検査します。Chromiumでは8方向指定と空白、倍率・境界線・リセット、描画・Undo・Redo、隣接タイル編集、再配置、削除、Manifest切替、長方形と半透明の実画素を照合します。周囲を半透明で編集キャンバスへ重ねるghost表示は追加候補として残ります。

### edit commit

1 tile編集時:

```text
selected tile pixels
  ↓
working tile buffer更新
  ↓
atlas dirty
  ↓
rebuild atlas preview
```

他tileのID・pixel dataを変更しない。

---

## 8. Atlas編集

### P0

- atlas grid表示
- tile rect表示
- ID/name overlay
- zoom/pan
- tile selection
- drag move
- swap
- duplicate
- add
- delete
- empty slot
- atlas canvas resize
- row/column append
- deterministic rebuild

### アトラスの空き枠

Atlasの「空き枠を表示・選択」をオンにすると、未使用の格子を点線で表示します。空き枠をクリックして選び、現在のタイルをその枠へ移動・複製するか、空白タイルを追加します。枠を先に選び、Tile Libraryで移動・複製元を選び直すこともできます。選択中の枠の座標と元タイルIDを表示します。表示をオフにするか「枠の選択解除」で選択を解除します。

空き枠は登録された矩形と重ならない領域です。画素の透明・不透明では判定せず、登録済みの透明タイルも使用中として数えます。格子の原点は`atlas.margin`、間隔は各辺の`tile_size + atlas.spacing`です。余白・間隔・端の不完全な枠は選べません。格子からずれた手動配置のタイルが少しでも重なる枠も除外します。

配置ではアトラスの寸法と他タイルの座標を維持します。移動は既存IDと画素をそのまま移し、複製・空白追加だけ最終発行IDの続きから1件採番します。配置後の`atlas.packing`は`manual`です。Manifest/ZIPには寸法・矩形・ID・最終発行番号が保存されます。空き枠自体と枠の選択は保存せず、再読込時に格子から再計算します。

Atlas画像がなく既存タイルの画素が揃わない間は配置操作を無効にします。実行直前にも占有状態と寸法、採番上限を検査し、失敗時は配置・ID・画素・dirty状態を保持します。縮小やrepack等で選択先がなくなった・使用中になった場合は選択を解除します。別Manifestの読込でも選択を解除します。repackは配置を詰め直し、空き枠を再計算します。

枠線表示は先頭2048件に制限し、空き枠の総数と制限を表示します。表示範囲外もクリックで選択できます。格子索引はManifest変更時に再作成し、拡大表示や画素描画ごとには作り直しません。

`src/tileset-atlas-slots.mjs`がDOMに依存しない処理です。`indexAtlasSlots(tileset)`は格子寸法・占有索引・空き件数、`emptyAtlasSlot`と`emptyAtlasSlotAtPoint`は列/行または座標から空き矩形、`listEmptyAtlasSlots`は表示用の上限付き一覧を返します。`moveTileToEmptySlot`と`appendTileAtEmptySlot`は元のManifestを変更せず、配置後のManifestを返します。画素は呼出し側が準備します。

Nodeでは余白・間隔・長方形・手動配置との部分重複・端の枠・採番・不正位置・表示上限を検査します。Chromiumでは移動・複製・空白追加、透明タイルの占有、サイズ変更・repack・Manifest切替時の選択解除、画像未読込・復号失敗・採番上限での保持、ZIP再読込後の座標・ID・RGBA一致を検査します。

### 複数タイルの一括移動

Tile LibraryまたはAtlasでCtrl / Cmd＋クリックすると、選択に追加・除外します。Atlasの選択済みタイルを通常クリックしてドラッグすると、選択を保ったまま全タイルが同じ移動量だけ動きます。選択外のタイルは通常クリックで単独選択へ切り替わります。「タイル選択解除」で全選択を解除できます。選択枚数と現在のタイルIDを表示します。

移動方法は3種類です。

- 選択済みタイルのドラッグ。全選択矩形の移動先を点線表示し、離した時に一括確定します。Esc、pointercancel、pointer captureの解除で確定前の配置を保ちます。
- 「移動X/Y (px)」と「選択タイルを一括移動」。各値は整数の差分で、負の移動量も使用できます。0,0は変更なしです。
- 空き枠を選び「選択N枚をここへ移動」。現在のタイルをその枠へ合わせ、残りも同じ差分で移動します。複製・空白追加は従来どおり1枚だけです。

位置関係、論理ID、ライブラリ順序、最終発行番号、アニメーション・autotile参照、各IDの画素、アトラス寸法を保持します。移動後のpackingはmanualです。選択内の別タイルが空ける元の位置へ移ることも可能です。矩形を順に更新せず、全移動先をまとめて検査します。他タイルとの重なり（透明な登録タイルを含む）、範囲外、非整数・不明IDは全体を拒否し、配置・画素・dirty状態を維持します。画像が揃わない間は数値指定と空き枠移動を無効にし、ドラッグ確定時にも画像を検査します。

移動成功後も複数選択を維持して連続操作できます。Manifestの読込では選択をリセットします。選択状態とドラッグ中の位置は保存せず、確定した矩形だけをJSON/ZIPへ保存します。ドラッグ・数値指定は既存の単体移動と同じ1px単位で、格子へ自動吸着しません。格子の位置へ合わせる場合は空き枠移動を使います。

純粋関数`translateTileRects(tileset, tileIds, { dx, dy })`を`src/tileset-atlas.mjs`へ追加しました。重複のないID配列と整数差分を受け取り、全体検査に成功した新しいManifestを返します。入力と画素バッファには書き込みません。Nodeでは選択内の元位置へ移動、部分衝突、四辺の範囲外、不正入力、長方形とRGBA、JSON復元を検査します。Chromiumでは修飾キー選択、連続ドラッグ、数値指定、取消し、空き枠の基準ID、画像欠損、Manifest切替、ZIP復元後のID・配置・画素を検査します。

### P1

- multi-select move（実装済み。上記の一括移動仕様を参照）
- align/distribute
- manual free placement（logical tile grid snap必須）
- compact repack
- width constraint
- height constraint
- power-of-two option
- max size validation
- padding/extrude option

### packing mode

最低3種:

```text
manual
row-major
compact
```

`compact` の具体アルゴリズムはpure module化し、入力順・tie-breakを固定して同じ入力から同じatlasを生成する。

---

## 9. tile追加・削除・並べ替え

### add

- blank tile
- image import
- duplicate existing
- slice import

### duplicate

新IDを発行する。

### delete

削除前に参照検査。

参照中の場合:

```text
Referenced by map(s): N
```

を出し、既定では削除拒否。

force deleteは将来機能。P0では実装しない。

### reorder

Tile Library表示順またはatlas配置だけを変える。

**tile IDは変えない。**

---

## 10. tile property

P0:

- id
- name
- tags
- group
- note

P1:

- suggested terrain
- suggested passable
- suggested encounter class

これらsuggested gameplay値は**テンプレート**であり、mapへ自動反映しない。

明示操作:

```text
Apply tile suggestions to selected map cells
```

のような機能を将来追加する場合も、差分preview→explicit applyを必須とする。

---

## 11. Animation

P2。

例:

```json
{
  "id": "water_01",
  "frames": [12, 13, 14, 13],
  "durations_ms": [180, 180, 180, 180],
  "loop": true
}
```

map cellの `tile_id` は代表tile IDを保持する。

rendererがanimation tableを解決する。

編集UI:

- frame list
- drag reorder
- duration
- play/pause
- speed preview

atlas座標はanimation semanticsではない。

---

## 12. Autotile / adjacency

P3。

最初から画像推論型にはしない。

**明示ルール型**とする。

候補:

- 4-neighbor bitmask
- 8-neighbor bitmask
- Wang edge/corner

P3初期は4-neighborを推奨。

例:

```json
{
  "id": "water-edge",
  "mode": "bitmask-4",
  "members": {
    "0": 100,
    "1": 101,
    "2": 102,
    "3": 103
  }
}
```

map paint時:

- autotile brush選択
- target groupを塗る
- affected neighborsのみ再評価
- explicit result tile_idをmap cellへ保存

これによりruntime rendererへautotile依存を必須にしない方式を選べる。

---

## 13. file layout

想定:

```text
assets/tilesets/<tileset_id>/
  manifest.json
  atlas.png
  sources/
    ... optional source images
```

P1以降、個別chip sourceを保持する場合:

```text
assets/tilesets/<tileset_id>/chips/<tile_id>.png
```

ただしP0はブラウザ内working buffersを正本にし、`manifest.json + atlas.png` のround-tripをまず完成させる。

source bundle/ZIPはP1。

---

## 14. import / export

### import

- manifest JSON + atlas PNG
- legacy grid PNG
- image folder → tiles
- single image → slicer

### export

P0:

- `atlas.png`
- `manifest.json`

P1:

- ZIP bundle
- individual chip PNG export
- source preservation bundle

### round-trip条件

```text
import manifest+atlas
  ↓
no edit
  ↓
export
```

で以下を保存:

- tile IDs
- rects
- names
- tags
- groups
- animation/autotile metadata
- atlas pixel content

JSONのproperty順序は保証不要だがsemantic equalityは保証する。

---

## 15. `index.html` integration

現行 `gameplay.tileset` / map `tileset` stringは当面維持する。

解決規則案:

```text
*.png / data:image/*
  → legacy grid tileset

*.json with format=dq1editor-tileset
  → manifest tileset
```

manifest modeではmap描画時:

```text
tile_id
 ↓
manifest tiles[id]
 ↓
rect
 ↓
drawImage(atlas, rect...)
```

### index側追加UI

- tileset manifest読込
- current tileset表示
- Tile Library popup/panel
- tile search/group filter
- selected tile name + ID
- missing tile警告

既存のsimple tileset canvasはlegacy modeとして残す。

---

## 16. unified map integration

現行unified v2では:

```text
gameplay.tileset: string
cells[].tile_id: integer
```

を維持する。

Track C P0ではunified map versionを上げない。

`gameplay.tileset` がmanifest path/idを指すだけでよい。

### 重要

- atlas rectをmapへ埋め込まない
- map cellはtile IDだけを持つ
- tileset manifestは独立asset
- visual layer stateへtileset dataを複製しない

将来asset bundleをunifiedに内包する場合は別versionで設計する。

---

## 17. map reference validation

新規pure moduleで:

```text
map cells[].tile_id
vs
tileset tiles[].id
```

を検査する。

結果:

- missing tile ID
- unused tile ID
- duplicate ID
- atlas rect invalid
- atlas rect overlap
- out-of-bounds rect

削除・import・tileset切替時に利用する。

---

## 18. module構成

実装済み:

```text
tileset.html
src/tileset-model.mjs
src/tileset-validation.mjs
src/tileset-legacy-adapter.mjs
src/tileset-slicer.mjs
src/tileset-atlas.mjs
src/tileset-packer.mjs
src/tileset-browser.mjs
src/pixel-editor-core.mjs
src/tileset-map-refs.mjs
```

未実装/後段候補:

```text
src/tileset-io.mjs          optional P0/P1整理候補
src/tileset-handoff.mjs     explicit handoffをmodule化する場合
src/tileset-animation.mjs   C6
src/tileset-autotile.mjs    C7
```

pure data処理はDOMから分離し、Node test可能にする。

## 19. browser handoff

全面同期はしない。

用途別one-shot handoff:

### tileset → index

- tileset manifest preview/use

### tileset → editor image mode

- selected chip pixel dataを編集
- edit resultをtileset working stateへ戻す

ここは明示操作のみ。

`BroadcastChannel`でtileset全体を常時同期しない。

---

## 20. Undo / dirty state

Track C専用Undoを持つ。

Undo対象:

- chip pixel edit
- tile metadata edit
- add/duplicate/delete
- atlas move
- pack
- slice import

Undo対象外:

- file download
- external map edits

state:

```text
clean
working-dirty
atlas-dirty
```

ページ離脱時dirty warning。

---

## 21. performance目標

P0基準:

- tile数: 1〜1024
- logical tile size: 8〜64pxを主対象
- atlas: 最大4096×4096をhard limit候補
- thumbnail virtualizeは512超で検討
- pixel editorはselected tileのみ高倍率render
- atlas rebuildはdirty時のみ

2048以上のtile数はP0非対象。

---

## 22. validation / error policy

破壊的自動修復をしない。

例:

- duplicate ID → reject
- missing referenced ID → warning/error
- rect overlap → reject export
- out-of-bounds → reject export
- atlas PNG dimension mismatch → reject/explicit repair
- map sizeとは無関係

repair操作はpreviewしてからexplicit apply。

---

## 23. tests

現在存在する主要Track C tests:

```text
test/tileset-model.test.mjs
test/tileset-validation.test.mjs
test/tileset-legacy-adapter.test.mjs
test/tileset-slicer.test.mjs
test/tileset-atlas.test.mjs
test/tileset-packer.test.mjs
test/tileset-map-refs.test.mjs
test/tileset-browser-static.test.mjs
test/tileset-manifest-consumer.test.mjs
test/pixel-editor-core.test.mjs
```

重点ケース:

- stable tile ID
- reorder / repack / rect move後ID不変
- legacy row-major conversion
- slice margin/spacing
- duplicate ID reject
- rect overlap / bounds reject
- missing / unused map reference
- manifest semantic round-trip
- deterministic pack
- pixel primitive immutability / determinism
- legacy + manifest consumer coexistence

P0 gap closureで追加すべき重点:

- add / duplicate ID allocation
- referenced delete拒否
- unreferenced delete後ID不変
- atlas resize / interactive move
- lifecycle後manifest+atlas round-trip

## 24. acceptance criteria

### 2026-09-05時点のP0判定（履歴）

実装済み/概ね到達:

- legacy row-major ID維持のpure adapter
- stable IDとatlas rect分離
- per-tile pixel editing baseline
- atlas move-by-coordinate / swap / deterministic row-major repack
- atlas PNG + manifest JSON export/import baseline
- `index.html` manifest tileset rendering
- legacy PNG mode coexistence
- missing tile reference検出
- full Node/static/whitespace CI

未充足または要補強:

- blank tile add
- selected tile duplicate
- referenced delete既定拒否
- atlas drag move
- atlas canvas resize / row-column append
- P0 lifecycle全体のround-trip test
- browser実E2E

したがって **P0はまだ完全完了扱いにしない。**

### P0完了条件

1. legacy tileset PNGをgrid sliceしてmanifest化できる
2. 変換時に現行row-major `tile_id` を完全維持できる
3. tileを個別pixel編集できる
4. tileを追加/複製できる
5. tileをatlas内で移動/並べ替えできる
6. atlas位置変更でtile IDが変わらない
7. atlas PNG + manifest JSONを書き出せる
8. 書き出したtilesetを再読込できる
9. `index.html` がmanifest tilesetを使ってmapを描画できる
10. existing legacy PNG modeを壊さない
11. missing tile referenceを検出する
12. full Node test + static check + whitespace check pass

### P1完了条件

- compact repack
- multi-select atlas editing
- ZIP/source bundle
- individual chip import/export
- map usage count

### P2

- animation

### P3

- autotile / adjacency

## 25. 実装順序

Track C:

### C0 — pure data model — 完了 (PR #34)

### C1 — slicer + atlas core — 完了 (PR #35)

### C2 — `tileset.html` UI baseline — 実装済み (PR #36)

Tile Library / Slice / Atlas / Properties / import-exportを実装。

### C3 — chip pixel editor baseline — 実装済み (PR #36)

pixel primitive、Undo/Redo、selection/copy-paste、transform、3×3 repeat previewを実装。

### C4 — `index.html` consumer baseline — 実装済み (PR #36)

manifest load、stable ID→rect resolve、tile browser、legacy coexistence、reference validationを実装。

### P0 gap closure — 次

- add / duplicate / safe delete
- atlas drag / resize系
- lifecycle / round-trip test強化
- browser smoke/E2E補強

### C5 — advanced atlas

- compact pack
- ZIP/source bundle
- usage analysis

### C6 — animation

### C7 — autotile

## 26. 非対象 / 禁止事項

Track C初期では以下をしない。

- `tile_id` の自動再採番
- atlas reorderに伴うmap自動書換え
- visual画像からterrain/passable推測
- gameplay cellからchip画像自動生成
- index/editor/tilesetの全面単一SPA化
- React/Vueへの全面移植
- arbitrary-size sprite atlasをmap tile仕様へ混ぜる
- object sprite / character sprite / monster atlasとの統合
- AIによるautotile推論

---

## 27. 最終的な責務境界

```text
Tileset Editor
  owns:
    tile identity
    tile pixels
    atlas layout
    tile metadata
    animations/autotiles

Gameplay Map Editor
  owns:
    map coordinates
    tile_id reference
    terrain/passable/event/encounter

Visual Layer Editor
  owns:
    per-cell visual layers
    raster/grid/text
    affine/filter/blend
```

この3領域は相互参照してよいが、**暗黙に相手のstateを書き換えない**。

これをTrack Cの設計原則とする。
