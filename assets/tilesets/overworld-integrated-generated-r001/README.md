# Generated overworld integration r001

保存済みの生成candidateを統合した32px原稿・16px派生です。各172枚、代表94枚、31アニメーション、2種類のbitmask-4定義を持ちます。状態はcandidateで、正式採用・既存マップへの適用はしていません。

[制作・検証記録](../../../doc/overworld-integrated-generated-r001.md) に選択元、ID、辺の保証範囲、未対応事項と再現手順を記載しています。新規の画像生成は0回です。元画像とプロンプトは各元バッチへ追跡でき、344PNGのうち341枚は元ファイルとバイト一致します。

[16px配置ループ](evidence/sample-map-16-loop.gif)、[32px配置ループ](evidence/sample-map-32-loop.gif)、[16px代表一覧](evidence/representatives-16.png) を確認できます。

[integration.json](source/integration.json) が選択・変換・508依存ハッシュ、[id-mapping.json](id-mapping.json) が元collection/IDとの対応、[corner-layout-rules.json](corner-layout-rules.json) が四隅指定の手動配置規則です。水際と道路のN/E/S/W方式とは区別してください。

静止橋は直線岸に隣接する水の全4位相と辺が一致します。橋下の水アニメーション、角の岸、1マス両岸橋、水際の任意の斜め内角、3種地形交点、結界と草地の遷移は含みません。

```sh
python assets/tilesets/overworld-integrated-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-integrated-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-integrated-generated-r001/scripts/verify_browser.cjs
```

PythonはPillowとNumPy、実画面検証はPlaywrightとChromiumを使用します。既定の再現処理は元ファイルを変更しません。
