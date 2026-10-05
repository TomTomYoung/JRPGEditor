# 生成町・城・洞窟入口 r001

2026-10-05制作。ワールドマップ用の入口3種を32px原稿・16px派生で保持します。各6枚は町・城・洞窟、草地A/B、比較用の民家です。全体はcandidate、user_approvedはfalseです。

町入口は3棟の集落として組込みimage_genで1原画を生成しました。城は比較版castleの草地外周だけ調整した派生、洞窟・草地A/B・民家は比較版のPNGをバイト単位で再利用しました。城の変更は32pxで7画素、16pxで1画素です。単独民家は町入口へ割り当てません。

[用途とIDの対応](usage-map.json)、[制作・検証doc](../../../doc/overworld-entrance-generated-r001.md)、[英日プロンプト](source/prompts.md)、[変換設定](source/conversion.json) を参照してください。内部の町・城・洞窟用部材やゲームの遷移設定は別の作業です。

[32px Manifest](generated-32/manifest.json) と [16px Manifest](generated-16/manifest.json) の入口IDは8・9・10、草地は0・1、民家は12です。IDは各collection内に限られ、既存マップのIDを置き換える指示ではありません。Atlasは3列2行、animationsとautotilesは0件です。

[比較一覧](evidence/contact-sheet.png) は上から32px・16px・旧AIPaint16pxです。[16px拡大](evidence/entrances-16-zoom.png) は左から町・城・洞窟・民家です。配置見本は20×12で草地上の独立した1マス配置を確認します。道路や山への入口境界は含みません。

[画素と接続検証](evidence/pixel-validation.json) は全12PNG、32px→16px派生、城の全変更画素、既存8PNGの完全一致、28,416画素の辺照合を記録します。[実ブラウザ検証](evidence/browser-validation.json) は全12選択・反復画像と配置全体の画素一致、8PNGの取得、各6枚の編集画面への受け渡しを記録します。

リポジトリのルートから実行します。

```sh
python assets/tilesets/overworld-entrance-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-entrance-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-entrance-generated-r001/scripts/verify_browser.cjs
```

PythonはPillow・NumPy、ブラウザ検証はPlaywright・Chromiumを使います。再現は既定で読取検証です。`--output` にはバッチ外の新規ディレクトリを指定します。参照元の比較バッチと旧overworldのAtlas・Manifestも必要です。
