# 森林差分 r001

PR #72マージ後のmaster `8a8cd809d21dfa80f9844399fa7f8046476eef16` を基準に、[森林差分r001](./forest-variation-generated-r001.md) を制作・表示検証しました。既存森林をバイト保持し、新規疎林1種を追加。32px原稿・16px派生は各2種類の独立candidateです。素材管理は62コレクション、次は砂漠差分の最低2種類です。通行・遭遇率・ゲーム適用・正式採用は別工程です。

既存森林は元PNG2枚をバイト再利用し、出典とSHA-256を保存。元Manifest・ID・既存マップを保持します。新バッチID0は既存森林、ID1は新規疎林です。animations/autotilesは0です。

組込みimage_genを参照画像なし・不透明背景で1回使用。3つの分離した樹冠と草地の隙間を生成しました。[英語実送信プロンプトと日本語訳](../assets/tilesets/forest-variation-generated-r001/source/prompts.md)、原画、[変換設定](../assets/tilesets/forest-variation-generated-r001/source/conversion.json)を保存しています。

原画全体をBOX縮小して32pxへ、既存森林6色へのRGB最近色で減色。外周2pxを既存森林から固定。完成32pxをBOX縮小して16pxへ、同じ減色後に外周1pxを既存森林から固定。形状の描き足しなし。全画像は不透明、両寸法で2種類の画素内容です。固定前画像・外周マスク・変更座標と前後RGBAを保存しました。

各種3×3反復、24×18配置（単独反復・2×2混在・1セル混在）を保存。森林同士全組合せの上下・左右、既存草原A/Bの全4辺との接続、配置内の隣接辺を画素照合し不一致0。異種地形の角部材を追加したものではありません。

検証: 30ファイル再現一致と既存2PNGバイト保持、Manifest意味往復、各432セル、candidate・各2枚・animations/autotiles0。実Chromiumで全4PNG保存と画素一致、選択・反復・混在Canvas各4件一致、編集画面の名前・ID・全4PNG書出し一致。390px幅の横溢れ0、ページ例外・HTTP失敗0。ローカル関連Node111件・静的検査成功。GitHub全体CIはPRへ結果を記録します。

[素材・原画・証跡](../assets/tilesets/forest-variation-generated-r001/)。通行・遭遇率・ゲーム適用・正式採用は別工程です。

```sh
python assets/tilesets/forest-variation-generated-r001/scripts/reproduce.py --check
node assets/tilesets/forest-variation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/forest-variation-generated-r001/scripts/verify_browser.cjs
```
