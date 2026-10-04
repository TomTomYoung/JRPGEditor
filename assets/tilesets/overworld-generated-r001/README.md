# 生成フィールド補完 r001

2026-10-04制作。`desert`、`swamp`、`bridge_vertical`、`barrier` の4種を、画像生成→ドット化方式で追加したcandidateバッチです。各コレクション内のIDは順に0、1、2、3です。32px原稿と16px派生を分け、いずれも `candidate / user_approved: false` としています。

制作基準は master `245533d517f977969574d231945f9c9791179d88` です。既存の比較4コレクション、旧overworld86枚、既定マップは保持しています。既存マップへの採用は別の操作です。

[制作・検証記録](../../../doc/overworld-generated-r001.md)に、手順、各素材の評価、確認範囲、次の不足を記録しています。

![32pxと16px、反復配置](evidence/contact-sheet.png)

`source/generated/` は生成器のPNG原画4枚です。英語の実行プロンプトと日本語訳は `source/prompts/`、全画面の切り出し座標と原画SHA-256は `source/extraction.json`、生成経路は `source/generation.json` にあります。

`generated-32/` と `generated-16/` は各4枚の個別PNG、Manifest、Atlas、制作情報、8×8の反復見本JSON/PNGです。元画像参照の `*_repository_path` はリポジトリルートからの相対パスです。Atlasやsource PNGは各Manifestからの相対パスです。

`evidence/` には、接続調整前32px、変更画素の全記録、画素検証、Manifest検証、ブラウザ検証、実画面、反復と既存色の確認画像があります。

保存済み原画からの再現確認は読み取り専用です。

```bash
python assets/tilesets/overworld-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-generated-r001/scripts/verify_manifest.mjs
```

Python 3.10以上、Pillow、NumPyを使います。検証時はPillow 12.3.0、NumPy 2.3.5でした。PNGの圧縮バイト列ではなくRGBA画素で一致を確認します。出力する場合は、バッチ外の未作成パスを指定します。

```bash
python assets/tilesets/overworld-generated-r001/scripts/reproduce.py --output /tmp/dq1-overworld-r001-rebuild
```

ブラウザ検証スクリプトはPlaywrightとChromiumを使い、ローカルHTTPで実アプリを起動します。検証記録とスクリーンショットを `evidence/` へ更新します。`DQ1_CHROMIUM` は必要な環境だけで指定します。

```bash
node assets/tilesets/overworld-generated-r001/scripts/verify_browser.cjs
```

再生成した別原画は別revisionに保存します。この原画と比較バッチを上書きしません。
