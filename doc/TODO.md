# TODO

最終更新: 2026-09-13
対象: master

## デフォルトマップ読込

優先度: 高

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
