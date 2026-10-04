# Overworld bridge generated r001

橋端部4方向のcandidate。32px原稿と16px派生を素材管理へ登録しています。生成原画2枚から北/西端を作り、南/東端を反転派生しました。既存マップへ自動採用していません。

各14枚 = 新規端部4 + 横橋の接続調整版1 + 既存配置補助9。縦横中間部、道路、直線岸、水、草地を含みます。animations/autotilesは各0件です。

[制作・検証記録](../../../doc/overworld-bridge-generated-r001.md)、[英語プロンプトと日本語訳](source/prompts.md)、[切り出し・縮小・合成・接続設定](source/conversion.json)、[32px Manifest](generated-32/manifest.json)、[16px Manifest](generated-16/manifest.json)、[接続検査](evidence/pixel-validation.json)、[ブラウザ検証](evidence/browser-validation.json) を参照してください。

配置見本は川幅3/5/7マス（両岸を含む）の縦橋・横橋6区画です。区画間の草地の区切りを含めて一続きのマップとは扱いません。端部同士の3×3自己反復は有効な橋配置ではありません。

静止f0と直線岸が対象です。横橋の中間部には今回の接続調整版を使います。既存比較版のファイルはそのまま保持しました。

```sh
python assets/tilesets/overworld-bridge-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-bridge-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-bridge-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読み取り検証です。`--output` はバッチ外の新規ディレクトリに限ります。全生成原画、参照画像、マスク、全変更画素、PNG、Manifest/Atlas、証跡、ファイル一覧をこのディレクトリに保持しています。
