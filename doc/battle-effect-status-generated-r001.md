# 強化・弱化エフェクト r001

制作日: 2026-10-10 (JST) · 基準master `8e47091cad9dccc430ee2b6ff0d45d96b575dc90`（PR #93反映後）

**強化・弱化の各4コマ、64px原稿／32px派生、計16PNGをcandidate制作しました。** 組込み画像生成3回（新規2回＋弱化の位置修正1回）、全原画3版を保持しています。素材管理は86→88件、`user_approved=false`です。

保存先: [`assets/battle/effects/battle-effect-status-generated-r001/`](../assets/battle/effects/battle-effect-status-generated-r001/)

[64px Manifest](../assets/battle/effects/battle-effect-status-generated-r001/generated-64/manifest.json) · [32px Manifest](../assets/battle/effects/battle-effect-status-generated-r001/generated-32/manifest.json) · [専用preview](../assets/battle/effects/battle-effect-status-generated-r001/preview.html) · [原画・実送信英日プロンプト](../assets/battle/effects/battle-effect-status-generated-r001/source/prompts.md)

| 用途 | 形と動き | 基準点64／32 | 時間 |
|---|---|---|---|
| buff / 強化 | 金色の開いた上向き山形と縦の光条が上昇 | (32,48)／(16,24)、可視alpha下端 | 160ms×4＝640ms |
| debuff / 弱化 | 青灰色の途切れた線と下向き山形が下降 | (32,32)／(16,16)、可視alpha矩形中心 | 120ms×4＝480ms |

各寸法8枚。ID0〜3が強化、4〜7が弱化。4列×2行Atlas（256×128／128×64）、sample4×2、各2非ループanimation・autotile0です。

![完成32px・4倍](../assets/battle/effects/battle-effect-status-generated-r001/evidence/atlas-32-4x.png)

## 原画と変換

弱化の初版はf1→f2で可視画素重心が410.64→380.79へ戻っていたため不採用。画像生成の編集でf1位置を上げた第2版を選択し、修正前後の全RGBA差分も保存しました。編集で他コマも再生成されており、初版との画素保持は主張しません。

原画1254×1254を固定627×627の2×2格子で切り出し、alpha128で二値化→共通56×56 BOX→64セルの(4,4)へ配置→減色。完成64からBOX32を派生し、同じパレットへ減色します。全コマ共通の縮尺・配置で、コマ別の再中心合わせをしていません。余白は64で4px以上、32で2px以上です。

16色を強化8色／弱化8色へ割り当て、二値alpha・透明RGB0・ディザなし。弱化の中間色が初期32pxで暗かったため、64px準備画像のRGBだけを`min(255, round(1.35×channel)+20)`で持ち上げ、原画由来8色を再選定しました。形・alphaは保持し、初期パレットと比較図も残しました。前6用途は再減色していません。

手描き追加・AIPaint使用0。変換・原画編集差分の29段階、全403,787変更画素を座標／前後RGBA付きgzip JSONLへ保存。125出力のバイト再現を確認しました。[設定](../assets/battle/effects/battle-effect-status-generated-r001/source/conversion.json) · [パレット](../assets/battle/effects/battle-effect-status-generated-r001/source/palette.json) · [全変更画素索引](../assets/battle/effects/battle-effect-status-generated-r001/source/corrections.json)

両寸法で重心の単調な上昇／下降を測定済みです。32pxのy重心は強化24.07→19.43→13.91→7.94、弱化10.26→14.10→18.74→22.14。固定セルの中で動いています。

![既存素材との比較](../assets/battle/effects/battle-effect-status-generated-r001/evidence/comparison-32-2x.png)

回復のミント色の弧、雷の放射分岐、毒の紫／緑の滴、氷の水色の放射結晶と形・方向・色を比較しました。32pxの開始／残光は少数の画素で、時間変化と芯の明るさで見せます。大型人物を全身で覆う素材ではありません。

## 配置と再生

320×240で基準点を整数化し、640×480は配置・セルを正確に2倍。強化は浮遊体の持ち上がった可視下端へ追従します。背景→変更しない既存人物→前面効果→既存UI。新用途160配置×7背景＝1,120条件で画面内、下部UIと非重複でした。320の最小UI間隔は強化8px・弱化12px、640は16px・24pxです。

`loop=false`。専用previewは終了時に非表示、反復確認は200msの空白を加えます。先頭再生・停止・シークを確認。現行素材管理／編集は最後のコマを保持します。素材管理の経過時間はコレクション内で共通で、素材選択や再生toggleだけでは0へ戻らないため、時間検証は定義ごとにコレクションを再読込しました。これは既存挙動の記録で、runtime変更ではありません。

## 検証

| 項目 | 結果 |
|---|---|
| 基準保持 | 1,223依存のGit blob／SHA256一致。元86collection・人物40・UI・7背景・前6用途・map warpを保持 |
| 画像 | 全16PNG非空・各4コマ別画像・二値透過・余白・共通16色・上昇／下降 |
| 全合成 | 40体×7背景×2寸法×2用途×4コマ＝4,480件 |
| 参照一致 | 3,856件完全一致。624件は既存人物の半透明画素だけRGB最大1、alpha・領域外一致、置換後全画面hash一致 |
| 時間境界 | Node60・ブラウザ120、終了残画素0、反復空白・再開・停止・シーク |
| 保存／編集 | 16PNGの全保存・全編集書出しが復号画素一致 |
| 時間再生 | 素材管理16コマ・編集16コマ、4非ループ定義の最終コマ保持 |
| UI | 56表示切替、4全コマstrip、原寸／整数倍、390px横溢れ0 |
| 回帰 | 関連Node73件・静的検査成功、ページ例外／HTTP失敗0 |

7背景の320px全40体ピーク一覧、両寸法全コマ比較、浮遊／大型のブラウザ画面、保存・編集画面を目視しました。完全な全体回帰はPR本文に対象head・CI run・件数を記録します。ローカルは部分checkoutのため、全体テストの旧monster／overworld依存を含む検証はCIで実施します。

[検証集計](../assets/battle/effects/battle-effect-status-generated-r001/evidence/validation-summary.json) · [ブラウザ全件](../assets/battle/effects/battle-effect-status-generated-r001/evidence/browser-validation.json) · [目視記録](../assets/battle/effects/battle-effect-status-generated-r001/evidence/visual-review.json)

```sh
python assets/battle/effects/battle-effect-status-generated-r001/scripts/reproduce.py --check
node assets/battle/effects/battle-effect-status-generated-r001/scripts/verify_contract.mjs
node assets/battle/effects/battle-effect-status-generated-r001/scripts/verify_browser.cjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
node test/p0-static-check.mjs
```

Python/Pillow/NumPyとNode/Playwright/Chromiumを使用。必要なら`DQ1_CHROMIUM`・`DQ1_FONT_CSS`を指定します。

## 次工程10.45

[全身ワープ・レベルアップの制作範囲確認](../assets/battle/effects/battle-effect-status-generated-r001/next-batch.json)。既存map warpの足元光を保持し、全身を覆う必要範囲・セル寸法・基準点・重ね順・コマ数・時間を原画制作前に決めます。レベルアップは回復／強化と区別します。追加斬撃・状態icon・状態計算・対象選択・発火・音・正式採用／ゲーム適用は別工程です。
