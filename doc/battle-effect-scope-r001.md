# 戦闘エフェクトの制作範囲 r001

確認・記録: 2026-10-08〜09 (JST)
基準: PR #89反映後のmaster `4c4d5aa14ff21fd3e508025bcef33332a6bc16d6`

制作計画10.40の棚卸し・配置・再生検証を完了し、次の初回制作を**打撃・炎・回復の3用途、各4フレーム、64px原稿／32px派生**に確定しました。今回の色付き矩形は寸法・時間検査用で、新規エフェクト原画ではありません。新規production素材・コレクションは0、catalogは82件を保持しています。

保存先: [`assets/production/battle-effect-scope-r001/`](../assets/production/battle-effect-scope-r001/)

- [10用途の範囲](../assets/production/battle-effect-scope-r001/scope.json)
- [初回バッチ定義](../assets/production/battle-effect-scope-r001/next-batch.json)
- [配置条件](../assets/production/battle-effect-scope-r001/geometry-contract.json)／[再生条件](../assets/production/battle-effect-scope-r001/playback-contract.json)
- [対話式プレビュー](../assets/production/battle-effect-scope-r001/preview.html)（repository rootを `/DQ1Editor/` としてHTTP配信）

## 10用途の棚卸し

| 用途 | 基準点 | 今回の決定 |
|---|---|---|
| physical_hit / 打撃 | 人物の可視範囲の中心 | 初回制作。斬撃は今回含めない |
| fire / 炎 | 同上 | 初回制作。松明等の固定器を含む火と分ける |
| ice / 氷 | 同上 | 後続、未制作 |
| lightning / 雷 | 同上 | 後続、未制作 |
| heal / 回復 | 人物の可視下端 | 初回制作。状態iconとは別 |
| poison / 毒 | 人物の可視範囲の中心 | 後続、未制作 |
| buff / 強化 | 人物の可視下端 | 後続、未制作 |
| debuff / 弱化 | 人物の可視範囲の中心 | 後続、未制作 |
| warp / ワープ | 人物の可視下端 | 既存マップ光を小さな足元の光として技術検証。全身転移は未確定 |
| level_up | 人物の可視下端 | 後続、未制作 |

後続用途の基準点は現時点の配置案です。初回以外の寸法・frame数・再生時間を制作済みの仕様へ昇格させません。打撃と斬撃を両方必要にした場合は用途数が増えます。今回は打撃のみを1用途として数えます。

[棚卸し](../assets/production/battle-effect-scope-r001/inventory.json)は全82コレクションのManifestからtile数・アニメーション数／周期・関連名を記録。松明・暖炉・篝火は環境物、結界は静止地形であり、攻撃の炎・強化・戦闘状態の完成品へ数えません。7背景・採用版40体・既存UIを引き続き配置基準とします。

## 既存ワープ光の共用範囲

`warp-generated-r001` の32px／16px、各4コマ、中心(16,16)／(8,8)、200ms×4＝800msループを保持します。320×240では16pxを原寸、640×480では既存32pxを原寸で使用。無断拡大・再減色・再中心合わせは行いません。

重ね順は「背景→ワープ光→人物→UI」。配置基準は人物の可視alpha下端で、飛行・浮遊は既存配置で上げた下端に追従します。実際の足や地面の判定ではありません。静止転移マーカーは両寸法とも保持し、今回の戦闘確認画面には重ねません。

16px版の光の可視幅は人物の可視幅の約19〜44%です。小さな足元の合図としての配置・時間・合成は成立しますが、身体全体を包む転移、出現／消失、単発演出を満たすものではありません。戦闘warpを完了した扱いにはせず、同じ足元演出を採用するときだけ既存素材を共用します。[実測と共用判断](../assets/production/battle-effect-scope-r001/evidence/warp-reuse.json)を保存しています。

## 初回3用途の寸法・配置

| 項目 | 320×240での表示 | 640×480での表示 |
|---|---|---|
| 新規effectの1セル | 32×32派生 | 64×64原稿 |
| 四辺の最小透過余白 | 2px | 4px |
| 打撃・炎のセル内基準点 | (16,16) | (32,32) |
| 回復のセル内基準点 | (16,24) | (32,48) |
| 下部UI上端 | y168 | y336 |
| 全セルとUIの最小距離 | 8px | 16px |

対象の中心は配置済みalpha外接矩形の中点を各軸切り下げた整数、下端は同じ矩形のbottomです。320側で配置を確定して640側はすべて2倍にし、独立した丸めや小数座標によるぼかしを避けます。人物PNG・alphaは変更しません。解剖学的な中心・足、当たり判定、対象選択の定義ではありません。

全コマでセルと基準点を固定し、粒子の動きで外接矩形が変化してもコマごとに再中心合わせしません。3用途は人物の前、UIの後ろに重ねます。新規影・床・人物・文字・UIをeffect PNGへ焼き込みません。

![配置図](../assets/production/battle-effect-scope-r001/evidence/layout.svg)

40体×2寸法×4対象（打撃・炎・回復・既存warp）の320配置を、7背景へ共通適用した2,240ケースで境界確認しました。最小UI余白は320側8px。色付き検査図形が通った結果を、今後生成する粒子の視認性・形状・動きの合格判定には置き換えません。

## 再生時間と終了動作

| 用途 | f0 / f1 / f2 / f3 | 合計 | Manifest |
|---|---|---|---|
| 打撃 | 80 / 80 / 120 / 120ms | 400ms | loop=false |
| 炎 | 100 / 120 / 140 / 120ms | 480ms | loop=false |
| 回復 | 160 / 160 / 160 / 160ms | 640ms | loop=false |
| 既存ワープ | 200 / 200 / 200 / 200ms | 800ms | 元のloop=trueを保持 |

`src/tileset-animation.mjs` の非ループ再生は合計時間を超えても最終コマを返します。素材管理とtileset編集画面も、自動消去や完了通知を行いません。編集画面のPause→Playは先頭からの再開です。素材管理の描画は約80ms間隔で更新されるため、短いフレームを目で追えたかだけでは正確な時間境界の検査になりません。[36 HTML/srcの調査](../assets/production/battle-effect-scope-r001/consumer-inventory.json)に対応箇所を保存しています。

このため専用プレビューでは、単発の `elapsed >= 合計時間` で描画を止め、毎回背景・人物・UIから描き直します。反復確認では同じ非ループ定義に200msの非表示区間を加え、先頭へ戻します。Manifestのloop値は変更しません。最後の原画コマも残光などの非空フレームとし、見えなくする責務を明示します。ワープは元のループを維持するため、この単発設定を適用しません。

今回追加した `playback.mjs` はバッチ専用の確認用処理です。ゲームruntimeへの単発終了機能の実装ではありません。実際の攻撃・回復・発火条件・対象選択・ダメージ・音・状態iconは別工程です。

## 検証と証跡

| 検証 | 結果 |
|---|---|
| 既存保持 | 675依存ファイルのGit blob／SHA256一致。背景2バッチ415ファイル、warp73ファイル、採用版40体、UI、全82Manifest、36 HTML/src等 |
| 幾何 | 320配置×7背景＝2,240ケース、全セルが画面内かつUI非重複 |
| Node時間境界 | 独立Python期待値との114件一致、負時刻等の拒否も確認 |
| ブラウザ合成 | 小型・横長・浮遊・ボス4体×7背景×2寸法×4対象×4コマ＝896描画。別手順のCanvas参照合成と完全一致、セル外／UI差分0 |
| ブラウザ時間境界 | 単発／反復228件一致、終了後の残画素0 |
| 時間進行と操作 | 初回3用途の終了非表示・先頭再生・一時停止・200ms空白・反復再開、240msシークを確認 |
| 既存画面 | 3用途×2寸法＝6非ループ定義の最終コマ保持を素材管理／編集画面で確認 |
| fixture保存 | 全24PNG保存・全24編集書出しの復号画素一致、全12コマ表示、2 Manifest往復 |
| 表示 | 原寸／整数2倍、390pxページ横溢れ0。大きなCanvasは専用枠内で横スクロール |
| 再現・回帰 | 40出力のバイト再現、関連Node73件・静的検査成功 |
| Chromium | 153.0.8010.0、ページ例外0・HTTP失敗0 |

[検証集計](../assets/production/battle-effect-scope-r001/evidence/validation-summary.json)、[ブラウザ全件](../assets/production/battle-effect-scope-r001/evidence/browser-validation.json)、[時間境界](../assets/production/battle-effect-scope-r001/evidence/contract-validation.json)を保存しました。全体CIのhead・run・結果はPR本文へ記録します。

PNG fixtureは32pxの矩形・コマ番号マーカーを作り、64pxへNEAREST整数2倍した検査図です。次の原画64→32変換を実証したものではありません。画像生成はこの設計工程では行っていません。ブラウザ検査のときだけcatalog応答へfixture2コレクションを追加し、リポジトリのcatalogやruntimeは変更していません。

目視では、中心／下端の基準点、浮遊体の下端追従、ボスに対するwarp光の小ささ、UIとの余白、fixtureの全コマ表示を確認しました。四角形で原画品質を判定していません。[目視記録](../assets/production/battle-effect-scope-r001/evidence/visual-review.json)を参照してください。

## 次の制作と再実行

次工程10.41の保存先は `assets/battle/effects/battle-effect-basic-generated-r001/`。組込み画像生成で3用途の透過4コマ原画を作り、原画全版・英語実送信文／日本語訳・参照・固定切出し・alphaマスク・減色と全補正履歴を保存します。3用途共通16色以内、二値透過・透明RGB0・ディザなし。完成64pxからBOX32pxを派生させ、余白・固定基準点・各4コマの違いを検証します。

各寸法12 PNG、2寸法合計24 PNG。ID0〜3が打撃、4〜7が炎、8〜11が回復。Atlasは4列×3行（256×192／128×96）、sampleは全コマ4×3。各寸法3非ループ定義、autotile0、candidate／user_approved=false、2コレクション追加後84件を予定します。専用配置sidecarと終了／反復プレビュー、生成後の全40体・7背景の配置、全コマ・全PNG保存・編集書出し・時間再生・回帰／CIを再検証します。

```sh
python assets/production/battle-effect-scope-r001/scripts/reproduce.py --check
node assets/production/battle-effect-scope-r001/scripts/verify_contract.mjs
node assets/production/battle-effect-scope-r001/scripts/verify_browser.cjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
node test/p0-static-check.mjs
```

Python3/Pillow、Node、Playwright/Chromiumを使います。必要なら `DQ1_CHROMIUM` と撮影用 `DQ1_FONT_CSS` を指定します。ブラウザの時刻検査はPlaywright Clockを使います。`reproduce.py` の引数なし実行は当バッチの検査出力だけを再生成し、既存素材やcatalogを書き換えません。
