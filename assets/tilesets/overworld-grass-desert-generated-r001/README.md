# Overworld grass/desert generated r001

草／砂漠の境界14形状を生成 → ドット化したcandidateです。4原画の回転展開と、全面砂漠の接続調整1枚、既存草地A/Bの2枚で、32px原稿・16px派生の各17枚、合計34個別PNGを保存しました。

[制作・検証記録](../../../doc/overworld-grass-desert-generated-r001.md)、[英日プロンプト](source/prompts.md)、[変換設定](source/conversion.json)、[生成呼出情報](source/generation.json)、[配置規則](corner-layout-rule.json)、[32px Manifest](generated-32/manifest.json)、[16px Manifest](generated-16/manifest.json)、[画素検証](evidence/pixel-validation.json)、[Manifest検証](evidence/manifest-validation.json) を参照してください。

[16px配置見本](evidence/sample-map-16-preview.png)、[全形状](evidence/contact-sheet.png)、[土との16px比較](evidence/material-comparison-16.png)、[補正前後](evidence/source-adjustments.png) で形状と制約を確認できます。

NW1・NE2・SE4・SW8の四隅を指定し、1は砂地、0は草地です。ID0は草地、ID1〜14は境界、ID15は接続用全面砂漠、ID16は草地Bです。対角mask5/10は砂地を分離し、中央の草地を接続します。共有する角の材質が合う辺を手動で接続してください。現行のN/E/S/W自動接続ブラシとは別方式で、autotiles・animationsは空です。

32pxの全面砂漠は生成補完r001の外周16画素だけを調整した別候補です。16pxでは既存砂漠と画素一致します。草地A/Bの16pxも同一画素になります。大きな面では砂丘が反復し、回転形状では模様の向きも回転します。既存マップへの自動採用はありません。

```sh
python assets/tilesets/overworld-grass-desert-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-grass-desert-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-grass-desert-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは保存原画を使う読取検証です。`--output` はバッチ外の新規ディレクトリに限ります。正式採用とマップへの適用は別工程です。

[実ブラウザ検証](evidence/browser-validation.json)、[実行環境](evidence/browser-environment.json)、[16px素材管理画面](evidence/library-16.png)、[16px編集画面](evidence/editor-16.png) を保存しています。全34枚の選択・反復表示と配置の画素一致、代表10PNGの取得、各17枚の編集画面への受け渡しを確認しました。
