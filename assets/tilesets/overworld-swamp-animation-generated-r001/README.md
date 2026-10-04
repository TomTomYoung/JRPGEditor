# Overworld swamp animation generated r001

沼の追加2フレームを生成→ドット化したcandidateです。f0は生成補完r001の静止画を保持し、f1・f2を追加しました。32px/16px各3枚、各1アニメーション、300ms×3コマの900msループです。既存マップへ自動採用していません。

[制作・検証記録](../../../doc/overworld-swamp-animation-generated-r001.md)、[英語プロンプトと日本語訳](source/prompts.md)、[変換・マスク設定](source/conversion.json)、[32px Manifest](generated-32/manifest.json)、[16px Manifest](generated-16/manifest.json)、[画素検証](evidence/pixel-validation.json)、[ブラウザ検証](evidence/browser-validation.json) を保存しています。

[16px配置ループGIF](evidence/sample-map-16-loop.gif) と [コマ比較](evidence/contact-sheet.png) で確認できます。暗い沼の色調を維持し、16pxでは各切り替えで4〜6画素の反射が変化します。土・草・外周は固定です。異種地形との接続は後続です。

```sh
python assets/tilesets/overworld-swamp-animation-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-swamp-animation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-swamp-animation-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読み取り検証です。`--output` はバッチ外の新規ディレクトリに限ります。原画、参照、固定マスク、全変更画素、個別PNG、Manifest/Atlas、配置PNG/GIF、画面証跡、ハッシュを保持しています。
