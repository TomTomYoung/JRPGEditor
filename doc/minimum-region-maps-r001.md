# 5地域の最小構成マップ r001

2026-10-06 (JST)。PR #65反映後のmaster `1a428d4fc8791e19e3a7cee861f3f2848bd94731` を基準に、既存candidateだけで表示用マップを組み立てました。新規画像生成・元素材の変更・正式採用はありません。素材管理は50コレクションのままです。

[表示ページ](../minimum-maps.html) / [配置一覧](../assets/maps/minimum-regions-r001/index.json) / [参照元SHA256](../assets/maps/minimum-regions-r001/source-dependencies.json)

## 配置内容

全マップ18×14セル、32pxと16pxで各1枚、計10枚です。各マップは主人公・村人・兵士・商人・僧侶と、閉宝箱・開宝箱・転移マーカー・イベント物体を含みます。これら9枚は地形の上へ透過合成しています。人物は代表方向の2コマを再生します。全方向歩行の検証は各人物バッチの記録を参照します。

| 地域 | 主な配置と組立 | 今回の範囲外 |
| --- | --- | --- |
| フィールド | 草地、森、山、湖、水際、道路、町・城・洞窟入口 | 砂漠、沼、橋の同時配置と接続 |
| 町 | 石道、3棟の屋根3×3・正面3×1、開閉扉、武器・宿・治療の看板、井戸、木2×2 | 柵・水辺を含む複合配置 |
| 室内 | 木床、外周壁、北壁用扉、棚2×2、ベッド1×2、机2×2、カウンター3×1、暖炉2×2 | 石床版部材と扉状態の全組み合わせ |
| 城内 | 石床、接続壁、門、上下階段2×2、玉座2×2、柱1×2、絨毯3×3 | 別床版・閉門との比較 |
| ダンジョン | 床、接続壁、門、上下階段2×2、結界 | 粗床版・閉門との比較 |

## 保存形式とエディター互換

`scenes/*.json` は `dq1editor-display-scene` v1。collection ID・Manifest・tile ID・配置座標・描画順・アニメーション利用・組立部材・接続セルを保持する表示用の正本です。base_cellsを先に描き、placementsを配列順にsource-over合成します。背景込み部材はbaseに配置し、透過人物・物体だけをplacementsに置きます。通行・衝突・イベント・転移先などのgameplayデータは持ちません。既存unified map形式を名乗るものではありません。

`exports/*.visual-v1.json` は現行 `editor.html` のマップJSON v1互換です。0 ms時点の各セルをPNG data URLとして焼き込みます。ページの「エディター用JSON」を取得し、エディターの「マップJSON読込」に貼り付けて読み込みます。再書き出しの画素一致を確認しましたが、元のcollection参照・重ね順・アニメーションはこの形式で保持されません。編集済みv1から正本への逆変換も未実装です。配置JSONを必ず別に保持してください。

## 検証

- Pillowによる独立合成を0/180/360/540 msの4位相で保存。10枚×252セル、各9透過重ね、接続マスクと部材数、合成後の全画素不透明を検査。
- 63生成ファイルの再生成一致。22 Manifestを既存validatorで検証し、参照元372ファイルをSHA256照合。
- 実HTTP `/DQ1Editor/` 配下のChromiumで、10マップ×4位相のCanvas全画素が合成PNGと一致。JSONダウンロード20件も元ファイルと一致。
- 現行エディターに10ファイルを実際に読み込み、再書き出し全2,520セルの画素一致。再生・停止と390px幅の横はみ出し0pxを確認。
- ローカル既存Nodeテスト111件と静的検査成功。全リポジトリのCI結果はPRへ記録します。

ローカルはmonster画像を持たない部分checkoutです。エディターが同時に取得する無関係なmonster PNGの404は `DQ1_SPARSE_MONSTERS=1` で個別記録しています。対象マップ・参照素材のHTTPエラーとページ例外は0です。この例外指定のない検証は404をすべて失敗とします。全体のmonster回帰は完全なGitHub checkoutのCIで確認します。

根拠: [構成検証](../assets/maps/minimum-regions-r001/evidence/build-validation.json)、[実画面検証](../assets/maps/minimum-regions-r001/evidence/browser-validation.json)、同ディレクトリの合成PNG・実画面スクリーンショット。

## P0の判定と不足

5地域をplaceholderなしで描画でき、代表配置でwater/wallの4近傍接続、水アニメーション、人物・物体の透過重ね、背景込み扉・階段の組立を確認しました。店・宿・治療の用途は看板や人物で視覚表現できます。サービスの動作検証ではありません。

**素材P0全体の完了判定は保留**です。主要terrainのうち砂漠・沼・橋を含む全種の配置対応、複数床と扉状態の組み合わせが今回の10枚にはありません。既存素材がないのではなく、組み合わせたマップでの検証不足です。斜め内角、角の岸、1マス橋、橋下水アニメーションなど、既知の制作不足も維持します。

次バッチは計画10.17として、既存素材を使い砂漠・沼・橋、町の柵・水辺、地域別床と扉状態を補足配置へ追加し、terrain対応表と水・沼の全位相を検証します。素材不足を検出したら台帳に戻します。レイヤー参照を保持するエディター往復、移動・衝突・AI・会話・イベントの実装、正式採用は別工程です。

## 再現

リポジトリrootで実行します。PythonはPillow、ブラウザー試験はNode PlaywrightとChromiumが必要です。

```sh
python assets/maps/minimum-regions-r001/scripts/build.py --check
node assets/maps/minimum-regions-r001/scripts/verify.mjs
node assets/maps/minimum-regions-r001/scripts/verify_browser.cjs
```

`build.py` の `--check` を外すと配置・合成・exportを再生成します。ブラウザー実行ファイルは `DQ1_CHROMIUM`、Work環境のPlaywrightは `CODEX_PRIMARY_RUNTIME_NODE_MODULES` で指定できます。
