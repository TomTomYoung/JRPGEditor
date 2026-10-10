# 全身ワープ・レベルアップエフェクト r001

制作日: 2026-10-10 (JST) · 基準master `52e6e361e1c8a57693c95aca803fdb902d34e86d`（PR #95反映後）

**全身ワープ・レベルアップ各6コマ、160px原稿／80px派生、計24PNGをcandidate制作しました。** 組込み画像生成3回（新規2＋レベルアップ編集1）、原画全3版を保持しています。独立2コレクションを加え素材管理88→90件、`user_approved=false`です。

[160px Manifest](../assets/battle/effects/battle-effect-fullbody-generated-r001/generated-160/manifest.json) · [80px Manifest](../assets/battle/effects/battle-effect-fullbody-generated-r001/generated-80/manifest.json) · [専用preview](../assets/battle/effects/battle-effect-fullbody-generated-r001/preview.html) · [原画と実送信英日プロンプト](../assets/battle/effects/battle-effect-fullbody-generated-r001/source/prompts.md)

| 用途 | 形と動き | 基準点160／80 | 時間 |
|---|---|---|---|
| warp_fullbody | 紫／藍の縁と薄紫の芯の門。足元の輪→上昇→全身の門→ピーク→上方へ収束→残光 | (80,136)／(40,68)、可視alpha下端 | 120ms×6＝720ms |
| level_up | 象牙／黄色の四芒星と珊瑚色の光条。火花→扇状→周囲へ拡大→ピーク→上昇→残星 | 同上 | 140ms×6＝840ms |

各寸法12枚、ID0〜5がワープ・6〜11がレベルアップ。Atlas6列×2行（960×320／480×160）、sample6×2、各2非ループanimation・autotile0です。

![完成80pxと既存素材の原寸比較](../assets/battle/effects/battle-effect-fullbody-generated-r001/evidence/comparison-80.png)

## 原画・切出し・減色

原画は1536×1024の3列×2行。ワープは初稿を選択。レベルアップ初稿はピークが横に広く、縦の被覆余白を同率縮小で確保しにくかったため、画像生成の編集でピークを縦に広げ、次コマの低い残光を上へ移した第2版を選択しました。編集は他コマも再生成しており、初稿の画素保持は主張しません。

| 用途 | 共通512px格子の原点 | 全6コマ共通の縮小 | 160セルへの配置 |
|---|---|---|---|
| ワープ | (0,0)、stride(512,512) | 152×152 BOX | (4,8) |
| レベルアップ | (0,-24)、stride(512,512) | 148×148 BOX | (6,6) |

編集後レベルアップの第2行は名目512px境界より上へ寄っていました。全6コマに同じy=-24の格子を適用し、上端のキャンバス外は透明で補います。コマ別に位置や縮尺を変えていません。切出しでalpha128以上の原画画素を落としていないことを検証しました。各用途の[切出し座標・原画内基準点](../assets/battle/effects/battle-effect-fullbody-generated-r001/source/conversion.json)を記録しています。

原画alpha128で二値化・透明RGB0→共通縮小→160配置→固定パレット・二値alpha→完成160からBOX80→同じパレットとalpha条件。原画の低alphaのにじみは除去します。各用途8色を原画由来の縮小画素からMEDIANCUTで選び、全体16色、ディザなし。余白は160で8px以上、80で4px以上。手描き追加・AIPaint・個別コマ再中心合わせは行っていません。

原画編集前後・alpha正規化・160/80減色の37段階、全4,449,720変更画素を前後RGBA・座標付きgzip JSONLへ保存。152出力のバイト再現を確認しました。[パレット](../assets/battle/effects/battle-effect-fullbody-generated-r001/source/palette.json) · [全変更画素索引](../assets/battle/effects/battle-effect-fullbody-generated-r001/source/corrections.json)

## 全身被覆と見え方

320表示で可視alpha矩形の水平中心を切捨て、下端と合わせます。セル80の(40,68)へ固定し、640表示の配置は正確に2倍。浮遊体は持ち上がった可視下端へ追従します。

ピークf3の80px外形はワープ`[7,4,73,74]`、レベルアップ`[6,4,74,75]`（右・下は含まない）。最大53×59pxを含む全40体の外接矩形を囲み、実測最小余裕は5pxです。160pxでも必要8px以上の余裕を検証しました。中央`[30,25,50,55]`は両用途とも全画素透明で、人物の中央を空けています。全身被覆は演出外形の広がりであり、人物を塗りつぶす意味ではありません。

背景→変更しない人物→前面効果→既存UI。セル下端y164、UI開始y168まで4px、640では8px。人物のalpha・位置、転移先や実際の消失処理は変更しません。

![草原・全40体のピーク比較](../assets/battle/effects/battle-effect-fullbody-generated-r001/evidence/contact-320-field.png)

7背景で全40体のピークを目視。門の白い芯と紫の縁、星の象牙色の芯と橙の縁が区別できます。砂漠では星の黄色が背景に近いものの、橙の輪郭と星の形を判別できます。小型体には大きめの演出ですが、中心の人物は見えます。大型体の左右には前面の光が重なる箇所があり、全シルエットを無遮蔽にする保証ではありません。

既存map warpは小さな足元光4コマ・800msループと別マーカーを保持。今回の門へ置換／自動合成しません。回復のミント色の弧、強化の小さな金色の山形とも比較しました。

## 再生と保存

`loop=false`。専用previewは720/840msで効果だけ消去し、反復確認は200ms空白を挟みます。先頭再生・停止・シーク・全6コマstripを検証。既存素材管理／編集は最終コマ保持で、自動消去しません。素材管理の経過時間はコレクション内で共通のため、定義ごとに再読込して全6コマを確認しました。

## 検証

| 項目 | 結果 |
|---|---|
| 既存保持 | 1,478依存のGit blob／SHA256一致、既存88collection保持 |
| 新規画像 | 24PNG、全コマ非空・別画像・余白・16色・二値alpha・透明RGB0 |
| 動き | 両寸法で可視画素重心が上へ移動、ピーク後の画素数減少 |
| 被覆 | 全40体×2用途×2寸法、ピーク外形に必要余白、中央透明 |
| 全合成 | 40体×7背景×2寸法×2用途×6コマ＝6,720件 |
| 参照一致 | 5,802件完全一致、918件は元人物の半透明RGBだけ最大1、alpha・領域外一致、補正後全画面hash一致 |
| 時間 | Node76・ブラウザ152境界、終了残画素0、反復空白・再開・停止・シーク |
| 保存／書出し | 全24PNG保存・全24編集書出しが復号画素一致 |
| 時間再生 | 素材管理24コマ・編集24コマ、4非ループ定義の終端保持 |
| UI／回帰 | 56表示切替、4strip、原寸／整数倍、390px横溢れ0、関連Node73件・静的検査成功、ページ例外／HTTP失敗0 |

[検証集計](../assets/battle/effects/battle-effect-fullbody-generated-r001/evidence/validation-summary.json) · [ブラウザ全件](../assets/battle/effects/battle-effect-fullbody-generated-r001/evidence/browser-validation.json) · [身体被覆](../assets/battle/effects/battle-effect-fullbody-generated-r001/evidence/body-coverage.json)

ローカルは部分checkoutのため、全149件とブラウザ統合18件は完全checkoutのGitHub CIで確認します。対象headとrun結果をPR本文へ記録します。

```sh
python assets/battle/effects/battle-effect-fullbody-generated-r001/scripts/reproduce.py --check
node assets/battle/effects/battle-effect-fullbody-generated-r001/scripts/verify_contract.mjs
node assets/battle/effects/battle-effect-fullbody-generated-r001/scripts/verify_browser.cjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
node test/p0-static-check.mjs
```

Python/Pillow/NumPy、Node/Playwright/Chromiumを使用。必要なら`DQ1_CHROMIUM`・`DQ1_FONT_CSS`を指定します。

## 充足と次工程10.47

[戦闘effect台帳](../assets/battle/effects/battle-effect-fullbody-generated-r001/evidence/battle-effect-inventory.json)で最低10用途・8collection・計88PNGを確認しました。map warpの足元光はこの全身用と別計上です。素材管理全体は90collection。正式採用やゲームへの発火・状態処理・音の統合完了を意味しません。

次は[追加状態アイコン6用途の範囲確認](../assets/battle/effects/battle-effect-fullbody-generated-r001/next-batch.json)。毒・睡眠・沈黙・呪い・強化・弱化の静的表示を、一時的な戦闘演出と分け、記号・寸法・色・余白・枚数を制作前に決めます。既存UI最低5用途、背景7題材、戦闘effect10用途を未制作として数え直しません。追加斬撃、状態計算、対象選択、発火、音、正式採用／ゲーム適用は別工程です。
