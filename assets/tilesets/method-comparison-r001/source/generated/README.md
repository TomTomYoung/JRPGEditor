# 画像生成方式の原本と変換記録

`source-atlas.png` は最初の比較に使用した1254×1254pxの生成原画です。`prompt.txt`、`extraction.json`、`palette.json` は、そのプロンプト、切り出し矩形、共通パレットです。`preview-32.png` と `sample-map-layout.json` も当時の比較からそのまま保存しています。

32pxの基準版は生成原画から切り出してBOX縮小・減色したものです。16px版は32pxから同じ平均縮小と共通パレット減色を行った派生版です。

`historical-manifest-32.json` と `historical-manifest-16.json` は最初に提示した比較出力のメタデータ原本です。これらの参照は当時の `generated/32px/` と `generated/16px/` を基準にしているため、素材一覧の入力には使用しません。素材一覧が使用する現行manifestは、バッチ直下の `generated-32/manifest.json` と `generated-16/manifest.json` です。

`preservation.json` は保存元と保存先のSHA-256対応、`verification.json` は変換の再現と参照先確認の結果です。新しい保存構成での読み取り照合と別フォルダへの再出力は、バッチ直下の `scripts/reproduce_generated.py` を使用します。
