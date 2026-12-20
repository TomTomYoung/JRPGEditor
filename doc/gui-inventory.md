# 現行GUI分類・操作対象インベントリ

2026年12月20日更新（JST）

[Studioの操作対象](#studio-の操作対象)を追加した。2026年9月13日に調査した従来５画面は `index.html` / `editor.html` / `tileset.html` / `assets.html` / `unified-preview.html`。

## 1. 目的と読み方

GUI改善前の基準資料として、画面のコンテナ階層、主要部品、読み書きするstate、操作対象、影響範囲、feedback、危険操作を記録する。本書は現状調査のみで、GUIの名称や挙動は変更しない。

分類語:

- **画面**: 独立HTMLページ。
- **領域**: header / sidebar / main / inspectorなど最上位コンテナ。
- **パネル**: 同じ目的の表示・操作をまとめるコンテナ。
- **操作グループ**: 同じ対象へ作用するbutton / input群。
- **編集領域**: pointer操作で内容を変更するCanvas。
- **一覧**: tile、asset、layerなどの集合表示。
- **一時表示**: preview、selection、再生中frameなど永続stateでない表示。
- **feedback**: 成否、dirty、件数、進捗、validation errorなど。

## 2. 操作対象の境界

| 対象 | 意味 | 混同してはいけない対象 |
|---|---|---|
| MAP | gameplay map metadata、全座標のcell、開始位置 | visual MAP画像、単一CELL |
| CELL | gameplayの選択座標にあるterrain / passable / event等 | CELL LAYER |
| CELL LAYER | `editor.html`の選択セル内visual layer stack | gameplay CELL、TOOL LAYER |
| TOOL LAYER | map全体に重ねるvisual作業layer | CELL LAYER、確定済みmap raster |
| IMAGE | image workspaceの単一pixel画像、palette、selection | CELL / MAP |
| TILE | stable logical tile IDと1 chipのpixel / metadata | atlas内の物理位置 |
| TILESET | tile集合、animations、autotiles、manifest | Atlas画像だけ |
| ATLAS | tile rectを配置した物理PNG | stable tile ID |
| ASSET | repository catalogue内のmonster / tile等と個人review | editor state、正式approval |
| UNIFIED DATA | gameplayとvisualを明示的に分離したversion 2 document | import先editorのruntime state |

`tile_id = logical reference`、`atlas rect = physical location`、`terrain/passable/event = gameplay semantics`として扱う。Studioで地形ブラシを使う場合は「通行・ダメージも設定」の選択により、通行可否とダメージも同時に設定できる。

---

## Studio の操作対象

[Studio](../studio.html)の編集モードと試し歩きは同じ画面を使う。見本を使った操作例は[Studioの使い方](./studio.md)にある。従来画面の操作は第3節以降を参照。

| 領域・主な要素 | 操作対象 | 反映・取り消しの範囲 |
|---|---|---|
| 上部 `#files` の「作品・入出力」「保存」「ゲーム出力」 | 作品全体または現在の地図 | 「保存」は作品JSON、「ゲーム出力」は遊ぶためのHTML。地図１枚は「作品・入出力」から書き出す。 |
| 「戦闘データ」`#combatBook` | 作品共通の敵・装備・魔法と、表示中の地図の出現表 | 「戦闘データを反映」でまとめて確定し、中断中の試し歩きを終了する。閉じるだけなら下書きを破棄する。 |
| 左側 `#maps`・`#overview`・`#link` | 表示地図、接続先、出入口 | 地図の切替で作品の開始地図は変わらない。「２地点をつなぐ」は両端に出入口を設置する。 |
| 中央 `#tools`・`#map` | 選択したマスまたは囲んだ範囲 | 地形、建築、出現地域、開始位置を道具ごとに変更。ドラッグ１回分をまとめて取り消せる。 |
| 下部 `#layers`・`#notice` | 表示と結果の案内 | 危険度や経路の表示切替は地図の数値を変えない。 |
| 右側 `#tabs`・`#panel` | 検証、選択マス、仕掛け一覧、地図と作品の設定 | 「マス」「設定」は反映または取消。経路比較での装備変更は試行条件に限られる。 |
| 「試し歩き」`#play`・`#game`・`#battleStage` | プレイヤー、戦闘、会話、所持品 | 「ひとつ前の操作に戻る」はプレイ中の状態を戻す。作品編集の取り消しとは履歴が独立している。 |

編集の自動保存はブラウザーとパスに依存する。別の端末や場所での再開には作品JSONを渡す。試し歩きの中断状態は再読込で消える。

## 3. `index.html` — gameplayマップ編集

### 3.1 画面目的と階層

```text
画面: DQ1 マップエディタ
├─ header: file/import/export/new-map操作 + validation status
└─ main
   ├─ 左section「タイル & ツール」: TILESET選択とMAP描画tool
   ├─ 中央section「マップ」: MAP表示・pointer編集
   └─ 右section「プロパティ」
      ├─ panel「マップ情報」: MAP metadata
      ├─ panel「セル情報（選択中）」: CELL semantics/event
      └─ validation操作・error表示
```

主要stateはinline scriptの`state.map`、`state.tileset`、`state.ui`、`state.validators`。`state.map.cells`はgameplay CELLで、visual layerを持たない。

### 3.2 header

| 表示名 / DOM ID | 分類 | 対象 | 読み書き・影響 | feedback / 注意 |
|---|---|---|---|---|
| タイルセット画像読み込み `#tilesetInput` | file操作 | TILESET（legacy grid） | image、object URL、tile size、modeを置換 | Canvas更新。Manifest modeから暗黙にlegacyへ切替 |
| Manifest読込 `#tilesetManifestInput` | file操作 | TILESET | manifest、stable ID index、animation/autotile resolverを置換 | `alert`または`#tilesetModeStatus` |
| Manifest Atlas読込 `#tilesetAtlasInput` | file操作 | ATLAS | 現Manifestに対応するimageを置換 | Manifest先行必須、寸法不一致は`alert` |
| マップ読み込み `#mapInput` | file操作 | MAP | YAML/JSONをschema検証後に`state.map`へ置換 | `#validateStatus`、`#errors`。既存MAPを置換するが確認dialogなし |
| デフォルトマップ読込 `#loadDefaultMapBtn` | button | MAP + TILESET + ATLAS | repositoryの3素材を全検証後に一括置換 | buttonに読込中表示、失敗はvalidation欄。明示操作のみ |
| YAML/JSON書き出し `#exportYamlBtn` / `#exportJsonBtn` | export | MAP | formをMAPへ同期しschema検証後download | validation欄。書出前同期がMAPを変更し得る |
| 統合JSON書き出し `#exportUnifiedJsonBtn` | export | UNIFIED DATA | gameplay adapter snapshotをdownload | 失敗は`alert` |
| 統合プレビューへ送る `#previewUnifiedBtn` | navigation/export | UNIFIED DATA | session handoff後preview windowを開く | popup失敗は`alert` |
| 新規マップ `#newMapBtn` | 広範囲操作 | MAP | metadataと全CELLを初期化 | danger styleのみ。未保存確認なし |
| `#validateStatus` | feedback | MAP/CELL | 未検証・検証OK・検証エラー | 色と文字を併用 |

### 3.3 タイル & ツール

| パネル / 操作グループ | 主要DOM ID | 対象 | state / 影響 |
|---|---|---|---|
| legacy tile設定 | `#tileSize`, `#tilesPerRow` | TILESET | legacy grid寸法。Manifest時はtile size disabled |
| tile preview編集領域 | `#tilesetCanvas`, `#currentTileId` | TILE | click位置からcurrent tile IDを選択。画像自体は編集しない |
| Manifest状態・検索・一覧 | `#tilesetModeStatus`, `#manifestTileSearch`, `#manifestTileGroup`, `#manifestTileList` | TILESET / TILE | filterは表示だけ、list buttonはcurrent tileを変更 |
| gameplay unified import | `#gameplayUnifiedImportFile`, `#gameplayUnifiedImportSummary`, `#applyGameplayUnifiedImport` | UNIFIED DATA → MAP | file選択はplanだけ。明示適用でMAP metadata/gameplay/cellsをatomic置換 |
| 描画tool | `#toolPaint`, `#toolRect`, `#toolStartPos`, `#toolPicker`, `#toolAutotile`, `#autotileBrush` | MAP/CELL | tool modeまたはbrush選択。Canvas pointer時にCELL群/開始位置/current tileを変更 |

選択中tileは`#currentTileId`、Manifest利用可否と参照エラーは`#tilesetModeStatus`に出る。active toolはprimary styleのみで、画面上部には現在対象の文字表示がない。

### 3.4 マップ編集領域

| DOM ID | 分類 | 表示対象 | 操作と影響 |
|---|---|---|---|
| `#mapWidth`, `#mapHeight` | input | MAP size | 値はstate sizeへ反映するが既存CELL配列をresizeしないため不整合を作り得る |
| `#zoom`, `#showGrid` | view設定 | MAP表示 | runtime UIのみ |
| `#mapCanvas` | 編集領域 | MAP + start position | paint/autotile/rectangleはCELL、startはMAP開始位置、pickerはcurrent tileを変更 |
| `#startPosLabel` | 表示 | MAP | 現在の開始座標・向き |

pointer hoverでも`state.ui.selectedCell`と右パネルが更新される。つまり「選択」は固定clickだけでなくhoverにより暗黙に移動する。

### 3.5 プロパティとfeedback

| 操作グループ | DOM ID | 対象 | 影響 |
|---|---|---|---|
| MAP metadata | `#map_id`, `#map_name`, `#map_type`, `#tilesetPath`, `#bgm_id` | MAP | change時またはexport前にstateへ同期 |
| encounter | `#encounter_enabled`, `#default_encounter_rate`, `#encounter_tables` | MAP | JSON textarea不正時は同期を黙って保留し、明確なinline feedbackなし |
| start position | `#start_x`, `#start_y`, `#start_facing` | MAP | MAP開始位置 |
| 選択座標 | `#cell_x`, `#cell_y` | CELL | read-only相当（disabled） |
| CELL semantics | `#cell_tile_id`, `#cell_terrain`, `#cell_passable`, `#cell_encounter_zone`, `#cell_encounter_rate`, `#cell_damage_per_step` | CELL | `#applyCellBtn`までbuffer。適用で選択CELLのみ変更 |
| event | `#cell_event_type`, `#eventFields`, `#clearCellEventBtn` | CELL | event fieldを動的構築。clearは選択CELL eventを即時削除するが確認なし |
| validation | `#validateBtn`, `#validateStatus`, `#errors` | MAP | schema結果を文字・色・detailsで表示 |

### 3.6 不明確・危険な箇所

- `#mapWidth` / `#mapHeight`は「表示寸法変更」に見えるがCELL配列を再構築せず、操作対象と結果が一致しにくい。
- `#newMapBtn`、`#mapInput`、`#loadDefaultMapBtn`は全MAP置換だが未保存確認がない。
- `#tilesetInput`と`#tilesetManifestInput`はいずれも「タイルセット読込」系だがlegacy/Manifestという異なるmodeを切り替える。
- `#applyCellBtn`は対象がCELLと読める一方、hoverで対象CELLが動くため適用直前の対象を見失いやすい。
- `#clearCellEventBtn`は即時変更、`#applyCellBtn`は明示適用で、同一panel内のcommit timingが統一されていない。
- 改善は「現在: MAP / CELL(x,y) / tool / tile ID」の常時文字表示、全置換前confirmation、size変更のresize semantics明示なら構造を保ったまま可能。hover選択と編集対象の分離はevent設計変更が必要。

---

## 4. `editor.html` — visual layer / image編集

### 4.1 画面目的と階層

```text
画面: visual editor
├─ header: 「マップ基礎キャンバス ← 全レイヤー合成」status
├─ left aside
│  ├─ IMAGE素材・monster/review
│  ├─ IMAGE変換・pixel編集・selection・export
│  ├─ MAP/CELL寸法・brush
│  ├─ CELL LAYER stack
│  ├─ TOOL LAYER stack / bake
│  ├─ layer affine/filter
│  └─ MAP/CELL/unified import-export
└─ main
   ├─ view toolbar: zoom + layer edit target + image mode
   └─ Canvas stack: `#view`, `#imageCanvas`
```

この画面には少なくともMAP visual、CELL LAYER、TOOL LAYER、IMAGE workspaceの4対象が同居する。mode buttonとlayer panelが操作対象を切り替えるため、名称だけで対象を判断しない。

### 4.2 IMAGE素材・monster・review

| 操作グループ | 主要DOM ID | 対象 | state / 影響 / feedback |
|---|---|---|---|
| source image | `#imageSourceFile`, `#imageAssetDirectory`, `#imageAssetClear`, asset list | IMAGE / ASSET | workspace sourceまたはlocal asset一覧。clearは一覧のみ |
| monster repository | `#monsterRepoReload`, `#monsterRepoSearch`, `#monsterRepoFamily`, `#monsterRepoStatus`, `#monsterRepoSource`, `#monsterRepoChangedOnly` | ASSET | manifest再取得、filter、approved/working/large640 source選択 |
| repository feedback | monster list/status elements | ASSET | source、差分、読み込み結果。repository素材を開くとIMAGE targetも切替 |
| review queue | `#monsterReviewPrev`, `#monsterReviewNext`, `#monsterReviewNextUnreviewed`, `#monsterReviewNextChanged`, `#monsterReviewProgress` | ASSET review | current review targetを移動。IMAGE表示対象も連動し得る |
| review decision | `#monsterReviewCandidate`, `#monsterReviewNeedsEdit`, `#monsterReviewHold`, `#monsterReviewClear`, `#monsterReviewNote` | 個人review | 正式approvalではないreview stateを変更 |
| review I/O | `#monsterReviewExport`, `#monsterReviewImportFile` | review集合 | JSON download/import。importは複数reviewを置換し得る |

### 4.3 IMAGE workspace

| 操作グループ | DOM ID | 対象 | 影響範囲 |
|---|---|---|---|
| resize/pixelate | `#imageWidth`, `#imageHeight`, `#imageKeepAspect`, `#imageSampling`, `#imageColors`, `#imageQuantization`, `#imageKeepAlpha`, `#imageDither`, `#imagePixelate` | IMAGE全体 | resize/quantizeにより全pixelを置換。Undo対象 |
| palette | `#imageCustomColor`, `#imagePaletteAdd`, `#imagePaletteEdit`, `#imagePaletteRemove`, `#imagePaletteExtract` | IMAGE palette | palette集合。一部は画像pixelを直接変更しない |
| pixel tools | `#imageTool`, `#imageColor`, `#imageUndo`, `#imageRedo`, `#imageZoom`, `#imageGrid`, `#imageGridColor` | IMAGE | active tool/history/view |
| selection | `#imageCopy`, `#imagePaste`, `#imageSelectionCancel` | IMAGE selection | selection bufferまたは選択pixel範囲 |
| transforms | `#imageFlipH`, `#imageFlipV`, `#imageRotateCW`, `#imageRotateCCW` | selectionまたはIMAGE | selection有無で対象が変わり得る |
| color replace | `#imageReplaceFrom`, `#imageReplaceTo`, `#imageReplaceColor`, `#imageMakeTransparent` | IMAGE | 一致pixel全体を広範囲変更 |
| send | `#imageToCell`, `#imageToTool` | IMAGE → CELL LAYER / TOOL LAYER | コピー先を名称で区別。workspace自体は保持 |
| image I/O | `#imagePngExport`, `#imageJsonExport`, `#imageJsonImport`, `#imageJsonBox` | IMAGE | JSON importはworkspaceを置換 |
| monster approval export | `#monsterEditTarget`, `#monsterApprovedPngExport`, `#monsterApprovedManifestExport` | ASSET候補 | file downloadのみでrepositoryを直接更新しない |
| `#imageCanvas` | 編集領域 | IMAGE | image mode時のpointer編集とselection表示 |

### 4.4 MAP / CELL LAYER / TOOL LAYER

| パネル | 主要DOM ID | 対象 | 影響 |
|---|---|---|---|
| map base settings | `#cols`, `#rows`, `#scale`, `#rebuild`, `#backgroundColor`, `#showCellGrid` | MAP visual | `#rebuild`はMAP grid/cellsを再生成する広範囲操作 |
| drawing tool | `#tool`, `#brush`, `#color` | 現在のlayer target | CELL/TOOLどちらへ描くかは別mode状態に依存 |
| CELL layer add | `#cellAddRaster`, `#cellAddGrid`, `#cellAddText` | CELL LAYER stack | 選択CELLへlayer追加 |
| CELL layer order/delete | cell layer list、`#cellLayerUp`, `#cellLayerDown`, `#cellRemoveLayer`, `#cellClearLayer` | 選択CELLのcurrent layer | order変更、layer削除、内容消去 |
| TOOL target | `#toolLayerEditButton` | TOOL LAYER | drawing/edit targetをTOOL側へ切替 |
| TOOL layer add | `#bakeAddRaster`, `#bakeAddGrid`, `#bakeAddText` | TOOL LAYER stack | map-wide作業layer追加 |
| TOOL layer order/delete | bake layer list、`#bakeLayerUp`, `#bakeLayerDown`, `#bakeRemoveLayer`, `#bakeClearLayer` | current TOOL LAYER | order変更、削除、消去 |
| bake | `#bakeLayerNonDestructive`, `#bakeLayerAndRemove`, `#bakeAllVisible` | TOOL LAYER → MAP/CELL visual | 複数CELLへ焼き付け。AndRemoveはsource layerも削除 |
| clear | `#clearMap` | MAP visual全体 | 「破壊」と明記した全消去 |
| text | `#charText`, character/font inputs, `#charColor` | current text/grid layer | 選択layerの描画内容 |
| affine | `#tx`, `#ty`, `#sx`, `#sy`, `#rot`, `#kx`, `#ky`, `#mirrorX`, `#mirrorY`, `#applyAffine` | current layer | current layer metadata/transformを置換 |
| filter | filter inputs/list、`#filterAddType`, `#filterAdd` | current layer | current layer filter chain |
| `#view` | 編集領域 | MAP合成表示 + active layer | active CELL/TOOL modeに従いpointer編集 |

### 4.5 MAP / CELL / unified I/O

| 操作 | DOM ID | 対象 | 影響 / safety |
|---|---|---|---|
| map image export/import | `#mapImageExport`, `#mapImageFile` | MAP visual raster | importはMAP visualを広範囲置換し得る |
| map JSON export/import | `#mapJsonExport`, `#mapJsonImport`, map JSON textarea | MAP visual | legacy map DTO。importはMAP/CELL layers置換 |
| visual unified export/preview | `#visualUnifiedJsonExport`, `#visualUnifiedPreview` | UNIFIED DATA | export/handoffのみ |
| visual unified import | `#visualUnifiedImportFile`, summary、`#visualUnifiedImportApply` | UNIFIED DATA → visual MAP | file選択はplan/preview、明示Applyでatomic適用 |
| cell image export/import | `#cellImageExport`, `#cellImageFile` | 選択CELL visual | 単一CELL rasterを出入 |
| cell JSON export/import | `#cellJsonExport`, `#cellJsonImport`, cell JSON textarea | 選択CELL LAYER stack | 選択CELLのみ置換 |
| view mode | `#zoomOut`, zoom slider, `#zoomIn`, layer-mode buttons, `#modeImageBtn` | view / edit target | 表示zoom、CELL/TOOL/IMAGE modeを切替 |

### 4.6 選択・feedback・危険箇所

- 選択中CELLはviewのcell highlight、CELL panel、座標表示で示される。current layerは各layer listで示される。IMAGE targetは`#monsterEditTarget`などに出るが、全対象をまとめた常設表示はない。
- mode切替buttonはactive style/`aria-pressed`相当の視覚状態を持つが、「以後のpointer操作がどのlayerを変えるか」を一文で示す場所がない。
- status、monster progress、review state、unified import summaryなどfeedbackが各panelへ分散する。
- `#imageFlipH`等はselection有無で作用範囲が変わるためラベルだけでは範囲不明。
- `#cellRemoveLayer`と`#bakeRemoveLayer`は別対象だが同じ「削除」。panel文脈を見失うと危険。
- `#bakeLayerAndRemove`、`#bakeAllVisible`、`#clearMap`、map/cell JSON import、image JSON importは不可逆または広範囲。Undo可否・変更セル数を実行前に一貫して示していない。
- 現構造のまま、headerへ「編集対象: IMAGE / CELL(x,y)/layer / TOOL/layer」を常設し、buttonを「CELL layer削除」「TOOL layer削除」のように変更できる。modeとtargetの完全分離、共通transaction/confirmation導入は構造変更を要する。

---

## 5. `tileset.html` — TILESET / ATLAS編集

### 5.1 階層

```text
header: title / editor navigation / `#dirtyState`
main.layout
├─ section「Tile Library」: TILE一覧/filter
├─ section「Atlas」
│  ├─ ATLAS配置・packing
│  ├─ TILE pixel editor
│  └─ image slicer
└─ section.properties
   ├─ Files
   ├─ selected TILE properties
   ├─ Animations
   └─ Autotiles
```

### 5.2 主要パネル

| パネル | DOM ID | 対象 | state / 影響 |
|---|---|---|---|
| navigation/status | nav、`#dirtyState` | TILESET editor | 他画面を別tabで開く。clean/dirtyを文字表示 |
| Tile Library | `#tileSearch`, `#tileGroup`, tile list | TILE集合 / selected TILE | filterは表示のみ、item clickでselection変更 |
| Atlas view | `#atlasZoom`, `#atlasCanvas` | ATLAS | zoomはview、Canvas clickは物理slot/TILE選択 |
| row-major packing | `#packColumns`, `#repackBtn` | ATLAS全配置 | rectを全再配置するがstable IDは維持 |
| swap/arrange | `#swapBtn`, `#arrangeSelected` | selected TILE rect | 2 tile swapまたは選択位置へ移動 |
| compact | `#compactMaxWidth`, `#compactPowerOfTwo`, `#compactBtn` | ATLAS全配置 | atlas寸法/全rectを変更 |
| chip editor | `#chipTool`, `#chipColor`, `#chipZoom`, `#chipCanvas`, `#chipRepeatCanvas`, `#chipPoint` | selected TILE pixels | edit historyはchip単位。repeat Canvasは一時preview |
| chip history/transform | `#chipUndo`, `#chipRedo`, `#chipFlipH`, `#chipFlipV`, `#chipRotateCW`, `#chipTransparent`, `#chipCopy`, `#chipPaste`, `#chipSelectionCancel` | TILE / selection | selection有無で範囲が変わる操作を含む |
| slicer | `#sliceFile`, `#sliceW`, `#sliceH`, offsets/margin/spacing/rows/columns、`#sliceCanvas` | source image / candidate slices | preview selectionは一時state |
| slice import | `#selectAllSlices`, `#importSlices` | candidates → TILESET + ATLAS | 複数TILE追加、ID allocation、atlas変更 |

### 5.3 Files / Properties / definitions

| 操作グループ | DOM ID | 対象 | 影響 / safety |
|---|---|---|---|
| files import | `#manifestFile`, `#atlasFile` | TILESET / ATLAS | 別々に読み込むため一時不整合があり得る。validation/statusでfeedback |
| files export | `#exportManifest`, `#exportAtlas`, `#exportBundle` | TILESET / ATLAS | downloadのみ |
| usage refs | `#usageMapFile` | reference safety state | MAP参照を読み込みdelete可否を決定。未読込時はunknown |
| selected properties | `#tileId`, `#tileName`, `#tileTags`, `#tileGroupEdit`, `#rectX`, `#rectY`, `#rectDisplay`, `#applyProperties` | selected TILE | IDはread-only。metadata/physical rectを明示Apply |
| tile actions | `#duplicateTile`, `#exportTile`, `#deleteTile` | selected TILE | duplicateは新ID、deleteはusage safety対象、exportはdownload |
| animations | `#animationList`, `#animationId`, `#animationFrames`, `#animationDurations`, `#animationLoop`, `#saveAnimation`, `#deleteAnimation`, `#playAnimation`, `#animationPreview` | TILESET animation definition | Add/Update/Delete。Play/previewは一時表示 |
| autotiles | `#autotileList`, `#autotileId`, `#autotileMembers`, `#saveAutotile`, `#deleteAutotile` | TILESET autotile definition | JSON membersを検証後にAdd/Update/Delete |

### 5.4 不明確・危険な箇所

- `#applyProperties`はTILE metadataとATLAS rectという異なる対象を同時適用する。
- `#repackBtn` / `#compactBtn`は全ATLAS操作だが、変更tile数や新寸法の事前previewがない。
- `#deleteTile`の安全性は`#usageMapFile`の読込状態に左右される。unknown / unused / referencedの文字表示を常設すべき。
- `#saveAnimation`と`#saveAutotile`の「Add / Update」はID存在有無で挙動が変わる。
- chip transformはselection有無で作用範囲が変わる。
- 現構造のままheaderへ「selected TILE ID / reference status / dirty」を集約し、button名を対象込みにできる。Atlas drag/resize/empty slot導入は編集モデルとUI構造の追加が必要。

---

## 6. `assets.html` — repository素材管理

### 6.1 階層

```text
header.topbar: editor navigation
body content
├─ aside.sidebar: collection選択 / catalogue reload / 個人メモI/O
├─ main: collection summary / sample MAP / library / autotile preview
└─ aside.inspector: selected ASSET preview / download / 個人メモ / metadata
```

この画面はrepository assetを閲覧・downloadする画面であり、gameplay MAPやeditor layerを直接編集しない。個人メモはbrowser storageで、正式approvalではない。

### 6.2 主要部品

| 領域 | DOM ID | 対象 | state / 影響 / feedback |
|---|---|---|---|
| navigation | topbar nav | 画面 | map / tileset / image editorを別tabで開く |
| collection sidebar | collection list、`#reload` | ASSET catalogue | collection selectionまたはcatalogue再fetch |
| review tools | `#exportReviews`, `#importReviews`, `#resetReviews` | 個人review集合 | JSON I/Oまたはlocal保存領域全初期化。正式採用へ影響なし |
| collection summary | `#collectionKind`, `#collectionTitle`, `#collectionInfo`, `#sourceStatus` | ASSET collection | source/件数/load状態feedback |
| sample map | `#mapSection`, `#sampleCanvas` | TILESET visual sample | 表示確認のみ。gameplay semanticsへ適用しない |
| library filter | `#search`, `#group`, `#mode`, `#reviewFilter`, `#favoritesOnly` | ASSET一覧 | intersection filter。asset data自体は不変 |
| library view | `#animate`, `#speed`, `#thumbSize`, `#exportList` | ASSET一覧 / view | playback/view、現在一覧JSON download |
| autotile | `#autotileSection`, `#autotileRule` | TILESET autotile preview | rule表示のみ |
| inspector | `#selectedTitle`, `#selectedMeta`, `#selectedCanvas`, `#background`, `#copyId` | selected ASSET | 選択内容・背景表示、logical ID clipboard |
| repeat/animation | `#repeatCanvas`, `#animationChoice`, `#frame`, `#frameInfo` | selected TILE | previewだけ |
| downloads | `#savePNG`, `#saveProject`, `#saveJob`, `#saveAtlas`, `#saveManifest` | selected ASSET/source | repository fileをdownload。editorへ直接適用しない |
| personal memo | `#reviewForm`, `#favorite`, `#reviewStatus`, `#reviewNote`, `#saveReview`, `#reviewState` | selected image fingerprint review | save buttonでlocal reviewをcommit。画像更新時はstale表示 |
| metadata | `#metadata` | selected ASSET | read-only raw metadata |

collection切替はlast-request-winsである。click時に世代番号とrequest-localな`AbortController`を確定し、非同期load/fingerprintが完了した時点で世代が古ければDOM、URL、`bundle`へ適用しない。`body[data-collection]`は表示状態、`#collections [data-collection]`は操作buttonなので、browser testや外部操作ではselectorを区別する。

### 6.3 不明確・危険な箇所

- 「素材管理」という画面名はrepositoryを更新する印象を与えるが、実際の変更は個人review/local storageだけ。
- `#importReviews`は複数memoを置換し得て、`#resetReviews`は全local reviewを削除する。confirmationと件数previewが必要。
- catalogue collection selectionとselected ASSETは別状態だが、常時のbreadcrumbがない。
- `#savePNG`などの「save」はrepository保存でなくdownload。
- 現構造のまま「ローカル個人メモ」「ダウンロード」をpanel title/button名へ含められる。正式approval workflowとの統合は権限・永続化境界を含む構造変更が必要。

---

## 7. `unified-preview.html` — unified migration / read-only preview

### 7.1 階層と主要部品

| パネル | DOM ID | 対象 | state / 影響 / feedback |
|---|---|---|---|
| legacy gameplay source | `#gameplayFile`, `#gameplayJson` | legacy gameplay data | fileをtextareaへ読む。editor stateは変更しない |
| legacy visual source | `#visualFile`, `#visualJson`, `#mergeLegacy` | legacy visual + gameplay | merge/migrateしてpreview modelを作る。source editorは変更しない |
| unified source | `#unifiedFile`, `#unifiedJson`, `#analyzeImport`, `#renderUnified` | UNIFIED DATA | parse/analyze/render |
| status | top status element | UNIFIED DATA | parse/validation/render成否 |
| import analysis | `#importAnalysis` | UNIFIED DATA | source kind、migration loss/warningsのread-only表示 |
| application plan | `#importTarget`, `#importCurrentWidth`, `#importCurrentHeight`, `#buildImportPlan`, `#importPlan` | UNIFIED DATA → target想定 | planを作るだけで実editorへApplyしない |
| preview | `#previewTitle`, `#previewMeta`, `#previewGrid` | unified cells | gameplay/visual presenceをread-only表示 |

### 7.2 不明確・危険な箇所

- 「取込先」と「適用計画」は実際に対象editorへ適用するように見えるが、この画面はread-only。
- `#mergeLegacy`はtextarea内の2 sourceを結合するだけで、元fileや他editor stateは変更しない。
- `#renderUnified`と`#analyzeImport`はどちらもparseを伴うが、目的（表示 / 移行評価）がbutton名だけでは弱い。
- destructive操作はない。改善は「読取専用・適用しません」の常時banner、button名への「プレビュー」「計画のみ」追加で構造を維持して可能。

---

## 8. 横断feedback棚卸し

| feedback種別 | index | editor | tileset | assets | unified preview |
|---|---|---|---|---|---|
| 読込中 | default button文言 | source別status | 一部status | `#sourceStatus` | status |
| validation error | header + `#errors`、一部alert | panel summary/status | status/alert | source error view | status/analysis |
| dirty / saved | 明示なし | 複数runtime statusだが全MAP dirty統一なし | `#dirtyState` | review save state | 対象外 |
| selection | tile ID / CELL panel | CELL/layer/monsterごとに分散 | selected tile/property | inspector | 対象外 |
| operation result | validationまたはalert | 操作別に分散 | status | review/source status | status/plan |
| disabled reason | 理由表示なし | 多くは理由表示なし | 多くは理由表示なし | selection依存だが理由表示なし | 該当少 |

共通課題は、disabled状態の理由、変更された対象、変更件数、Undo可否、未保存状態を一貫した形式で示していないこと。

## 9. 改善優先順位

### 9.1 現行構造のまま可能

1. 全編集画面headerへ文字による現在対象表示を追加する。
   - gameplay: `MAP default_overworld / CELL (x,y) / tile #n / paint`
   - visual: `CELL (x,y) / CELL LAYER “…”`、`TOOL LAYER “…”`、または`IMAGE`
   - tileset: `TILESET overworld / TILE #n / refs unknown|unused|N maps`
2. panel titleへ対象を含める（「MAP情報」「選択CELL gameplay」「選択CELL LAYERS」「TOOL LAYERS」「選択TILE」「ATLAS配置」）。
3. 汎用buttonを「動詞＋対象」へ変更する（「CELL eventをクリア」「選択TILEを削除」「TOOL layerを焼付けて削除」）。
4. disabled controlの隣へ理由を文字表示する。
5. operation後に対象、件数、結果を共通statusへ表示する。
6. destructive / broad operationへconfirmationと変更範囲summaryを追加する。
7. active状態を色だけでなく`編集中`、`選択中`等の文字・ARIAでも示す。

### 9.2 構造変更が必要

1. `editor.html`でedit mode（pen/select等）とedit target（CELL/TOOL/IMAGE）を独立state/controlにする。
2. gameplay CELLのhover previewと固定selection/edit targetを分離する。
3. import/rebuild/bake/repackに共通transaction preview、Undo、dirty trackingを導入する。
4. MAP/TILESET/ATLAS複合読込を共通atomic resource transactionとして扱う。
5. 複数MAP横断reference registryを設け、TILE delete safetyをunknown-freeにする。

## 10. GUI改善時の回帰境界

- preview/file選択だけでstateを適用しない。
- Apply/importはvalidation完了後にatomicに行う。
- gameplay semanticsとvisual dataを互いから推測しない。
- stable tile IDをrepack/dragで変更しない。
- TOOL runtime state、Undo、selectionを永続visual DTOへ混入しない。
- 個人reviewと正式approvalを混同しない。
- 既存local YAML/JSON、Manifest/Atlas、unified import/export経路を維持する。
