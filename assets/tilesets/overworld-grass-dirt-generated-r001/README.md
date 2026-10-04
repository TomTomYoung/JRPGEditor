# Overworld grass/dirt generated r001

草／土の境界14形状を生成→ドット化したcandidateです。4原画を回転して展開し、比較版の土を外周だけ調整した1枚と、既存草地A/Bの2枚を加えています。32px原稿・16px派生の各17枚、合計34個別PNGです。既存マップへ自動採用していません。

[制作・検証記録](../../../doc/overworld-grass-dirt-generated-r001.md)、[英語プロンプトと日本語訳](source/prompts.md)、[変換・辺補正設定](source/conversion.json)、[手動配置ルール](corner-layout-rule.json)、[32px Manifest](generated-32/manifest.json)、[16px Manifest](generated-16/manifest.json)、[画素検証](evidence/pixel-validation.json)、[ブラウザ検証](evidence/browser-validation.json) を保存しています。

[16px配置見本](evidence/sample-map-16-preview.png) と [原寸・拡大比較](evidence/contact-sheet.png) で確認できます。四隅の材質をNW1・NE2・SE4・SW8で指定し、共有する角の材質が一致する辺を手動でつなぎます。1が土、0が草。ID0は全面草、1〜14は境界、15は全面土、16は草地Bです。対角mask5/10の土は分離し、中央の草がつながります。

現行のN/E/S/W近傍によるbitmask-4自動ブラシとは別方式です。Manifestのautotiles・animationsは空です。配置用cornerルールは参考メタデータとして保持します。連続した全面土には `dirt_connected` を使用します。16pxでは既存草地A/Bが同一画素になり、土の接続調整も元の16pxと同じ画素になります。

```sh
python assets/tilesets/overworld-grass-dirt-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-grass-dirt-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-grass-dirt-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読み取り検証です。`--output` はバッチ外の新規ディレクトリに限ります。原画・参照・全変更画素・辺の座標写像・回転角度・PNG/Manifest/Atlas・配置・画面証跡・ハッシュを保持しています。
