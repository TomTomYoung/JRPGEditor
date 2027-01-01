# JRPGEditor 現状仕様

2027年1月1日更新（JST）
対象: `master`

[操作ガイド](./studio.md) ・ [現在の進捗と検証結果](./project-status.md) ・ [作業引き継ぎ](./HANDOFF.md)

## Studio の作品と試し歩き

トップの `index.html` は複数の地図を１作品として扱う。作品の開始地図は `entry`、各地図の開始位置と向きは `gameplay.start_position` に保持する。座標の原点は左上 (0, 0) で、セル番号は `y × 幅 + x`。範囲は１辺1〜256、最大64地図、合計131,072マス、作品JSONは24 MiBまで。

### 第9版の個別成長と戦闘

作品形式は `dq1editor-studio` v1。任意の `growth.mode` が `individual` の場合に個別戦闘を使う。未指定または `shared` の場合は従来の計算を保つ。旧作品を開いただけでは個別設定を追加しない。

- `growth.hero` と各 `members[].growth` に人物別の初期値、成長、職業、スキル、装備、状態を置く。`growth.jobs` に職業別の補正と習得スキルを置く。職業と人物のスキル、敵の `tactics.skills`、使用効果が skill のアイテムの `skillId` は `combat.spells[].id` を参照する。装備は `combat.gear` を参照する。
- 出現表と強敵が指す敵の `tactics.escorts` が随伴の敵ID、`tactics.drop` が入手品ID。1体につき指定した品1個を勝利時に所持上限まで付与する。参照切れ、重複装備、開始値の範囲外を検査する。
- Lvから1を引いた値を n とする。線形の成長係数は n、早熟は n × (2 − n / 29)、晩成は n² / 29。各能力は基礎値に「成長量 × 成長係数」の四捨五入と職業・装備の補正を加える。経験値の係数は人物ごとに独立する。
- プレイ状態の `units` で各人の現在値を管理する。主人公IDは `@`、仲間は既存ID、敵は戦闘内で `#0` から `#3`。マップ側の hp・mp は前衛の合計、level・xp・weapon・armor は主人公の値を同期する。記録の読み込み時に、人物・装備・隊列とこれらの集計値の整合性を検証する。
- `studio-turns.mjs` が対象、消費、効果、行動順、勝敗、報酬を処理する。攻略検証の探索と再生は通常プレイの `act` を通す。探索の同一状態の判定には個人の情報を含める。危険度表示は各編成の通常攻撃を上限256ラウンド、回復と成長なしで概算する。
- `node tools/build-studio.mjs party.html --party` で「蛍川の夜明け」を書き出す。`node --test test/studio*.test.mjs` と `python test/studio-browser.py` で動作を確認できる。

### 第8版の表示と互換性

旧 `studio.html` はトップへ移動し、以前の保存キーを使用する。作品形式は引き続き `dq1editor-studio` の version 1。地図の任意項目 `studioTiles` は各マスの部品ID、IDごとのPNG、アニメーションのコマと時間を保持する。地図詳細からはメタデータ・ゲーム設定・マスと部品、画像編集からは visual のみを反映する。保存前の寸法・地図ID・参照・容量の検査に失敗した場合は元の作品を変更しない。単体版とWeb版は共通の編集画面を使う。

PCでは左右の編集パネルを折りたためる。狭い画面では地図の下で作品・地形・マスの各パネルを切り替える。制作画面の明暗設定はブラウザーに保存する。配布用HTMLと試し歩きはゲーム専用の配色を共有する。改名後も既存の作品・地図形式と保存キーを維持する。自動保存とプレイ記録はページのパスに依存する。

### 第6版の仲間・演出・アイテム

作品形式の version は1のまま。作品に任意の members（64人まで）と goods（512品まで）を持つ。ゲーム進行は party（加入順、隊列変更可）、trail（同行者の立ち位置と向き）、actors（移動した地図上の人物の元のマス・現在地・向き）を含む。キャラクターやアイテムのIDは表示名の変更で変えない。装備と魔法は従来の combat で扱う。

studio-party.mjs と studio-goods.mjs がデータ検査と操作、studio-records.mjs が編集を担当。studio-stage.mjs はイベントの移動と演出を記載順に事前計算し、通路や支払い条件が成立したときだけ結果を確定する。studio-director.mjs と studio-rehearsal.mjs は同じ時刻から位置を復元する。再生中は通常操作を止め、スキップしても加入・入手・移動は一度だけ成立する。途中の映像はセーブに含めない。

### 第4版の素材と配布

`studio-library.mjs` が台帳、矩形、アニメーション、モンスターの各版を索引化し、`studio-gallery.mjs` が素材選択と描画を担当する。識別子はコレクションIDとタイル名、または版名とモンスターID。プロジェクトの入力文字列を画像URLとして読み込まない。地図の `studioArt` に theme、ground、props、terrain、events、backdrop を持ち、heroArt、badge、frameSize は作品、敵と魔法の art は戦闘データに保持する。通行や能力と表示は分離する。未登録の参照は配布時にエラーにする。

`studio-post.mjs` が短編の初期データを作る。交換を有効にした人物は、依頼達成時にだけ品を渡す。story.points は短編内の演出と目的案内が使う地点を保持する。戦闘・移動・交換・検証は共通の処理を使う。

### データの保存先

| 項目 | 保存する内容 |
|---|---|
| `format`・`version` | `dq1editor-studio`・`1`。第9版はアプリの版数で、作品の形式番号は初版と同じ。 |
| `maps` | 統合地図v2の配列。地形、通行、仕掛け、画像レイヤー、出現表を含む。 |
| `notes` | 地図IDとセル番号に対応する会話、選択肢、依頼、強敵の参照、宝箱の装備。 |
| `images`・`routes` | 24×24ドットで編集した絵と地図ごとの検査区間。個別の絵が地形共通の絵より優先される。 |
| `adventure`（任意） | 選んだ達成条件・到着地点・戦い方・店や宿の利用可否・試行回数。試行中の状態と検証結果は含めない。 |
| `level`・`enemy`・`combat` | 初期レベル、基本の敵、追加の敵・装備・魔法・初期装備。初版で `combat` がない場合は読込時に補う。 |

会話は人物ごとに64場面、１場面６択まで。画面の場面１はデータ上の添字0、終了は `to = -1`。条件のフラグがない選択肢は常に表示され、条件付きの選択肢は該当フラグの取得後に表示される。孤立した場面の点検は選択肢の接続だけを調べ、フラグを取得できる順序までは判定しない。

### 戦闘と検証の計算

主人公は初期所持金10 Gと薬草１個で始まる。最大HPは24＋6×レベル、最大MPは6＋2×レベル。攻撃力は7＋2×レベル＋武器の上昇値、守備力はレベル＋防具の上昇値。次のレベルに必要な経験値は現在のレベル×12で、上限はレベル30。

通常攻撃は攻撃側の攻撃力から相手の守備力を引き、最低１ダメージ。攻撃魔法は威力に (100−魔法耐性)÷100 を掛け、小数点以下を切り捨てる。主人公が先攻し、敵が生き残ると反撃する。薬草と回復魔法には反撃がない。

地域別の候補は `gameplay.encounter_tables[地域名].entries` に持ち、各候補の `monster_id` と `weight` で敵を選ぶ。遭遇率はマス指定が地図の既定値より優先される。通常戦が有効で仕掛けのないマスに入ると、設定値÷255の確率で戦闘になる。強敵は未撃破の場合に戦闘となる。

| 機能 | 計算範囲 |
|---|---|
| 全地図の点検 | 開始地点から通行証の入手元や地図間の接続をたどり、戻り道、依頼品、参照切れを調べる。戦闘と所持金は考慮しない。 |
| 最短の道 | 同じ地図で上下左右の移動を１歩とする幅優先探索。最短候補が複数あるときは道・床や橋を優先する。 |
| 低消耗の道 | 地形ダメージと通常攻撃による戦闘の予想HP消費を加算し、ダイクストラ法で合計を最小化する。同値なら歩数を優先する。 |
| 戦闘込みで経路比較 | 求めた２経路を実際の移動・戦闘処理で試す。各試行番号の乱数の初期値をそろえ、成長や選択した戦術を反映する。地図移動や買い物は行わない。 |

### 冒険全体の攻略検証

[操作例](./studio.md#冒険全体の攻略検証)の探索と再試行は `src/studio-adventure.mjs` が担当する。依頼・宝箱・討伐は地図IDとセル番号で、フラグは名前で区別する。すべての目標が成立した状態で到着条件を満たし、生存し、戦闘や会話が終了しているときに成功とする。

探索は位置、HP・MP、所持金、レベル・経験値、装備、所持品、受け渡し・開封・討伐履歴、フラグ、会話中の場面、乱数状態を区別する。同じ場所でも、依頼品を渡した後や通行証を失った後は異なる状態になる。移動・選択・買い物・戦闘は試し歩きの処理を呼び出す。各仕掛け間の候補経路で手順を探索し、初期状態から再実行して達成を確認してから、同じ行程を別の乱数で試す。

標準では2,500状態の展開と128行程を上限とし、候補数・経路計算・試行処理にも上限がある。探索の打ち切りと手順の未発見を区別する。再試行が途中で上限に達したときは、完了した試行数を分母に明示する。

### 実装の所在

`src/studio.mjs` が画面と履歴、`studio-world.mjs` が作品の検査・接続・地図操作、`studio-logic.mjs` が分岐会話を扱う。`studio-play.mjs` と `studio-combat.mjs` の処理を `studio-analysis.mjs` の区間比較でも使う。地図と戦闘の描画は `studio-art.mjs` と `studio-battle-view.mjs`、見本は `studio-demo.mjs`、単体HTMLの組み立ては `studio-pack.mjs` が担当する。

## 従来画面の基準と履歴

以下は2026-09-05時点の主要実装・テスト基準の履歴です。当時のvisual専用map/cell出力はversion 1でした。現在は[編集用v2](./visual-document-v2.md)で保存し、v1も読み込めます。Track Cの現行仕様は[タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)を参照してください。

overall master確認基準（当時）:

```text
9cda49dfb94180c327fc1f98c45cdd48fc695a6c
```

Node tests workflow run #111 (`33963398550`) success。**116 tests / 116 pass / 0 fail**。

Track C runtime基準:

```text
0f959dc57a8054a36a87af0c42dd3d875ab15005  PR #37 merge
```

unified editor主要実装基準:

```text
PR #38 merge 9cda49dfb94180c327fc1f98c45cdd48fc695a6c
```

## 1. 全体構成

現在の主要UI:

素材管理の `assets.html` と5地域の表示見本 `minimum-maps.html` もあります。素材管理の現行仕様は第17節、配置見本の範囲は[最小構成](./minimum-region-maps-r001.md)を参照します。

| ファイル | 主目的 |
|---|---|
| `start.html` | 旧版の専用画面一覧と操作ガイド |
| `index.html` | 作品編集、試し歩き、戦闘と経路検証、単体HTMLの書き出し |
| `map.html` | gameplay / logical map編集 |
| `editor.html` | visual layer / pixel asset / monster asset編集 |
| `tileset.html` | tileset / map chip / atlas専用編集 |
| `unified-preview.html` | unified dataのread-only表示、migration/import plan確認 |

主要module:

- `src/unified-map.mjs`
- `src/unified-map-adapters.mjs`
- `src/unified-preview-model.mjs`
- `src/unified-preview.mjs`
- `src/cell-selection-channel.mjs`
- `src/unified-export-browser.mjs`
- `src/unified-import-preview.mjs`
- `src/unified-import-plan.mjs`
- `src/unified-gameplay-import.mjs`
- `src/unified-visual-import.mjs`
- `src/tileset-model.mjs`
- `src/tileset-validation.mjs`
- `src/tileset-legacy-adapter.mjs`
- `src/tileset-slicer.mjs`
- `src/tileset-packer.mjs`
- `src/tileset-atlas.mjs`
- `src/tileset-browser.mjs`
- `src/pixel-editor-core.mjs`
- `src/tileset-map-refs.mjs`

主要asset data:

- `assets/monsters/manifest.json`
- `assets/monsters/roster.json`
- `assets/monsters/reviews/review-2026-09-04.json`

`map.html` と `editor.html` はStudioの「地図詳細」「画像・レイヤー」で動作する。旧版を単独で開いた場合はファイルを使って引き継ぐ。

---

## 2. `map.html` — gameplay editor

### metadata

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

### gameplay cell

基本:

- `x`
- `y`
- `tile_id`
- `terrain`
- `passable`

任意:

- `encounter_zone`
- `encounter_rate`
- `damage_per_step`
- `event`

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

### event type

- npc
- chest
- sign
- door
- stairs / warp
- boss
- inn
- shop
- healer
- quest_flag

### tools

- paint
- rectangle
- start position
- picker

shortcut:

- `1`: paint
- `2`: rectangle
- `3`: start position
- `4`: picker

### validation / I/O

- Ajv 8
- JSON Schema draft 2020-12
- YAML import/export
- JSON import/export
- unified v2 JSON export
- unified preview handoff

### unified import apply

- unified/legacy gameplay → preview/plan → 明示Apply
- candidateをeditor schemaでvalidation後にatomic replace
- visual/editor stateを保持
- size mismatch / cross-domain / schema invalidをreject

`src/unified-gameplay-import.mjs` と `test/unified-gameplay-import*.test.mjs` で検証する。

---

## 3. `editor.html` — visual editor

### modes

- map
- cell
- image

### map settings

- cell resolution `n × n`: 4〜128
- cols / rows: 1〜64
- zoom
- bilinear
- background
- map grid
- cell grid

### layer scopes

#### CELL

各cell:

- `layers[]`
- `cellCurrentId`

#### TOOL

bake用一時layer。

### layer types

- raster
- grid
- text

概念的record:

```text
id
type
scope
cx/cy
name
visible
opacity
blendMode
canvas/ctx
affine
filters
filterCache
text
```

### current layer

- `cell.cellCurrentId`
- `toolCurrentId`
- `globalCurrent = { scope, id }`

### affine

- translation
- scale
- rotation
- shear X/Y
- mirror X/Y
- center pivot
- gizmo

runtime matrix:

```text
a,b,c,d,e,f
```

### filters

- grayscale
- binarize
- erosion
- dilation
- gaussian

filter cacheはruntime cacheで、永続データではない。

### opacity / blend

- opacity 0〜1
- Canvas 2D composite operation
- default `source-over`

### bake

- selected TOOL → CELL bake
- selected TOOL → bake + source delete
- visible TOOL all bake
- alpha respect

### text

最低限:

- string
- font
- color

text typeをrasterへ暗黙flattenしない。

---

## 4. image mode

### input

- PNG
- JPEG
- WebP
- file input
- drag & drop
- `webkitdirectory`
- thumbnail asset list
- 最大500asset

### pixelation

- output width/height
- aspect lock
- nearest
- bilinear
- simple quantization
- median cut
- custom palette nearest mapping
- 4/8/16/32/64/256 colors
- Floyd–Steinberg
- alpha handling

### editing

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
- rotate ±90°
- exact RGB replace
- matching color → transparent
- Undo/Redo

### palette

- extracted palette
- custom palette
- add/edit/remove
- current imageから抽出

### output

- PNG
- image JSON

### layer transfer

- image → current CELL raster
- image → TOOL raster

image workspaceはlayer transfer後も保持する。

---

## 5. Monsters repository browser

`editor.html` image modeにリポジトリ内monster browserがある。

source:

```text
assets/monsters/manifest.json
```

現在のsource切替:

- `現在採用版` = `approved_path`
- `作業版 generated` = `path`
- `640版` = `assets/monsters/large/640/<id>.png`

機能:

- name / ID / tag検索
- family / status filter
- thumbnail
- source/revision表示
- working/approved PNGのバイト比較
- `working≠approved` / `working=approved` 表示
- changed-only filter
- diff summary
- Review queueの「次の変更あり」
- selected sourceをimage modeへ読込

`source_kind` は `approved` / `working` / `large640`。

---

## 6. monster approval / revision

現在の正式状態:

```text
approved 40 / 40
rejected  0 / 40
current revision r001 × 40
r002+ 0
large/640 40 / 40
```

asset層:

```text
generated/<batch>/<id>.png = working source
approved/<id>.png          = current accepted
revisions/rNNN/<id>.png    = immutable accepted snapshot
large/640/<id>.png         = current approved派生640版
```

差し替えは `scripts/monster-revision.mjs` の status / plan / approveで管理し、ユーザー明示採用なしにrevisionを進めない。

---

## 7. Monster Review queue

review decisionとmanifest approvalは別。

現在のbrowser review stateはv2でworking画像fingerprintへ紐づく。

- working画像変更後の旧判定はstaleとして保持
- stale判定はUI上未判定扱い
- 再レビュー時に旧判定をhistoryへ退避
- review JSON exportはv2
- importはv1/v2両対応
- approved済み個体もworking版を再レビュー可能

2026-09-04一次レビュー時のcandidate/hold記録は品質評価履歴であり、現在の正式採用状態を表さない。全40体はユーザー判断で正式採用済み。

---

## 8. monster PNG / approved set validation

monster testsはPNG signature/IHDRだけでなくIDAT zlib展開まで確認する。approved setについては current approved と current revision snapshot の一致、40体全採用、revision path整合等も検証する。

---

## 9. legacy visual map/cell I/O

現行 `editor.html` は[編集用v2](./visual-document-v2.md)で保存します。以下は現在も読み込める旧version 1形式です。

### map v1

```text
version: 1
n
cols
rows
backgroundColor
showGrid
showCellGrid
cells[] = composite PNG
```

### cell v1

```text
version: 1
n
cx
cy
data = composite PNG
```

この形式からは元のCELL layer stackを復元できない。

失われる代表例:

- layer type/order/name
- visible
- opacity
- blend
- affine
- filters
- text metadata
- individual raster/grid content
- `cellCurrentId`

---

## 10. unified map v2

format:

```text
format: dq1editor-map
version: 2
```

概念:

```text
Map
 ├─ metadata
 ├─ size
 ├─ gameplay
 ├─ cells[]
 └─ visual
     ├─ cell_resolution
     ├─ background
     └─ cells[]
         ├─ baked
         └─ layers[]
```

root `cells[]` はgameplay semantics。

`visual.cells[]` はvisual state。

互いから暗黙推測しない。

---

## 11. unified forward adapter

`src/unified-map-adapters.mjs`:

- `adaptGameplayEditorState`
- `adaptVisualEditorState`
- combine

visualで保持:

- baked
- raster/grid/text
- id
- visible
- opacity
- blend
- affine
- filters
- raster/grid content
- text string/font/color

DOM依存を避けるためCanvas serializationはcallback注入。

---

## 12. unified preview / import / apply

`unified-preview.html` はread-only。

`src/unified-import-preview.mjs`:

- v2 / legacy gameplay / legacy visual / unknown
- version / size / migration changes / defaults / information loss / validation error

`src/unified-import-plan.mjs`:

- gameplay / visual target
- replace/preserve
- decode operations
- warnings / rejection reasons
- size mismatch / cross-domain legacy reject

actual apply:

- `src/unified-gameplay-import.mjs`: gameplay plan→candidate→validation→detached state
- `map.html`: 明示Apply、atomic map assignment、visual/editor state保持
- `src/unified-visual-import.mjs`: visual plan→async PNG decode→detached candidate
- `editor.html`: 明示Apply、CELL runtime reconstruction、rollback、gameplay保持

**gameplay/visual actual applyは両方実装済み。** visual専用map/cell JSON v2による非破壊保存も実装済みです。

---

## 13. browser integration

### unified export

`map.html` / `editor.html` からunified JSON download可能。

### explicit import apply

- gameplay: `gameplayUnifiedImportFile` → preview/plan → `applyGameplayUnifiedImport`
- visual: `visualUnifiedImportFile` → plan → `visualUnifiedImportApply`
- file selection/previewだけではstateを変更しない
- rejection/decode/validation failure時はpartial mutationを残さない

### preview handoff

`src/unified-export-browser.mjs`: same-origin storage → preview open → one-shot consume → cleanup。

### current-cell sync

`BroadcastChannel`で3画面の `x/y` のみ同期。map data/layers/current layer/tool/Undoは同期しない。

---

## 14. tests

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

PR #38 merge後 Node tests workflow run #111 (`33963398550`) success。**116/116 pass**。

主要unified apply tests:

- `unified-gameplay-import.test.mjs`
- `unified-gameplay-import-browser.test.mjs`
- `unified-visual-import.test.mjs`
- `unified-visual-import-browser.test.mjs`

主要tileset tests:

- model / validation / legacy adapter / slicer / packer / atlas
- pixel-editor-core / browser static / manifest consumer / map refs
- io / animation / autotile

ChromiumでStudio、従来の編集操作、素材管理、画像データの保存と復元を検証する。[直近の検証結果](./project-status.md#最新の検証)を参照。

---

## 15. 未実装 / 次段階

Studioと従来画面の未対応範囲は[TODO](./TODO.md)に記載する。

### Track A直近

[visual専用の保存・復元](./visual-document-v2.md)は実装済みです。[統合JSONの編集と再書き出し](./unified-editor-design.md#統合jsonの編集と再書き出し)を実装しました。旧形式入力とファイル切替のブラウザ試験を追加しました。旧画像JSONの平坦配列・二次元配列・空セルを同じように読み込めます。透明セルを除外する切り出しも実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠への移動・複製・空白追加も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。次は選択タイルの整列・均等配置です。

### Track B直近

基盤は完成済み。実際にworking差し替え指示が来た個体だけ次revisionへ進める。r002+採用後は640派生版を再ビルドする。

### Track C直近

空白追加・複製・画像の切り出しは、Manifestに記録した最終発行IDの続きから採番します。削除は明示選択された全マップで参照が0件のときだけ可能です。アトラスではドラッグ移動、寸法変更、行・列の追加に対応しました。 [完全に透明なセルの除外](./tileset-atlas-editor-spec.md#透明セルの除外)も切り出し時に選べます。 [隣接タイルの継ぎ目プレビュー](./tileset-atlas-editor-spec.md#隣接タイルの継ぎ目プレビュー)では周囲8方向を指定できます。 [アトラスの空き枠](./tileset-atlas-editor-spec.md#アトラスの空き枠)を選んだ配置にも対応しました。 [複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)ではドラッグ・移動量指定・空き枠への配置を使えます。 [タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)に保存形式と参照確認の範囲を記載します。

---

## 16. Track C — tileset / map chip / atlas editor

状態: **C0〜C7とタイルID・削除・アトラスの追加要件を実装済み。**

PR #34 — C0: model / validation / legacy adapter。

PR #35 — C1: slicer / deterministic row-major packing / atlas rect core。

PR #36 — C2/C3/C4 baseline: `tileset.html` / pixel editor / manifest consumer。

PR #37 — C5/C6/C7主要機能:

- `packCompact()` / power-of-two
- map usage count
- duplicate / tile PNG export / multi-select arrangement
- usage情報がある場合のreferenced delete拒否
- deterministic ZIP bundle
- animation validation / CRUD / frame resolution
- explicit bitmask-4 autotile rules / gameplay brush

重要不変条件:

- tile IDとatlas rectは分離
- reorder / move / repack / compactでtile IDを変更しない
- legacy row-major互換を維持
- gameplay semanticsをvisual tileから推測しない
- deleted IDを自動再利用しない

空白追加・複製・画像の切り出しは、Manifestに記録した最終発行IDの続きから採番します。削除は明示選択された全マップで参照が0件のときだけ可能です。アトラスではドラッグ移動、寸法変更、行・列の追加に対応しました。

仕様: `doc/tileset-atlas-editor-spec.md`
Codex工程指示: `doc/codex-track-c-instructions.md`
### 16.1 PR #34〜#37の機能履歴

以下はPR #34〜#37時点の機能履歴です。

PR #34 — C0:

- `dq1editor-tileset` version 1 manifest model
- stable logical tile ID
- manifest validation / parse / serialize
- duplicate ID / overlap / bounds validation
- legacy fixed-grid row-major adapter

PR #35 — C1:

- `sliceImageGrid()`
- `assignSliceIds()`
- `packRowMajor()`
- `moveTileRect()`
- `swapTileRects()`
- `applyAtlasLayout()`
- `buildAtlasPixels()`

PR #36 — C2/C3/C4 baseline:

- `tileset.html`
- `src/tileset-browser.mjs`
- `src/pixel-editor-core.mjs`
- `src/tileset-map-refs.mjs`
- manifest+atlas import/export
- slicer UI
- atlas preview / coordinate move / swap / row-major repack
- chip editor / history / selection / copy-paste / 3×3 repeat
- `map.html` legacy/manifest dual consumer
- stable ID → rect rendering

PR #37 — C5/C6/C7主要機能:

- `packCompact()` / power-of-two option
- map usage count
- tile duplicate / individual chip export / multi-select arrangement
- usage情報がある場合のreferenced delete拒否
- `src/tileset-io.mjs`: deterministic stored ZIP + tileset bundle
- `src/tileset-animation.mjs`: animation validation / CRUD / frame resolution
- `src/tileset-autotile.mjs`: explicit bitmask-4 rules / affected-neighbor brush
- `map.html`: animation frame rendering / explicit autotile brush
- manifest validationへanimation/autotile検証統合

重要不変条件:

- tile IDとatlas rectは分離
- reorder / move / repack / compactでtile IDを変更しない
- legacy row-major変換時は既存tile IDを維持
- gameplay semanticsをvisual tileから推測しない
- deleted IDを自動再利用しない

現時点の仕様gap:

`map.html` はlegacy grid PNG consumerとmanifest tileset consumerの両方に対応する。manifest modeはlogical tile IDをrectへ解決し、missing referenceを警告する。

C2 UI、C3 pixel editor、C4 index consumerまで完了。

C5はcompact packing、power-of-two option、map usage count、usage情報で参照が判明した場合のdelete拒否、duplicate、individual chip export、multi-select rect arrangement、ZIP/source bundleまで完了。C6はanimation validation、編集、preview、gameplay renderingまで完了。C7はexplicit bitmask-4 rule編集とgameplay autotile brushまで完了。

仕様: `doc/tileset-atlas-editor-spec.md`
Codex工程指示: `doc/codex-track-c-instructions.md`


## 17. 素材管理 — PR #106反映後

`assets.html` はcatalog・Manifest・Atlas・原稿・配置見本を読み、素材検索、PNG保存、編集への受け渡し、アニメーション、ブラウザー内の個人メモを提供します。[王](./king-generated-r001.md)と[姫](./princess-generated-r001.md)、主人公の[待機](./hero-idle-generated-r001.md)と[道具使用](./hero-item-use-generated-r001.md)の4方向・両寸法を含む登録数は108コレクション（tileset 107、monsters 1）です。固定100件上限を撤廃し、セット名/ID検索、種類絞り込み、25件ページ切替、選択中セットへの復帰に対応します。

検索・ページ移動では現在の素材や未保存メモを切り替えず、実際のセット選択時に確認します。画像は選択セットだけを読み込み、既存のJSON読込上限8MiBとID・パス検査を維持します。1,001件ブラウザfixtureと10,001件モデルを検証済みです。詳細は[素材管理](./asset-library.md)と[件数制限解消](./asset-library-capacity.md)を参照します。
