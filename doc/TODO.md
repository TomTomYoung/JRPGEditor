# TODO

最終更新: 2026-10-06 (JST)
対象: master

## 素材制作方式の更新と不足の補完

2026-10-04の指示により、今後の主な制作方式を「画像生成 → ドット化」とします。今回の両方式16種類・32px/16pxは比較素材として保持します。

比較と制作手順: [map-chip-method-comparison.md](./map-chip-method-comparison.md)

不足台帳: [asset-missing-list.md](./asset-missing-list.md)

2026-10-06 (JST) に [PR #65](https://github.com/TomTomYoung/DQ1Editor/pull/65) のmaster反映を確認しました。基準commitは `1a428d4fc8791e19e3a7cee861f3f2848bd94731` です。既存候補を組み合わせ、5地域×32px/16pxの表示マップ10枚を配置JSON・合成画像・エディター用JSONとして保存しました。[最小構成マップr001](./minimum-region-maps-r001.md) と [表示ページ](../minimum-maps.html) を参照します。素材管理は50コレクションのままです。40位相のCanvasとエディター往復2,520セルを検証しました。素材P0全体は、砂漠・沼・橋などの複合配置が未検証のため判定保留です。次は計画10.17の地形・状態補足配置を進めます。全素材はcandidateで、gameplayと正式採用は別工程です。

次は主要地形・床・扉状態を補足配置し、terrain対応表と水・沼の全位相を検証します。[制作計画の次バッチ](./asset-production-plan.md#1017-次バッチ-地形と状態の補足配置検証) を参照してください。

草／土・草／砂漠・草／沼静止境界は四隅指定の手動配置用candidateです。corner型自動ブラシ、4近傍水際の斜め内角、角の岸・1マス橋・橋下の水アニメーションは未対応です。正式採用と既存マップへの適用も未実施として管理します。

町・室内・城内・ダンジョンの最低部材はcandidate制作済みです。村人・兵士・商人・僧侶の最小4系統もcandidate制作済みです。主人公を含む各寸法40歩行枠を実ファイルで確認しました。物体4枠と再利用8用途はcandidateで対応付け済みです。UI・effect・戦闘背景は未制作です。素材制作済みとTrack A/Cのcode task完了を混同しません。

## デフォルトマップ読込

優先度: 高

状態: **完了（2026-09-13）**

実装:

```
assets/maps/default-overworld.json
src/default-gameplay-assets.mjs
index.html #loadDefaultMapBtn
test/default-gameplay-assets.test.mjs
```

Manifest、Atlas、gameplay mapの取得・decode・schema／参照／寸法検証がすべて成功した後だけeditor stateへ反映する。URLは`document.baseURI`を基準に解決するため、ローカル配信とGitHub Pagesのサブパス配信に対応する。

### 現状

起動時のマップは16×12の空マップです。

通常のマップ読込は、利用者がローカルのYAMLまたはJSONを選択する方式です。

overworld用の次の素材はリポジトリ内にあります。

```
assets/tilesets/overworld/manifest.json
assets/tilesets/overworld/atlas.png
assets/tilesets/overworld/sample-map.json
```

ただし、`sample-map.json` は `dq1editor-tileset-preview` 形式の表示確認用データです。gameplay mapに必要な `map_id`、`name`、`type`、`tileset`、各cellの `terrain`、`passable` などを持たないため、現在の `index.html` の通常マップ読込では利用できません。

Manifest、Atlas、mapも個別に手動で読み込む必要があります。

### 実装する内容

1. gameplay map schemaに適合するデフォルトマップを新設する。

推奨配置:

```
assets/maps/default-overworld.json
```

2. `index.html` に「デフォルトマップ読込」ボタンを追加する。

3. ボタン操作で次の3点をリポジトリ内の固定パスから読み込む。

```
assets/tilesets/overworld/manifest.json
assets/tilesets/overworld/atlas.png
assets/maps/default-overworld.json
```

4. Manifest、Atlas、mapをすべて検証してからstateへ一括適用する。

5. 途中で読込、画像decode、schema validationのいずれかが失敗した場合は、現在の編集状態を変更せずエラーを表示する。

6. GitHub Pagesなど、リポジトリがサブパスで公開される環境でも相対URLが正しく解決されるようにする。

7. 起動時自動読込は行わない。未保存の編集内容を予期せず置換しないよう、利用者の明示操作でのみ読み込む。

8. 既存のローカルYAML／JSON読込、Manifest読込、Atlas読込、新規マップ作成を維持する。

### デフォルトマップに必要な内容

1. `map_id`、名称、種別、サイズ、BGM、エンカウント設定、開始位置を持つ。

2. 全座標についてgameplay cellを持つ。

3. 各cellに最低限 `x`、`y`、`tile_id`、`terrain`、`passable` を設定する。

4. 水、山、町、城、洞窟、橋などの通行可否を明示する。

5. タイルIDはoverworld Manifestに存在するIDのみ使用する。

6. デフォルトマップはデモとして地形と主要タイルを確認でき、読み込み後すぐ編集できる内容にする。

### 受入条件

1. 「デフォルトマップ読込」を1回押すだけでManifest、Atlas、gameplay mapが表示される。

2. マップが30×20など、デフォルトマップ自身のサイズで表示される。

3. タイル画像、地形、通行可否、開始位置が正しく反映される。

4. 読込後のスキーマ検証が成功する。

5. 読込後にYAML、JSON、unified v2 JSONを書き出せる。

6. 読込失敗時に既存stateが保持される。

7. ローカル配信とGitHub Pagesの双方で動作する。

8. 既存テストに加えて、デフォルト素材のschema validation、Manifest参照整合、atomic load failureを自動テストする。

### 補足

既存の `assets/tilesets/overworld/sample-map.json` はタイルセットのvisual previewとして残します。gameplay用デフォルトマップへ暗黙変換せず、用途の異なる別データとして扱います。


## 現行GUIの分類と操作対象の棚卸し

優先度: 高

状態: **完了（2026-09-13）**

成果物: `doc/gui-inventory.md`

### 目的

各パネル、操作グループ、ボタン、入力欄、表示部品が、何を表示し、何に対する操作を提供しているかを明確にします。

現状を調査し、GUI改善を始める前の基準資料としてdocへ格納します。

### 調査対象

```
index.html
editor.html
tileset.html
assets.html
unified-preview.html
```

必要に応じて、各画面から読み込まれる `src/*.mjs` とCSSも確認します。

### 分類方法

各GUI要素を最低限、次の単位で分類します。

```
画面・ページ
領域・コンテナ
ナビゲーション
パネル
操作グループ
操作・入力部品
表示・出力部品
一覧・集合表示
編集領域
一時表示
フィードバック
```

各操作について、対象を次の単位で特定します。

```
マップ全体
選択中セル
CELLレイヤー
TOOLレイヤー
画像ワークスペース
タイル
タイルセット
Atlas
素材
unified data
```

### 作成する文書

```
doc/gui-inventory.md
```

文書には各画面について、次の情報を記載します。

1. 画面の目的。

2. パネルと操作グループの構成。

3. 主要ボタン、入力欄、一覧、Canvasの表示名とDOM ID。

4. 各GUI要素が読み書きするstate。

5. 各操作の対象と影響範囲。

6. 選択中、編集中、表示中の対象がどこに示されるか。

7. 実行結果、エラー、読込中、保存済みなどのフィードバック方法。

8. 対象が不明確な名称、複数の対象へ作用し得る操作、暗黙的に編集対象を切り替える操作。

9. 削除、置換、焼き付け、importなど、不可逆または広範囲な操作の確認方法。

10. 現行GUIを維持したまま改善できる箇所と、構造変更が必要な箇所。

### 改善候補として評価する内容

1. 画面上部へ「現在の操作対象」を常時表示する。

2. パネル名へ対象を含める。

3. 「適用」「削除」「読込」などのボタンを「動詞＋対象」の名称へ変更する。

4. 編集モードと編集対象の選択を分離する。

5. CELLレイヤーとTOOLレイヤーの切替を明示操作にする。

6. 無効なボタンへ、実行できない理由を表示する。

7. 実行後に、変更された対象と処理結果を表示する。

8. 色だけに依存せず、文字ラベルでも操作範囲を区別する。

### 受入条件

1. 調査対象の全画面が `doc/gui-inventory.md` に記載されている。

2. 主要なパネル、ボタン、入力欄、一覧、Canvasについて操作対象が特定されている。

3. ボタンとパネルを同列に扱わず、コンテナと操作部品の階層が示されている。

4. MAP、CELL、CELL LAYER、TOOL LAYER、IMAGE、TILESET、ASSETの境界が明記されている。

5. 現行実装で操作対象が不明確な箇所が、該当する表示名とDOM IDを伴って列挙されている。

6. 文書化の段階ではGUI挙動を変更しない。

7. 文書の内容が現行masterの実装と照合されている。
