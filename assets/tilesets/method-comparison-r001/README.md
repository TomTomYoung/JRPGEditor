# マップチップ制作方式の比較見本 r001

2026年10月4日の比較見本を、DQ1Editorの素材一覧で確認できる構成で保存しています。画像生成からドット化する方式と、AIPaintで直接ドット絵を描く方式を、同じ16題材・同じ配置・同じ16色パレットで比較しました。今回の保存に伴う描き直しはありません。

今後の標準制作方式は画像生成→ドット化です。この方針の選択と、各画像の採用判断は別に管理します。本バッチの4セットはいずれも制作候補のままで、`production.json` は `status: candidate`、`user_approved: false` です。

比較結果と両方式の詳しい制作手順は[比較doc](../../../doc/map-chip-method-comparison.md)、追加で必要な素材は[不足一覧](../../../doc/asset-missing-list.md)に記録しています。

## 収録セット

1. [generated-32](generated-32/manifest.json) は、保存した生成原画から32×32pxへ切り出し・縮小・減色した基準版です。コレクションIDは `method-generated-32` です。
2. [generated-16](generated-16/manifest.json) は、その32px版を16×16pxへ平均縮小し、同じパレットに減色した派生版です。コレクションIDは `method-generated-16` です。
3. [aipaint-32](aipaint-32/manifest.json) は、AIPaintの32×32px原稿を実際のPixel Coreで描画した基準版です。コレクションIDは `method-aipaint-32` です。
4. [aipaint-16](aipaint-16/manifest.json) は、その32px版を生成方式と同じ処理で16×16pxへ変換した派生版です。コレクションIDは `method-aipaint-16` です。

両16px版には、16pxのために独立して描いた原稿はありません。AIPaintの16pxコレクションから開ける原稿・ジョブは、名前とメタデータで明示した32pxマスターです。

各セットには `source/{tile}.png`、`atlas.png`、`sample-map.png`、`sample-map.json`、`manifest.json`、`production.json` を収録しています。manifestの素材・原稿・ジョブ参照は、各セット内の実ファイルに結び付いています。

## 題材と配置

1行目は草地A、草地B、土、水面です。2行目は広葉樹1本、広葉樹3本、岩3個、山です。3行目は縦道、横道、北と東をつなぐ曲がり道、十字路です。4行目は民家、城、洞窟、水平の木橋です。

[共通配置](sample-map-layout.json) と [共通パレット](palette.json) を保存しています。16色は使用可能色の上限で、実際の使用色数は生成32pxが15色、生成16pxが13色、AIPaint32pxが16色、AIPaint16pxが15色です。

## 比較を開く

[操作できる比較ビュー](comparison/DQ1-mapchip-comparison.html) は画像を埋め込んだ自己完結HTMLです。32pxと16px、チップ一覧、配置マップ、反復配置を切り替えられます。

[32pxチップ比較](comparison/DQ1-tiles-32px-comparison.png)、[16pxチップ比較](comparison/DQ1-tiles-16px-comparison.png)、[32px配置比較](comparison/DQ1-map-32px-comparison.png)、[16px配置比較](comparison/DQ1-map-16px-comparison.png)、[反復比較](comparison/DQ1-repeat-comparison.png) も、最初に提示した画像のまま保存しています。

本バッチは16種類の比較用見本です。水際、地形境界の全組合せ、アニメーションは含みません。既存のゲームマップ、通行属性、イベントへの適用は行っていません。

## 画像生成からの変換を再現する

[source/generated](source/generated/) に生成原画、英語プロンプトと日本語訳、切り出し矩形、パレットを保存しています。切り出し矩形は当時の比較に使った座標を固定しており、再実行時に検出し直しません。

可読用の3つの `prompt.txt` は、Gitの書式検査に合わせて末尾のLF2個を1個へ整えています。本文と内部の空白は変更していません。末尾改行まで含む元のUTF-8文字列は [prompt-original.json](source/generated/prompt-original.json) の `text` に可逆保存し、元の4,495バイトとSHA-256を照合します。可読用TXTは4,494バイトです。

32px版は各矩形をBOX平均縮小してから、RGB距離が最も近い共通パレット色へ変換します。16px版は32px版から同じBOX平均縮小と減色を行います。ディザや手直しは加えていません。

リポジトリのルートから、PillowとNumPyを使って次を実行できます。既定動作は読み取りと照合です。

```sh
python assets/tilesets/method-comparison-r001/scripts/reproduce_generated.py
```

別の新規フォルダへPNGを書き出す場合は、次の形で出力先を指定します。

```sh
python assets/tilesets/method-comparison-r001/scripts/reproduce_generated.py --output /tmp/dq1-generated-reproduction
```

画像生成自体の再実行ではありません。保存した原画からの切り出しとドット化を再現します。PNGの圧縮結果はライブラリ版により変わる可能性があるため、画素の一致と保存元のバイト保全をそれぞれ検査します。

## AIPaint原稿とジョブ

`aipaint-32/originals/{tile}/` は、元のブラウザ出力をフォルダ構成ごと保持しています。PNG、6倍プレビュー、4レイヤーの原稿、レイヤーPNG、ハッシュ付きmanifestがあります。アトラスも `originals/atlas/` に保持しています。

`aipaint-32/jobs/` は、16個別とアトラスの計17ジョブです。`aipaint-16/master32/` には、16pxコレクションの参照用として同一の32px原稿、ジョブ、元PNGをコピーしています。

原稿はAIPaintの原稿JSONを開く操作で再編集できます。ジョブはAIPaint公式の `scripts/render.py` に渡せます。AIPaintのチェックアウトで、たとえば次を実行します。

```sh
python scripts/render.py /path/to/DQ1Editor/assets/tilesets/method-comparison-r001/aipaint-32/jobs/grass_a.job.json --output /tmp/aipaint-rerender
```

作成時のAIPaintはコミット `489da171e1eff45092831c32ad9e4740cb84d029`、Pixel Coreは0.1.0です。[実際の作画画面](evidence/aipaint-ui.png) と [出所情報](source/aipaint/provenance.json) を保存しています。

これは保存した原稿・ジョブを再利用する手順です。DQ1Editor内の汎用制作機能としてAIPaint producerを実装したものではありません。

## 保全と検証

[バッチ全体の検証](evidence/package-validation.json) は、4セットの個別PNGとアトラス・配置の一致、透明画素、共通パレット、参照先実体、両方式の32px→16px変換、AIPaint原稿とPNGの一致、保存元のバイト保全を確認しています。

[ネイティブジョブ再生の検証](evidence/native-aipaint-replay.json) は、固定したAIPaintソースを使って17ジョブを再生し、原稿JSONとRGBAハッシュの一致を確認しています。次のコマンドは保存ファイルを変更しません。

```sh
python assets/tilesets/method-comparison-r001/scripts/verify_package.py
node assets/tilesets/method-comparison-r001/scripts/verify_aipaint_jobs.mjs --aipaint-root /path/to/AIPaint
```

[evidence/aipaint-and-comparison-preservation.json](evidence/aipaint-and-comparison-preservation.json) と [source/generated/preservation.json](source/generated/preservation.json) に保存元と保存先の対応、バイト数、SHA-256を記録しています。 314件の対応のうち311件は元ファイルとバイト単位で一致し、3件は上記のプロンプト末尾LFだけを正規化しています。正規化した3件も検査対象であり、元文字列の復元・元ハッシュ・正規化結果・保存先ハッシュをすべて照合します。

[source/historical](source/historical/) と [source/aipaint/historical](source/aipaint/historical/) は、最初の制作に使ったスクリプトの記録です。新しい保存配置で使う検証・生成原画変換は `scripts/` に分けています。旧スクリプトの当時の配置、依存関係、役割は各フォルダの説明を参照してください。
