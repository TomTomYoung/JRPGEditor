# 戦闘背景残り4題材 r001

制作日: 2026-10-08 (JST)
基準: PR #88反映後のmaster `bdfb3ba9d2d8c21e80336e883f8b351e61363248`
状態: 独立candidate、`user_approved=false`

[制作計画10.39](./asset-production-plan.md)に従い、砂漠・山・沼・城内を追加しました。初回の草原・森林・洞窟を保持し、最低7題材がcandidateで揃っています。今回8PNGと2コレクションを追加し、素材管理は80→82件。背景7題材の合計は14PNG・4コレクションです。ゲームへの正式採用や戦闘処理は含みません。

保存先: [`assets/battle/backgrounds/battle-background-remaining-generated-r001/`](../assets/battle/backgrounds/battle-background-remaining-generated-r001/)

## 素材と原画

| ID | 題材 | 640×480原稿 | 320×240派生 |
|---|---|---|---|
| 0 | desert / 砂漠 | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-640/source/desert.png) | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-320/source/desert.png) |
| 1 | mountain / 山 | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-640/source/mountain.png) | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-320/source/mountain.png) |
| 2 | swamp / 沼 | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-640/source/swamp.png) | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-320/source/swamp.png) |
| 3 | castle_interior / 城内 | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-640/source/castle_interior.png) | [PNG](../assets/battle/backgrounds/battle-background-remaining-generated-r001/generated-320/source/castle_interior.png) |

各背景全体を長方形1 tileとして保管します。Atlasは1列×4行（640×1920/320×960）、平面sampleは1×4セル。全面alpha255、今回4題材で共通32色、animations/autotilesは0です。`tileset`は現行素材管理へ渡す保管形式であり、反復地形や戦闘runtime対応を意味しません。

組込み`image_gen.imagegen`を題材ごとに1回、計4回使用しました。入力参照画像はなく、4版をすべて無変更で保存。原画は各1448×1086・RGBです。[generation.json](../assets/battle/backgrounds/battle-background-remaining-generated-r001/source/generation.json)にSHA256・実寸・生成出力名を記録し、`source/<subject>.prompt.en.txt` / `.ja.txt` に実送信した英語と日本語訳を残しました。日本語は翻訳で、別の生成要求ではありません。

## 変換と再現

| 題材 | 切出し範囲（右端・下端を含まない） | 切出し寸法 |
|---|---|---|
| desert | `[32,42,1416,1080)` | 1384×1038 |
| mountain | `[64,76,1384,1066)` | 1320×990 |
| swamp | `[72,0,1376,978)` | 1304×978 |
| castle_interior | `[24,35,1424,1085)` | 1400×1050 |

切出しはすべて4:3で、引き伸ばしません。中央の遠景/床壁の境界をy144/72付近へ合わせ、周囲の特徴を保持しました。自然な輪郭の起伏は残しています。

1. 切出し原画をBOXで640×480へ縮小。
2. 4原画の縮小像を縦に連結し、MEDIANCUT32で共通パレットを選択・固定。
3. 各640画像を固定パレットで減色。ディザなし、全面不透明。
4. 完成640画像からBOXで320×240へ縮小し、同じパレットで減色。

[conversion.json](../assets/battle/backgrounds/battle-background-remaining-generated-r001/source/conversion.json)と[palette.json](../assets/battle/backgrounds/battle-background-remaining-generated-r001/source/palette.json)が再現条件です。各PNGは21〜25色、今回8PNG全体の可視RGBは32色。初回3背景は元の32色を保持し、再減色していません。人物・UIも背景パレットへ変換しません。

[corrections.json](../assets/battle/backgrounds/battle-background-remaining-generated-r001/source/corrections.json)に8段階・計1,371,812変更画素を記録。段階別gzip JSONLは全変更の`[x,y,beforeRGBA,afterRGBA]`を含みます。座標は切出し・縮小後、減色直前の画像座標です。省略・サンプリングなし、gzip時刻0固定。手描き補正・AIPaint作画は0件です。

185出力を原画から再構築してバイト一致しました。301依存ファイルを基準Git blob/SHA256へ照合し、そのうち初回背景バッチの183ファイルはすべてバイト保持。[保持検証](../assets/battle/backgrounds/battle-background-remaining-generated-r001/evidence/previous-batch-preservation.json)を保存しています。

## 配置と見え方

[battle-layout.json](../assets/battle/backgrounds/battle-background-remaining-generated-r001/battle-layout.json)は初回の物理配置条件を継承したバッチ専用定義（`runtime_support=false`）です。元の初回定義は無変更で保持し、新バッチ名と題材だけを変えています。

320座標で水平基準y72、人物領域`[96,80,224,160)`、接地した可視alpha下端y152、飛行/浮遊タグはy132、下部UI`[16,168,304,232)`。640版はすべて2倍です。採用版40体の48/64px原寸とNEAREST整数2倍、既存UI16/32pxを使い、元PNG・alphaを変更しません。高精細rendered/640は使いません。

砂丘・大岩・水/葦・柱は上部/左右へ寄せ、中央は遮蔽物のない平地です。沼でも敵の足元は乾いており、沈み込みや水面反射を加えません。山/城内の石の目地は背景の模様で、当たり判定や段差の指定ではありません。人物・UI・文字・新たな人物影は背景PNGへ焼き込んでいません。

320版全40体×4題材の一覧、640版の小型・横長・浮遊・大型、実ブラウザ画面を目視しました。山の灰色の敵、砂漠の黄橙色の発光体は色の差が小さく、既存の輪郭・差し色も含めて確認しています。今回の単体・固定背景の確認で、任意の演出や複数敵での視認性を保証する判定ではありません。

[7題材の原寸比較](../assets/battle/backgrounds/battle-background-remaining-generated-r001/evidence/seven-theme-comparison-320.png)と[目視記録](../assets/battle/backgrounds/battle-background-remaining-generated-r001/evidence/visual-review.json)を保存。`evidence/contact-{640,320}-<subject>.png`の8枚に各40体を原寸で配置しています。代表/半透明の個別PNG、320組のRGBA hash、UIなし比較も保持します。見本ラベルは背景素材の外にあります。

[専用プレビュー](../assets/battle/backgrounds/battle-background-remaining-generated-r001/preview.html)では題材・寸法・人物・原寸/整数2倍・人物/UI/文字/ガイドを切り替えられます。

## 検証

| 検証 | 結果 |
|---|---|
| 基準依存 | 301ファイル一致。初回背景バッチ183ファイル、採用版40体、UI、36 HTML/src等を保持 |
| 再現 | 185出力のバイト一致 |
| Manifest / catalog | 2寸法・8PNG、ID/Atlas/sample/候補状態・意味往復成功。既存80collection保持、実catalog82件 |
| 配置 | 40体×2寸法×4題材=320ケース。人物/UI重複0 |
| Canvas | UIあり/なし640描画、552完全一致、88は既存半透明部だけRGB/channel最大1 |
| 差分の範囲 | 88描画合計23,086画素の丸め差。alpha/UI/半透明部以外の差分0 |
| 表示操作 | 2寸法×4題材×3人物/UI条件=24切替。原寸/整数2倍も確認 |
| 素材管理保存 | 全8PNGの復号画素一致、gallery/detail/sample確認。catalog応答差替えなし |
| 編集画面書出し | 全8PNGの復号画素一致、長方形canvas、90度回転拒否後clean保持 |
| ローカル回帰 | 関連Node73件・静的検査成功 |
| ブラウザ | Chromium153.0.8010.0、ページ例外0・HTTP失敗0 |

UIあり/なしの各320描画では、それぞれ276完全一致・44半透明限定の丸め差です。元PNGのalphaを変更して一致させてはいません。catalogの既存件数assertのみ80→82へ同期しました。全体Node/ブラウザCIのhead・run・完了結果はPR本文へ記録します。[集計](../assets/battle/backgrounds/battle-background-remaining-generated-r001/evidence/validation-summary.json)と各検証JSON/TAPを参照できます。

## 再実行と境界

repository rootで実行します。Python/Pillow版は変換設定に記録済み。ブラウザ検証にはPlaywrightとChromiumを用意し、必要なら`DQ1_CHROMIUM`、文字描画用の`DQ1_FONT_CSS`を指定します。

```sh
python assets/battle/backgrounds/battle-background-remaining-generated-r001/scripts/reproduce.py --check
node assets/battle/backgrounds/battle-background-remaining-generated-r001/scripts/verify_contract.mjs
node assets/battle/backgrounds/battle-background-remaining-generated-r001/scripts/verify_browser.cjs
node test/p0-static-check.mjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
```

`reproduce.py`の引数なし実行は当バッチの派生物だけを書き直します。原画、既存背景・人物・UI、catalog、runtimeは書き換えません。更新される文書/catalogの基準入力は不変snapshotで保持します。専用プレビューはrepository rootを`/DQ1Editor/`に割り当てたローカルHTTPで開けます。

素材管理gallery/detailは4:3を保持します。tileset編集の一覧/反復は正方形へ変形する既存制約があり、正本はPNG・Atlas・編集canvas・専用プレビュー。長方形90度回転は拒否されます。640pxは一般画像変換の512px上限へ通さず、バッチ変換とtileset編集/書出しで扱います。

次は制作計画10.40で戦闘effectの10用途、既存warp共用、寸法/基準点/透過/再生時間と初回範囲を確認します。状態icon、複数敵、rendered/640合成、影、視差・カメラ・アニメーション、遭遇地域、戦闘処理、正式採用・ゲーム適用は別工程です。
