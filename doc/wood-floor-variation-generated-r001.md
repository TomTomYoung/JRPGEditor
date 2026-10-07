# 木床差分 r001

PR #76マージ後のmaster `1fd391d2d77f7b58ff3281d4f17a46ba596de45b` を基準に、[木床差分r001](./wood-floor-variation-generated-r001.md) を制作・表示検証しました。既存wood_floorをバイト保持し、節と木目の差分1種を追加。32px原稿・16px派生は各2種類の独立candidateです。素材管理68コレクション、次はダンジョン床差分の最低3種類です。家具との合成・既存マップ適用・通行・正式採用は別工程です。

室内の既存wood_floor（元ID0）は元PNG2枚をバイト再利用し、出典とSHA-256を保存。元Manifest・既存マップを保持します。新バッチID0は既存木床、ID1は節と木目の差分です。animations/autotilesは0です。

組込みimage_genで既存木床を参照した編集を1回実施。参照画像は既存32pxをnearestで512pxへ拡大したものです。上段に節、下段に木目の筋を持つ新しい原画を生成しました。[英語実送信プロンプトと日本語訳](../assets/tilesets/wood-floor-variation-generated-r001/source/prompts.md)、参照画像、原画、[変換設定](../assets/tilesets/wood-floor-variation-generated-r001/source/conversion.json)を保存しています。

## 変換と板目の保持

全原画をBOX縮小して32pxへ、既存32px木床の4色へRGB最近色で減色。外周2pxに加え、元画像の最暗色#202d36の画素と中央15〜16行目を固定します。固定対象は348画素、実際の補正は15画素です。完成32pxをBOX縮小して16pxへ、既存16pxの6色で減色。32px固定マスクを2×2単位のORで縮め、外周1pxと合わせて既存16pxへ固定します。固定対象は113画素、補正は5画素です。

固定前32px・両寸法のマスク・補正座標と前後RGBAを保存。模様の描き足しは行いません。完成画像は元に対して32pxで194画素、16pxで40画素が異なります。同じ元色が新画像内で複数色に分かれることを検査し、単なる一括色置換ではないと確認しました。32pxの節の細い輪郭は16pxでは簡略化されますが、木目の筋の配置が残り、既存と判別できます。

## 接続・検証

各種3×3反復、24×18配置（単独反復・2×2混在・1セル混在）を保存。全4組合せの上下・左右384辺画素、配置内の隣接辺39,456画素、合計39,840画素が一致しました。保護した継ぎ目・板端は両寸法とも不一致0です。

31ファイル再現一致、既存2PNGバイト保持、全4PNG不透明、Manifest意味往復、各432セル、candidate・各2枚・animations/autotiles0を検査。実Chromiumで全4PNG保存と画素一致、選択・反復・混在Canvas各4件、編集画面の名前・ID・全4PNG書出し一致を確認。390px横溢れ・ページ例外・HTTP失敗0。関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

[素材・原画・証跡](../assets/tilesets/wood-floor-variation-generated-r001/)。次はダンジョン床1種の追加です。家具との合成・既存マップ適用・通行・正式採用は別工程です。

```sh
python assets/tilesets/wood-floor-variation-generated-r001/scripts/reproduce.py --check
node assets/tilesets/wood-floor-variation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/wood-floor-variation-generated-r001/scripts/verify_browser.cjs
```
