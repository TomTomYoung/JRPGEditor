# 砂漠差分 r001

PR #73マージ後のmaster `66155ad3594ebc13a9837fe34dfe2c3c29cd6738` を基準に、[砂漠差分r001](./desert-variation-generated-r001.md) を制作・表示検証しました。既存砂漠をバイト保持し、弧状砂丘1種を追加。32px原稿・16px派生は各2種類の独立candidateです。素材管理64コレクション、次は山差分の最低3種類です。通行・遭遇率・ゲーム適用・正式採用は別工程です。

統合フィールドの既存desert_connectedは元PNG2枚をバイト再利用し、出典とSHA-256を保存。元Manifest・ID・既存マップを保持します。新バッチID0は既存砂漠、ID1は新規弧状砂丘です。animations/autotilesは0です。

組込みimage_genを参照画像なし・不透明背景で1回使用。幅広い弧状の砂丘2本と隙間を生成しました。[英語実送信プロンプトと日本語訳](../assets/tilesets/desert-variation-generated-r001/source/prompts.md)、原画、[変換設定](../assets/tilesets/desert-variation-generated-r001/source/conversion.json)を保存しています。

原画全体をBOX縮小して32pxへ、既存砂漠2色へのRGB最近色で減色。外周2pxを既存砂漠から固定。完成32pxをBOX縮小して16pxへ、同じ減色後に外周1pxを既存砂漠から固定。形状描き足しなし。全画像は不透明、両寸法で2種類の画素内容です。固定前画像・外周マスク・変更座標と前後RGBAを保存しました。

再レビューで、16pxの弧状筋の判別を確認しました。単独反復では弧の周期が目立つため、既存砂漠との混在用差分として扱います。外周固定による変更画素は両寸法とも0で、生成・縮小段階から外周色が一致していました。

各種3×3反復、24×18配置（単独反復・2×2混在・1セル混在）を保存。全4組合せの上下・左右384辺画素、配置内の隣接辺39,456画素、合計39,840画素を照合して不一致0。既存外周を保持するため、草／砂漠境界の既存接続を維持します。異種地形の角部材の追加は別工程です。

検証: 30ファイル再現一致と既存2PNGバイト保持、Manifest意味往復、各432セル、candidate・各2枚・animations/autotiles0。実Chromiumで全4PNG保存と画素一致、選択・反復・混在Canvas各4件一致、編集画面の名前・ID・全4PNG書出し一致。390px幅の横溢れ0、ページ例外・HTTP失敗0。ローカル関連Node111件・静的検査成功。GitHub全体CIはPRへ結果を記録します。

[素材・原画・証跡](../assets/tilesets/desert-variation-generated-r001/)。通行・遭遇率・ゲーム適用・正式採用は別工程です。

```sh
python assets/tilesets/desert-variation-generated-r001/scripts/reproduce.py --check
node assets/tilesets/desert-variation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/desert-variation-generated-r001/scripts/verify_browser.cjs
```
