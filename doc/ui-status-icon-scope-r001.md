# 追加状態アイコン6用途の制作範囲 r001

確認日: 2026-10-10 (JST) · 基準: PR #96反映後のmaster `fbdd686509ad94f05f1123adfbb73efd91a97ceb`

制作計画10.47の範囲確認を完了しました。次工程10.48では、**6用途を各1枚の静止画として、32px原稿／16px派生、計12PNG**へ制作します。今回は仕様・寸法図・検査記録の追加です。新しい状態アイコン原画／production PNG／コレクションは0、素材管理90件を保持しています。

[制作範囲](../assets/production/ui-status-icon-scope-r001/scope.json) · [次バッチ定義](../assets/production/ui-status-icon-scope-r001/next-batch.json) · [寸法と配置](../assets/production/ui-status-icon-scope-r001/geometry-contract.json) · [配色開始案](../assets/production/ui-status-icon-scope-r001/palette-plan.json)

## 用途と記号

状態が続いていることを示す静的なUI表示です。毒・強化・弱化の一時的な戦闘演出とは別の素材として扱います。

| ID / key | 意味 | 必須の形 | 配色の方向 |
|---|---|---|---|
| 0 / status_poison | 毒の継続 | 丸いしずくと、本体から離れた小さな泡 | 緑の明暗 |
| 1 / status_sleep | 睡眠の継続 | 右に開いた切欠きと上下の先端がある三日月 | 青・淡い水色 |
| 2 / status_silence | 沈黙の継続 | 横長の口と、右上から左下への太い斜線 | 珊瑚色・象牙色 |
| 3 / status_curse | 呪いの継続 | 閉じた菱形の札と、中央の屈折した割れ目 | 紫・薄紫 |
| 4 / status_buff | 何らかの強化 | 上向き矢じり・縦軸・下の横台座 | 金色・クリーム |
| 5 / status_debuff | 何らかの弱化 | 下向き矢じり・縦軸・上の二分した横台座 | 青灰色・淡い銀色 |

強化・弱化は、既存UIの軸のない三角矢印から形で分けます。弱化は強化の単なる色替えにせず、方向と台座の切れ目も変えます。毒は薬瓶、睡眠は時刻表示、沈黙は音量操作に流用しません。能力別・段階別の強化／弱化、状態の効果量・残り時間・解除条件は今回の記号へ含めません。

色だけで識別する設計にはしません。生成後に16pxの原寸・整数倍・グレースケールで6記号を比較し、表の形が残ることを確認します。文字、数字、Z、外枠、細かい魔法陣、発光のにじみ、アニメーションは素材へ焼き込みません。状態名は別の文字描画です。

## 寸法・色・変換

| 項目 | 32px原稿 | 16px派生 |
|---|---|---|
| セル | 32×32 | 16×16 |
| 共通基準点 | (16,16) | (8,8) |
| 可視画素を収める範囲 | [4,4,28,28) | [2,2,14,14) |
| 四辺の最低透明余白 | 4px | 2px |
| 必須の線・切れ目の最低幅 | 2px | 1px |

座標は右・下を含まない整数範囲です。記号を可視範囲いっぱいまで引き伸ばす条件ではありません。基準点はセル中心であり、しずくや矢印の画素重心とは別です。小さな泡・斜線・割れ目等の具体的な画素配置は生成後に確認し、単に寸法が合っただけでは合格にしません。

既存UIの濃紺輪郭 `#081830`、象牙 `#F8F0DE`、金 `#D5A95A`、クリーム `#F8E2AA` を共通色にします。緑・青・珊瑚・紫・青灰を加えた16色の開始案を保存しました。新しい6用途で共通16色以内、ディザなし、alphaは0/255、透明RGBは0。制作中の色調整は共通4色を維持し、変更前後のパレットと6用途の再検証を残します。既存UI枠は独自の8色を保持するので、合成画面全体を16色へ減色する意味ではありません。

生成は6題材を別原画として各1点、最低6回を予定します。修正版が増えた場合は実回数と全版を記録し、用途数へ加算しません。既存UI記号を画風参照として生成時に指定し、その実パスを記録します。強化と弱化も別原画とし、反転流用はしません。

無変更原画・実送信英語プロンプト／日本語訳・参照を保持し、alpha128以上の図形を落とさない切出し→等比縮小と32pxセル中心配置→共通減色／二値alpha→完成32pxからBOX16px派生の順で進めます。16pxだけを別作画しません。輪郭・切れ目などの補正が必要なら、修正前データと全変更座標・前後RGBAを保存します。

## 配置と既存consumer

![既存UI枠上の設計枠。状態アイコンの絵ではありません](../assets/production/ui-status-icon-scope-r001/evidence/layout-browser.png)

既存9分割枠を使い、16px時に横一列160×96px、3列×2段112×112pxのパネルを設計しました。32px時は座標・寸法を正確に2倍にします。両配置に6個の固定セルと、各状態名用の16×10px領域を用意します。枠の内側余白4／8pxを守り、タイトル・アイコン枠・状態名の領域を分けます。

この寸法は制作上の比較用です。既存ゲーム画面のレイアウトと推測していません。6種同時、1種だけ、空表示を次回の合成fixtureで確認します。強化・弱化の同時表示は密集確認のケースで、ゲームでの併存ルールを決めません。固定順・空き詰め・優先順位・溢れ処理・残り時間・重ね掛け・状態解除の実装は別工程です。

[consumer調査](../assets/production/ui-status-icon-scope-r001/consumer-inventory.json)では、root HTMLとsrcの36ファイルで6つの状態キーの参照が0件でした。既存の素材管理・編集画面は標準tileset形式の静止PNGを表示・保存でき、アニメーション0定義も扱えます。平面sampleは1セル1 IDなので、枠とアイコン・文字の重ね表示には別のバッチ用fixtureを使います。状態consumerを新たに実装したという意味ではなく、外部アプリについても判断していません。

## 登録予定

保存先予定は `assets/ui/ui-status-icons-generated-r001/`。各寸法6枚、ID0〜5、Atlas3列×2行（96×64／48×32）、sample3×2に全IDを1回ずつ配置します。animation・autotileは各0。独立candidate2コレクションを追加し、catalogは90→92件、`user_approved=false`とします。

`status-layout.json` は状態キー・ID・配置を結ぶバッチ専用sidecarです。既存Manifestの形式やゲーム状態データへ、新しい必須仕様を持ち込みません。最低UI5用途・戦闘背景7題材・戦闘effect10用途を未制作として数え直しません。

## 今回の検証

| 項目 | 結果 |
|---|---|
| 基準照合 | 212依存のGit blob・SHA256一致、catalog90件を保持 |
| 実素材確認 | 既存72PNGをデコード、既存UI26枚とAtlas領域の画素一致 |
| 定義 | 既存89 tilesetのvalidation・意味往復。残り1件はmonster collection |
| 次回の形式 | 6枚×2寸法のメモリ内Manifest、3×2 sample、各ID、animation/autotile0を現行validatorで検証 |
| 配置 | 2配置×2寸法、24セル・312領域対の交差なし、全領域が内容範囲内 |
| 寸法図 | Chromiumで既存枠109部材・実画像9種を参照表示、ページ例外・HTTP失敗・文字の図外はみ出し0 |
| 再現 | 5監査／寸法出力とManifest検証記録の計6出力が再検査で一致 |
| 回帰 | 関連Node27件、静的検査成功。全体CIのhead・run結果はPR本文へ記録 |

[依存記録](../assets/production/ui-status-icon-scope-r001/source-dependencies.json) · [既存素材台帳](../assets/production/ui-status-icon-scope-r001/inventory.json) · [配置検査](../assets/production/ui-status-icon-scope-r001/evidence/geometry-validation.json) · [Manifest検査](../assets/production/ui-status-icon-scope-r001/evidence/manifest-validation.json) · [寸法図のブラウザ検査](../assets/production/ui-status-icon-scope-r001/evidence/diagram-browser-validation.json)

図中の数字付き矩形は寸法を示す記号で、完成アイコンではありません。SVGの表示確認は、まだ存在しないアイコンの識別性・減色品質・PNG保存／編集書出しの合格を意味しません。原画制作後、全12PNGの画素条件・各形の残り方・明暗／市松／既存UI合成・全12保存／全12書出しを実ブラウザで検証します。文字のフォント寸法もその時点で確認します。

```sh
python assets/production/ui-status-icon-scope-r001/scripts/verify_scope.py --check
node assets/production/ui-status-icon-scope-r001/scripts/verify_manifest.mjs --check
node assets/production/ui-status-icon-scope-r001/scripts/verify_diagram.cjs
node --test test/asset-library.test.mjs test/tileset-validation.test.mjs
node test/p0-static-check.mjs
```

Python/Pillow、Node/Playwright/Chromiumを使用します。必要なら`DQ1_CHROMIUM`・`DQ1_FONT_CSS`を指定できます。ブラウザのスクリーンショットは6出力のバイト再現対象に含みません。将来の素材・実装変更後は、基準commitの作業コピーに今回の記録ディレクトリを重ねて再検査します。更新対象の制作計画・不足台帳は基準版を`source/`へ保持しました。
