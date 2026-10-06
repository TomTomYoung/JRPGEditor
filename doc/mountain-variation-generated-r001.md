# 山差分 r001

PR #74マージ後のmaster `da8d1b82218de3091d5cabfe1b5deff57612e2e9` を基準に、[山差分r001](./mountain-variation-generated-r001.md) を制作・表示検証しました。既存山をバイト保持し、双峰と幅広い稜線の2種を追加。32px原稿・16px派生は各3種類の独立candidateです。素材管理66コレクション、次は石・木・ダンジョンの床差分の棚卸しです。通行・遭遇率・ゲーム適用・正式採用は別工程です。

統合フィールドの既存mountain（元ID3）は元PNG2枚をバイト再利用し、出典とSHA-256を保存。元Manifest・ID・既存マップを保持します。新バッチID0は既存山、ID1は双峰、ID2は幅広い稜線です。animations/autotilesは0です。

組込みimage_genで新規生成2回、稜線の編集1回を実施。[英語実送信プロンプトと日本語訳](../assets/tilesets/mountain-variation-generated-r001/source/prompts.md)、原画3枚、[変換設定](../assets/tilesets/mountain-variation-generated-r001/source/conversion.json)を保存しています。稜線初回は16pxで岩の列に見えたため、中央峰を高くした改版を採用しました。初回原画と不採用理由・ハッシュも残します。

各最終原画全体をBOX縮小して32pxへ、既存山9色へのRGB最近色で減色。外周2pxを既存山から固定。完成32pxをBOX縮小して16pxへ、同じ減色後に外周1pxを既存山から固定。形状描き足しなし。全画像は不透明、両寸法で3種類の画素内容です。固定前画像・外周マスク・変更座標と前後RGBAを保存。今回は原画の減色段階で既存外周と一致したため、外周固定による変更は両寸法0画素です。

各種3×3反復、24×18配置（単独反復・2×2混在・1セル混在）を保存。山同士全9組合せの上下・左右と既存草原A/Bへの全4辺で2,016辺画素、配置内の隣接辺39,456画素、合計41,472画素を照合して不一致0。独立した山の記号として置く手動差分です。山肌をセル境界で連続させる地形面用部材は追加していません。

検証: 35ファイル再現一致と既存2PNGバイト保持、Manifest意味往復、各432セル、candidate・各3枚・animations/autotiles0。実Chromiumで全6PNG保存と画素一致、選択・反復・混在Canvas各6件一致、編集画面の名前・ID・全6PNG書出し一致。390px幅の横溢れ0、ページ例外・HTTP失敗0。ローカル関連Node111件・静的検査成功。GitHub全体CIはPRへ結果を記録します。

[素材・原画・証跡](../assets/tilesets/mountain-variation-generated-r001/)。次は既存の床差分を実画素で棚卸しして不足数を確定します。通行・遭遇率・ゲーム適用・正式採用は別工程です。

```sh
python assets/tilesets/mountain-variation-generated-r001/scripts/reproduce.py --check
node assets/tilesets/mountain-variation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/mountain-variation-generated-r001/scripts/verify_browser.cjs
```
