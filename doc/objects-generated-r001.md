# マップ物体 r001

更新日: 2026-10-06 (JST)

PR #64マージ後のmaster `72f2dcbbef103ed37ab7c7a83530e85bf8a88a96` を基準に、宝箱閉・開、転移マーカー、汎用イベント物体を32px原稿・16px派生の各4枚として制作しました。既存8用途を参照し、物体12用途を対応付けました。全素材はcandidate、user_approvedはfalse、素材管理は50コレクションです。

## 原画・変換

保存先は `assets/objects/objects-generated-r001/` です。[英語プロンプトと日本語訳](../assets/objects/objects-generated-r001/source/prompts.md)、[原画・参照PNGのSHA256と変換条件](../assets/objects/objects-generated-r001/source/conversion.json)、[ID対応](../assets/objects/objects-generated-r001/id-mapping.json) を保存しました。

組込み画像生成を3回使用しました。宝箱の閉・開を同じシートに生成し、転移マーカーと巻物付き石台をそれぞれ別画像に生成しました。モデル識別子は非公開です。

原画アルファ200以上を採用し、縦横比を保持したBOX縮小、アルファ128以上の二値化、共通24色への減色を行います。透明画素のRGBAはすべて0です。宝箱は32pxセル内で幅26px、足元y30、イベント物体は幅24px、足元y30です。転移マーカーは床上の低い円盤として幅28px、底辺基準y26としています。全画像に透明外周を残します。16pxは完成32pxからBOX縮小して同じパレットへ減色します。

宝箱は開状態のy21以降を閉状態と共通化し、正面下部と足を固定しました。16pxではy11以降の一致を検証しています。[補正画素記録](../assets/objects/objects-generated-r001/evidence/pixel-validation.json) と補正前PNGを保持します。上部は蓋と内部の状態差分です。閉・開を時間で反復させるアニメーションは定義していません。

```text
0 chest_closed          宝箱・閉
1 chest_open            宝箱・開
2 warp_marker           転移マーカー・静止
3 quest_object_generic  封印巻物と低い石台
```

[32px一覧](../assets/objects/objects-generated-r001/evidence/atlas-32-preview.png) と [16px一覧](../assets/objects/objects-generated-r001/evidence/atlas-16-preview.png) を保存しています。16pxでは転移マーカーの中央模様や封蝋の紋章、錠前の細部は省略されます。大きな色面と形で用途を区別する候補です。転移先、封書の内容、取得方法などのシナリオは設定していません。

## 12用途の参照

[role-mapping.json](../assets/objects/objects-generated-r001/role-mapping.json) に、新規4用途と再利用8用途を32px・16pxごとに記録しています。独立した物体atlasへ登録するのは新作4枚だけです。再利用側は各寸法20バリエーションであり、20種類の新作ではありません。

```text
chest_closed / chest_open      新規物体 ID0 / ID1
warp_marker                    新規物体 ID2
quest_object_generic           新規物体 ID3
sign_generic                   town ID382
shop_sign / inn_sign / healer_sign  town ID383 / ID384 / ID385
door_closed / door_open         town ID340 / ID341
                               interior・castle・dungeon ID50 / ID51
stairs_up                      castle ID112〜119、dungeon ID100〜107
stairs_down                    castle ID120〜127、dungeon ID108〜115
```

階段は各床バリエーションにつき連続4枚を左上・右上・左下・右下の2×2で組み立てます。32pxチップなら64×64px、16pxなら32×32pxです。扉は地域別に使い分けます。参照JSONは元のコレクション・Manifest・ID・PNGパス・配置寸法・アルファの有無を記録します。背景込み画像を透過物体として扱わず、配置先の地域と床を合わせます。参照素材の元PNGは変更していません。

[32px再利用見本](../assets/objects/objects-generated-r001/evidence/reused-roles-32.png) と [16px再利用見本](../assets/objects/objects-generated-r001/evidence/reused-roles-16.png) は左から汎用看板・店・宿・治療所看板・閉扉・開扉・上階段・下階段です。扉は町、階段は城のfloor0を代表表示し、他の地域・床差分も参照JSONで保持しています。

## 配置比較と検証

[32px地域比較](../assets/objects/objects-generated-r001/evidence/context-comparison-32.png) と [16px地域比較](../assets/objects/objects-generated-r001/evidence/context-comparison-16.png) はフィールド・町・室内・城内・ダンジョンです。左から宝箱閉・開・転移マーカー・巻物石台を置き、それぞれ右隣へ主人公を配置して実寸を比較しました。表示比較用であり、ゲーム上の当たり判定やイベントを実装したマップではありません。

原画と参照ファイルから44ファイルを再生成し、PNGの全画素とJSONを比較しました。24色以内、二値透過、透明RGB、外周余白、足元、宝箱下部の一致と上部の差を確認しています。

[Manifest検証](../assets/objects/objects-generated-r001/evidence/manifest-validation.json) は往復変換、各4枚、アニメーション0、オートタイル0、12用途の充足、再利用20バリエーションの全ID・パス・PNG寸法と1セル／2×2対応を検証します。

[ブラウザー検証](../assets/objects/objects-generated-r001/evidence/browser-validation.json) は実HTTP・Chromiumで全8PNGの保存画素と透過、選択・反復Canvasの画素、静的配置見本の画素、原画・変換設定・プロンプト・再利用PNGの取得、編集画面への各4枚の受渡しとアニメーション0を確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0です。

ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRへ記録します。

```sh
python assets/objects/objects-generated-r001/scripts/reproduce.py
node assets/objects/objects-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/objects/objects-generated-r001/scripts/verify_browser.cjs
```

再現はPillow・NumPyを使用し、既定は読取検証です。`--output` はバッチ外の新規ディレクトリへ出力し、画像生成を再呼出ししません。画面検証にはPlaywright・Chromium・日本語フォントが必要です。

報酬、開封済み状態、接触判定、転移先、イベント発火、正式採用は別工程です。次は [5地域の最小構成マップ検証](./asset-production-plan.md#1016-次バッチ-5地域の最小構成マップ検証) へ進みます。
