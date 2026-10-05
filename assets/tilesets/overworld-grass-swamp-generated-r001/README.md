# Overworld grass/swamp static boundary r001

草／沼の静止境界14形状を生成 → ドット化したcandidateです。4原画の回転展開、全面沼の接続調整1枚、既存草地A/Bの2枚を、32px原稿・16px派生の各17枚へまとめました。全34個別PNGと、水面／固定の68マスクを保存しています。

[制作・検証記録](../../../doc/overworld-grass-swamp-generated-r001.md)、[英日プロンプト](source/prompts.md)、[変換設定](source/conversion.json)、[生成呼出情報](source/generation.json)、[配置規則](corner-layout-rule.json)、[32px Manifest](generated-32/manifest.json)、[16px Manifest](generated-16/manifest.json)、[画素検証](evidence/pixel-validation.json)、[Manifest検証](evidence/manifest-validation.json) を参照してください。

[16px配置見本](evidence/sample-map-16-preview.png)、[全形状](evidence/contact-sheet.png)、[草・土・水面との比較](evidence/material-comparison-16.png)、[補正前後](evidence/source-adjustments.png)、[水面マスク](evidence/water-mask-review.png) で確認できます。

NW1・NE2・SE4・SW8の四隅を指定し、1は沼、0は草地です。ID0は草地、ID1〜14は境界、ID15は接続用全面沼、ID16は草地Bです。対角mask5/10は沼を分離し、中央の草をつなぎます。共有する角の材質が一致する辺を手動で接続します。現行N/E/S/W自動接続ブラシとは別方式で、autotilesとanimationsは空です。

全面沼は既存f0の外周を調整した別候補で、32pxで162画素、16pxで36画素が変わります。元の沼・沼本体3コマは保持し、本セットの連続配置にはswamp_connectedを使います。草地A/Bの16pxは同一画素です。大きな面では模様が反復します。

水面・固定マスクは後続の生成位相を受け入れる範囲の準備で、追加位相f1/f2は未制作です。草・泥・葦・外周は固定し、可動範囲を保守的な水たまり内の水色に限定しています。既存マップへの自動採用はありません。

```sh
python assets/tilesets/overworld-grass-swamp-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-grass-swamp-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-grass-swamp-generated-r001/scripts/verify_browser.cjs
```

再現の既定動作は読取検証です。`--output` はバッチ外の新規ディレクトリに限ります。[ブラウザ検証](evidence/browser-validation.json)、[実行環境](evidence/browser-environment.json)、[16px素材管理画面](evidence/library-16.png)、[16px編集画面](evidence/editor-16.png) を保存しています。
