# 生成水際16形状・静止f0

2026-10-04制作、基準master `4ef931b59de3365dc691bacd98d3986fdf9bd437`。PR #43の次バッチです。

水際15形状と全面水1形状を、32px原稿と16px派生として保存しました。各コレクションには配置見本用の既存草地1枚も収録し、表示枚数は17枚です。新しく制作した水系は16形状で、草地や寸法違いを別地形として加算しません。全件candidateで、既定マップへ自動適用しません。

![静止16形状の一覧](evidence/contact-sheet.png)

![16pxでの湖と川](evidence/sample-map-16-preview.png)

[制作・検証記録](../../../doc/overworld-shoreline-generated-r001.md)に手順、検証範囲、内角の制約と残り48フレームを記録しています。

`source/generated/` は水面初稿、水面改稿、北側の岸の生成原画です。英語の実行プロンプトと日本語訳は `source/prompts/` にあります。`source/conversion.json` が原画SHA-256、切り出し、縮小、減色、回転・反転と接続処理の記録です。

各 `generated-32/`、`generated-16/` に個別PNG17枚、Manifest、Atlas、制作情報、24×15のvisual見本JSON/PNGがあります。ID 0〜14は `shore_00_f0`〜`shore_14_f0`、ID 15は `water`、ID 16は再利用した `grass_context` です。水際オートタイルには0〜15だけを登録しています。animationsは0件です。

`masks/` は各32px形状の深い水域を示します。次のアニメーションで岸を固定して水面を変えるための範囲で、白が変更可能な深い水、黒が固定する岸です。これは静止候補に付属する作業データです。

再現確認は読み取り専用です。Python 3.10以上、Pillow 10.1以上、NumPyを使います。今回の検証環境はPillow 12.3.0、NumPy 2.3.5でした。Nodeの検証スクリプトはNode 22以上を想定します。

```bash
python assets/tilesets/overworld-shoreline-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-shoreline-generated-r001/scripts/verify_manifest.mjs
```

保存済みバッチを上書きせず再計算する場合は、外部の未作成ディレクトリを指定します。

```bash
python assets/tilesets/overworld-shoreline-generated-r001/scripts/reproduce.py --output /tmp/dq1-shoreline-rebuild
```

実ブラウザの検証にはPlaywrightとChromiumを使います。実行すると、このバッチのブラウザ記録とスクリーンショットを更新します。必要なら `DQ1_CHROMIUM` に実行ファイルの場所を指定してください。

```bash
node assets/tilesets/overworld-shoreline-generated-r001/scripts/verify_browser.cjs
```

原画は2系統で、別々の水際画像を16回生成したものではありません。生成した水面と岸の帯から、記録された変換で16形状に展開しています。素材の正式採用、アニメーション、47タイルによる斜め内角は別作業です。
