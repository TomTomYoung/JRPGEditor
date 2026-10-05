# Overworld grass/swamp boundary animation r001

草／沼境界14形状と接続用全面沼の15ループを、300ms×3コマで保存したcandidateです。32px原稿・16px派生は各47枚（境界追加28、全面沼位相調整2、静止f0・草地再利用17）です。静止版と既存沼本体3コマは保持しています。

[制作・検証記録](../../../doc/overworld-grass-swamp-animation-generated-r001.md)、[英日プロンプト](source/prompts.md)、[変換設定](source/conversion.json)、[生成記録](source/generation.json)、[配置規則](corner-layout-rule.json)、[32px Manifest](generated-32/manifest.json)、[16px Manifest](generated-16/manifest.json)、[画素検証](evidence/pixel-validation.json)、[Manifest検証](evidence/manifest-validation.json) を参照してください。

[16px拡大ループ](evidence/canonical-loops-16.gif)、[16px配置ループ](evidence/sample-map-16-loop.gif)、[32px配置ループ](evidence/sample-map-32-loop.gif)、[3コマ比較](evidence/contact-sheet.png)、[素材管理画面](evidence/library-16.png)、[編集画面](evidence/editor-16.png)、[実ブラウザ検証](evidence/browser-validation.json) を保存しています。

四隅NW1・NE2・SE4・SW8で1が沼、0が草地です。ID0〜16は静止版と同じ、境界f1は17〜30、f2は31〜44、全面沼f1/f2は45/46です。共有角が一致する辺を手動で接続し、対角mask5/10は沼を分離して中央の草をつなぎます。現行N/E/S/W自動ブラシとは別方式で、autotilesは空です。

組込みimage_genを11回使用し、8原画を採用しました。縮小で位相や片側水面の変化が消えた初稿3枚も保存しています。静止f0・固定マスク・草泥葦・外周を保持し、生成された水色だけを水面マスク内へ適用しました。完成32pxから16pxを派生しています。小領域の変化は1〜数画素で、同じ模様・位相が反復します。

全15ループの3コマ差、両水たまりの変化、全位相の対応辺と配置の412,704画素、f0・固定領域の維持、全90コマ表示と配置再生、代表30PNG取得を検証しました。正式採用と既存マップ適用は別工程です。

```sh
python assets/tilesets/overworld-grass-swamp-animation-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-grass-swamp-animation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-grass-swamp-animation-generated-r001/scripts/verify_browser.cjs
```

再現は静止版の保存ファイルを検証してから行います。既定は読取検証、`--output` はバッチ外の新規ディレクトリに限ります。
