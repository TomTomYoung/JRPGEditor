# ダンジョン床差分 r001

PR #77マージ後のmaster `68bf2a1171f6ec49c479a6dcfdcb36bbd32a518f` を基準に、[ダンジョン床差分r001](./dungeon-floor-variation-generated-r001.md) を制作・表示検証しました。既存床2種をバイト保持し、割れ目と摩耗の差分1種を追加。32px原稿・16px派生は各3種類の独立candidateです。素材管理70コレクション、次は壁の損傷・苔差分に向けた棚卸しと方式整理です。階段等との合成・既存マップ適用・通行・正式採用は別工程です。

既存dungeon-generated-r001の元ID0 dungeon_floor、元ID1 dungeon_floor_variantは各寸法のPNG4枚をバイト単位で再利用し、出典とSHA-256を保存しました。新バッチのID0/1も対応を保ち、ID2 dungeon_floor_wornを追加。元Manifest・既存マップは保持し、animations/autotilesは0です。

## 原画と変換

組込みimage_genで既存床を参照した編集を1回実施しました。参照画像は既存32pxをnearestで512pxへ拡大したものです。斜めの割れ目、欠けた縁、摩耗跡を持つ1254×1254の不透明な原画を生成し、そのまま保存。[英語実送信プロンプトと日本語訳](../assets/tilesets/dungeon-floor-variation-generated-r001/source/prompts.md)、参照画像、原画、[変換設定](../assets/tilesets/dungeon-floor-variation-generated-r001/source/conversion.json)を保持しています。

全原画をBOX縮小して32pxへ、既存32px床2種の5色へRGB最近色で減色。外周2px（240画素）を元床へ固定します。完成32pxをBOX縮小して16pxへ、既存16px床2種の6色へ減色し、外周1px（60画素）を元16pxへ固定します。両寸法とも固定前から外周が一致したため、実補正は0画素です。固定前32px、固定マスクと空の補正配列を保存しました。模様の描き足しは行いません。

新規素材は元床と32px127画素・16px35画素が異なります。同じ元色が新画像内で複数色に分かれることを検査し、単なる一括色置換ではないと確認しました。32pxでは割れ目の縁と摩耗、16pxでは簡略化した割れ目と内側の明暗配置が残ります。細い縁は縮小で弱まりますが、既存2種と新規1種は両寸法で異なる画素内容です。

## 接続と表示検証

3種類それぞれの3×3反復、24×18配置（上段は単独反復、中段は2×2混在、下段は1セル混在）を保存。全9組合せの上下・左右864辺画素、配置内の隣接辺39,456画素、合計40,320画素が一致しました。固定外周も全種不一致0です。壁・階段等との合成はこの床単体の接続検査に含めません。

35ファイル再現一致、元PNG4枚のバイト保持、全6PNG不透明、Manifest意味往復、各432セル、candidate・各3枚・animations/autotiles0を確認。実Chromiumで全6PNG保存と画素一致、選択・反復・混在Canvas各6件、編集画面の名前・ID・全6PNG書出し一致を検証しました。390px横溢れ・ページ例外・HTTP失敗0。関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

[素材・原画・証跡](../assets/tilesets/dungeon-floor-variation-generated-r001/)。床棚卸しr001はPR #75時点の記録として保持し、今回の追加を不足一覧と制作計画へ反映しています。次は壁の損傷・苔差分に向けた棚卸しと方式整理です。

```sh
python assets/tilesets/dungeon-floor-variation-generated-r001/scripts/reproduce.py --check
node assets/tilesets/dungeon-floor-variation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/dungeon-floor-variation-generated-r001/scripts/verify_browser.cjs
```
