# 強化・弱化エフェクトの制作範囲 r001

確認日: 2026-10-09 (JST)
基準: PR #92反映後のmaster `6e341b151517880906fa3d481df61086dafa4733`

制作計画10.43の仕様確認を完了しました。次は**強化・弱化の各4コマ、64px原稿／32px派生、計16PNG**を制作します。今回は検査図形による配置・方向・再生確認です。新しいエフェクト原画・production素材・コレクション追加は0、素材管理は86件を保持しています。

保存先: [`assets/production/battle-effect-status-scope-r001/`](../assets/production/battle-effect-status-scope-r001/)

[制作範囲](../assets/production/battle-effect-status-scope-r001/scope.json) · [次バッチ定義](../assets/production/battle-effect-status-scope-r001/next-batch.json) · [配置](../assets/production/battle-effect-status-scope-r001/geometry-contract.json) · [再生](../assets/production/battle-effect-status-scope-r001/playback-contract.json) · [対話式確認](../assets/production/battle-effect-status-scope-r001/preview.html)

## 形・色・動きの決定

| 項目 | buff / 強化 | debuff / 弱化 |
|---|---|---|
| 意味 | 強化が付与された瞬間の合図 | 弱化が付与された瞬間の合図 |
| 基準 | 人物の可視alpha下端 | 人物の可視alpha外接矩形中心 |
| セル内基準点64／32 | (32,48)／(16,24) | (32,32)／(16,16) |
| 動き | 下から上へ | 上から下へ |
| 形 | 開いた上向きの山形と短い縦の光条 | 途切れた下降線と下向きの山形 |
| 色の方向 | 琥珀・金色、淡いクリームの芯、橙の縁 | 彩度を抑えた藍・青灰、淡い銀色の芯 |
| 時間 | 160ms×4＝640ms | 120ms×4＝480ms |
| 既存素材との違い | 回復のミント色の弧・粒子、雷の放射状分岐から分ける | 毒の紫／緑の滴・靄、氷の水色の放射状結晶から分ける |

色系統は次の生成の指示です。最終RGBパレットと実際の形の見分けやすさは、原画生成・32px変換後に確認します。図形検査の合格を原画品質の合格にはしません。文字・プラス/マイナス記号・数字・頭蓋骨・閉じた回復リング・毒の滴・氷結晶は新素材に含めません。

4段階は、強化が「下部の短い縦線→上昇→上方へ広がる開いた光条→少数の上部残光」、弱化が「上部の途切れた線→中央へ下降→下方で広がる線→少数の下部残光」です。全身を覆う寸法にはせず、対象一体に重ねる局所効果とします。

## 固定セルと重ね順

320×240で人物の配置済みalpha矩形から基準を整数化し、640×480はすべて2倍にします。強化は飛行・浮遊体の持ち上げられた可視下端へ追従します。セルは32×32／64×64、四辺の最低透過余白は2／4px。粒子が移動してもセルと基準点を動かさず、コマ別の再中心合わせをしません。

背景→既存人物→前面効果→既存UIの順です。40体×2寸法×2用途の160配置を7背景へ適用した1,120条件で、セル全体が画面内かつ下部UIと非重複でした。320側の最小UI間隔は強化8px、弱化12px、640側は16／24pxです。基準は可視画素の矩形で、解剖学的な足・中心、当たり判定や対象選択ではありません。

![配置図](../assets/production/battle-effect-status-scope-r001/evidence/layout.svg)

確認画面では既存回復と毒も、対応する下端／中心基準で切り替えて比較できます。既存PNG・alpha・Manifestは変更していません。

![検査図形と既存素材・64px](../assets/production/battle-effect-status-scope-r001/evidence/comparison-64.png)

## 終了と反復

両用途ともManifestは`loop=false`。専用確認画面では合計時間以上で効果を描かず、背景・人物・UIを描き直します。反復確認には200msの非表示区間を加えます。先頭再生・一時停止・シークを確認済みです。最後の原画コマは非空の残光とし、終了時に消す責務は呼出し側へ分けます。

現行素材管理・tileset編集画面は合計時間以降も最終コマを保持します。`src/tileset-animation.mjs`のresolver、素材管理の約80ms更新、編集画面の手動停止を再確認しました。36 HTML/srcの調査を[consumer-inventory.json](../assets/production/battle-effect-status-scope-r001/consumer-inventory.json)へ保存。今回の専用previewは戦闘runtimeへの実装ではありません。

状態の継続時間・重ね掛け・能力値・解除・状態icon・音・対象選択・発火条件は未実装のままです。

## 検証

| 項目 | 結果 |
|---|---|
| 基準保持 | 1,153依存のGit blob／SHA256照合、catalog86件保持、前6用途・人物40体・背景7種・UI・warp保持 |
| 幾何 | 新用途160配置×7背景＝1,120条件。比較元回復／毒の160配置も記録 |
| 方向 | 色付き検査矩形の重心を実測。強化は上昇、弱化は下降。固定基準点と余白を維持 |
| ブラウザ合成 | 40体×7背景×2寸法×2用途×4コマ＝4,480描画、独立Canvas合成と完全一致 |
| 領域 | セル外／UI差分0、すべての検査コマに可視差分あり |
| 時間境界 | Node60件、ブラウザ120件、終了後残画素0、反復空白・再開・停止・先頭再生・シーク |
| 保存・編集 | 検査PNG16枚の全保存／全編集書出しが復号画素一致、4定義×4コマの時間再生・終端保持 |
| 表示 | 検査2用途＋既存比較2用途の8全コマstrip、原寸／整数倍、390pxでページ横溢れ0 |
| 再現・回帰 | 34出力がバイト再現、関連Node73件と静的検査成功 |
| Chromium | 153.0.8010.0、ページ例外0・HTTP失敗0 |

[検証集計](../assets/production/battle-effect-status-scope-r001/evidence/validation-summary.json) · [ブラウザ全件](../assets/production/battle-effect-status-scope-r001/evidence/browser-validation.json) · [再現](../assets/production/battle-effect-status-scope-r001/evidence/reproduction.json) · [目視](../assets/production/battle-effect-status-scope-r001/evidence/visual-review.json)

検査PNGは32px矩形を64pxへNEAREST拡大した図形です。次工程の原画64→32変換を実証したものではありません。ブラウザ検証中だけcatalog応答に明示した検査用2コレクションを加えています。リポジトリのcatalog・production素材は増やしていません。全体CIの対象head・run・結果はPR本文へ記録します。

## 次工程10.44

`assets/battle/effects/battle-effect-status-generated-r001/` に組込み画像生成で2用途の透過4コマ原画を制作します。各4コマ、64px原稿／32px派生、計16PNG。ID0〜3を強化、4〜7を弱化、4列×2行Atlas（256×128／128×64）、4×2 sample、各寸法2非ループ定義・autotile0。独立candidate2コレクション追加後88件、`user_approved=false`とします。

全原画・実送信英語／日本語訳・参照・固定切出し・alpha処理・共通16色以内のパレット・全変更画素履歴を保存し、完成64pxからBOX32pxを派生します。既存6用途を再減色しません。生成後に動き・固定基準・余白・実際の見分けやすさ・全4,480合成・全16保存/編集書出し/時間再生を検証します。全身warp・level_up・追加斬撃・状態icon・正式採用／ゲーム適用は別工程です。

```sh
python assets/production/battle-effect-status-scope-r001/scripts/reproduce.py --check
node assets/production/battle-effect-status-scope-r001/scripts/verify_contract.mjs
node assets/production/battle-effect-status-scope-r001/scripts/verify_browser.cjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
node test/p0-static-check.mjs
```

Python/Pillow、Node、Playwright/Chromiumを使います。必要なら`DQ1_CHROMIUM`・`DQ1_FONT_CSS`を指定します。
