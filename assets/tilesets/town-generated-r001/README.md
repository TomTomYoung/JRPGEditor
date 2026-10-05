# town-generated-r001

町の最低18用途のcandidateです。32px原稿・16px派生、各158枚、代表110枚、水16ループ、4種類の4近傍autotileを収録します。`user_approved: false`。既存マップやサービス処理は変更していません。

制作方法、部材ID、接続の保証範囲、検証方法は [制作doc](../../../doc/town-generated-r001.md) にまとめています。

[32px Manifest](./generated-32/manifest.json) / [16px Manifest](./generated-16/manifest.json)

[16px配置ループ](./evidence/sample-map-16-loop.gif) / [建物組み立て](./evidence/building-assembly.png) / [扉・看板](./evidence/doors-and-services.png)

[英語プロンプト・日本語訳](./source/prompts.md) / [変換と依存ハッシュ](./source/conversion.json) / [出典ID対応](./id-mapping.json) / [18用途](./usage-map.json) / [配置ルール](./building-layout-rules.json)

組込み画像生成14回、採用原画13枚、保持初稿1枚。原画はsource/generated、英日プロンプトはsource/promptsに保存しています。178PNGは上流とバイト一致です。各69枠は生成原画のマスク合成・接続調整65枠と、既存原画からの木の再処理4枠です。16pxは完成32pxからの派生です。

```sh
python assets/tilesets/town-generated-r001/scripts/reproduce.py
node assets/tilesets/town-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/town-generated-r001/scripts/verify_browser.cjs
```

再現は既定で読取検証だけを行います。PNG、GIF、JSONを再構成して照合します。新規出力は `--output /new/external/path` を指定します。PillowとNumPy、画面検証にはPlaywrightとChromiumが必要です。
