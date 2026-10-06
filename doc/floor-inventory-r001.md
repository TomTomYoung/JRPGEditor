# 床差分の棚卸し r001

PR #75マージ後のmaster `7d6586cae74ea2e3d1f899f506b5c937bc1457ae` を基準に、[床差分の棚卸しr001](./floor-inventory-r001.md) を実施しました。両寸法とも石床3種類・木床1種類・ダンジョン床2種類。城内石床2種類は相互接続し、室内石床は別の接続系統です。最低数に対する不足は木床1種類・ダンジョン床1種類で、次は木床差分を追加します。素材管理66コレクションを保持し、通行・ゲーム適用・正式採用は別工程です。

## 数え方と結果

対象は室内・城内・ダンジョンの32px/16px各Manifestです。6Manifest・392枠から基本床の正確な名前を指定して12PNGを数え、壁・扉・家具・階段等380枠を除外しました。ファイル名や原画の枚数ではなく、寸法ごとの完成RGBAが同一かで重複を判定します。

| 床 | 32px / 16pxの異なる画像数 | 接続できる組 | 最低数 | 不足 |
|---|---:|---|---:|---:|
| 石床 | 3 / 3 | 城内2種、室内1種は別系統 | 2 | 0 |
| 木床 | 1 / 1 | 室内1種の自己反復 | 2 | 1 |
| ダンジョン床 | 2 / 2 | 基本・差分の2種 | 3 | 1 |

石床の最低数は、混在接続可能な城内2種でも達成しています。室内だけにさらに石床差分を足す作業は任意です。

| コレクション（末尾32/16） | ID | 素材名 | 原画 |
|---|---:|---|---|
| interior-generated-r001 | 0 | wood_floor | 室内wood-floor.png |
| interior-generated-r001 | 1 | stone_floor | 室内stone-floor.png |
| castle-generated-r001 | 0 | stone_floor | 室内stone-floor.pngの別切出し・色調整 |
| castle-generated-r001 | 1 | stone_floor_variant | 同原画の別切出し・色調整 |
| dungeon-generated-r001 | 0 | dungeon_floor | dungeon-floor.png |
| dungeon-generated-r001 | 1 | dungeon_floor_variant | 同原画の別切出し・色調整 |

城内2種は室内と原画を共有しますが、完成PNGはすべて異なるため3種類として数えます。16pxでも城内床の明るい面の配置、ダンジョン床の割れ目・斑模様の違いが残っています。[比較画像](../assets/tilesets/floor-inventory-r001/evidence/contact-sheet.png) は上段32px、下段16pxです。

## 接続検査

基本床6枚の全36組合せを各寸法で検査しました。東西・南北の外周RGBA、合計3,456辺画素を比較しています。全12PNGの自己反復は一致。城内2種、ダンジョン2種は各組内で一致しました。全候補間が一致するという判定ではありません。

室内石床→城内石床は32pxで東西12/32画素・南北20/32画素、16pxで東西8/16画素・南北12/16画素が不一致です。城内variantに対しても同じ外周差分です。地域をまたいで無条件に混在させず、別の接続系統として扱います。これは既存素材の棚卸し結果であり、今回は補正していません。

[全接続行列と画素ハッシュ](../assets/tilesets/floor-inventory-r001/inventory.json)、3×3反復12枚、地域別混在8枚、非互換石床の診断用混在2枚を保存しています。辺の一致は境界の画素条件で、見た目全体の自然さやゲーム上の通行を保証するものではありません。

## 出典と保持

基準commitのPNG・Atlas・Manifest・変換設定・英日プロンプト・catalogをSHA-256で固定し、PNGとAtlas切出しの画素一致を確認しました。生成原画3件はGitHubのディレクトリメタデータでパス・Git blob SHA・サイズを確認しています。原画のSHA-256は既存変換設定の記録値です。原画バイナリ自体の再取得・再生成は実施していません。

既存のPNG・Manifest・catalog・マップ・合成チップは変更しません。新規生成0、追加コレクション0です。次は木床1種、その後ダンジョン床1種の新規生成を行います。

## 検証

棚卸し出力26ファイルの再現一致。実Chromiumで既存6コレクションの基本床全12PNG保存・画素一致、選択/反復/地域配置Canvas各12件、編集画面のID・名前・全12PNG書出し一致を確認。390px横溢れ・ページ例外・HTTP失敗0。関連Node111件・静的検査成功。全体CIはPRへ記録します。

```sh
python assets/tilesets/floor-inventory-r001/scripts/audit.py --check
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/floor-inventory-r001/scripts/verify_browser.cjs
```

再現時は基準commitと同じ依存ファイルを使用します。棚卸し結果はその時点の内容を固定した記録です。
