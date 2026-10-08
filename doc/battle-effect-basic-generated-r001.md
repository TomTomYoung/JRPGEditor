# 戦闘エフェクト初回3用途 r001

制作日: 2026-10-09 (JST)
基準: PR #90反映後のmaster `207d9f600296be0889fa66315468871a43e91918`
状態: 独立candidate、`user_approved=false`

制作計画10.41に従い、打撃・炎・回復を各4コマ、64px原稿／32px派生の計24 PNGへ制作しました。今回3用途の共通15色、二値透過、透明RGB0。独立2コレクションを追加し、素材管理は82→84件です。ゲームの攻撃・回復処理や正式採用は含みません。

保存先: [`assets/battle/effects/battle-effect-basic-generated-r001/`](../assets/battle/effects/battle-effect-basic-generated-r001/)

| 用途 | ID | 4コマの時間 | 合計 | セル内基準点（64／32） |
|---|---|---|---|---|
| physical_hit / 打撃 | 0〜3 | 80/80/120/120ms | 400ms | (32,32)／(16,16) |
| fire / 炎 | 4〜7 | 100/120/140/120ms | 480ms | (32,32)／(16,16) |
| heal / 回復 | 8〜11 | 160/160/160/160ms | 640ms | (32,48)／(16,24) |

各寸法12枚、4列×3行Atlas（256×192／128×96）、全コマ4×3 sample、3非ループ定義、autotile0です。[64px素材](../assets/battle/effects/battle-effect-basic-generated-r001/generated-64/)／[32px素材](../assets/battle/effects/battle-effect-basic-generated-r001/generated-32/)を参照できます。

![全コマ32px・整数4倍](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/atlas-32-4x.png)

## 原画と変換

組込み `image_gen.imagegen` を4回使用しました。打撃・炎・回復を新規生成後、横長だった回復の初版を参照し、正方形の配置と浅い弧の位置を修正する編集を1回実施。初版も含む全4版を無変更で保存しています。採用入力3点は1254×1254 RGBA、回復初版は1774×887 RGBAです。全呼出しで透過背景を指定しました。

[実送信英語と日本語訳・原画一覧](../assets/battle/effects/battle-effect-basic-generated-r001/source/prompts.md)、[生成履歴／SHA256](../assets/battle/effects/battle-effect-basic-generated-r001/source/generation.json)、[変換設定](../assets/battle/effects/battle-effect-basic-generated-r001/source/conversion.json)を保存しています。日本語は翻訳で、別の生成要求ではありません。入力として採用したという意味であり、ゲーム正式採用ではありません。

各用途の4コマは共通の正方形切出し格子・等方縮小・配置で処理します。生成画像はプロンプトの位置指定に厳密一致しないため、記録した共通変換で登録します。コマ別の外接矩形フィットや再中心合わせは行いません。

| 用途 | 格子開始点 | 格子間隔x/y | 切出し正方形 | BOX縮小 | 64セルへの配置 |
|---|---|---|---|---|---|
| 打撃 | (0,0) | 627/627 | 627px | 56×56 | (4,4) |
| 炎 | (0,0) | 627/627 | 627px | 36×36 | (14,4) |
| 回復 | (34,56) | 627/560 | 560px | 52×52 | (6,0) |

炎は共通の基部を身体中央の基準へ置けるよう、局所的な小さな炎として縮小。回復は生成された2行へ共通560pxの格子を設定しました。4コマそれぞれを位置合わせした処理ではありません。閾値alpha128以上の原画画素が切出し範囲外へ失われていないことを検査しています。

切出し→alpha128閾値と透明RGB0→共通BOX縮小／64セル配置→固定パレットへのRGB最近色・二値透過→完成64からBOX32→同じ減色／透過条件、の順です。パレットは縮小前処理後の12原稿の不透明画素からMEDIANCUT16で求めた可視15色を固定。ディザ・手描き・AIPaint・図形による光の追加はありません。全24枚で四辺の余白は64pxで4px以上、32pxで2px以上、各用途の4コマは別画像かつ非空です。最大位相の画素面積が開始・残光の両方を上回ることも確認しました。

[全補正記録](../assets/battle/effects/battle-effect-basic-generated-r001/source/corrections.json)には36段階・886,147変更画素を保存。gzip JSONLは全件の `[x,y,beforeRGBA,afterRGBA]`、時刻0固定です。crop-alphaは切出し後の座標、64/32段階はセル座標。切出し・縮小・配置は別途すべて明示しています。原画から149出力を再構築してバイト一致しました。

## 配置・再生

[battle-effect-layout.json](../assets/battle/effects/battle-effect-basic-generated-r001/battle-effect-layout.json)はバッチ専用candidate定義で、`runtime_support=false`。320×240で人物の配置済みalpha外接矩形中心を各軸切り下げ、打撃・炎の基準とします。回復は同じ左右中心と可視下端を使い、浮遊体では既存の上げた下端に追従。640×480では確定済みの座標を2倍にします。解剖学的な足・当たり判定・対象選択の定義ではありません。

背景→採用版人物→effect→既存UIの順です。全40体・7背景でセル全体がUIと重ならず、最小余白は320側8px、640側16px。人物・背景・UI・マップ用warpと静止マーカーは変更していません。

Manifestは `loop=false`。現行素材管理／編集画面は時間終了後も最終コマを保持します。[専用プレビュー](../assets/battle/effects/battle-effect-basic-generated-r001/preview.html)は合計時間以上で非表示にし、背景から描き直して残画素を除去。反復確認は200ms非表示後に先頭へ戻ります。GIF見本も4コマ＋200ms空白を反復しますが、元Manifestの非ループ指定は変更しません。最後のコマは残光を含む非空PNGです。専用の消去処理をゲームruntimeへ実装したという意味ではありません。

[40体の草原比較](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/contact-320-field.png)、[洞窟比較](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/contact-320-cave_dungeon.png)、[打撃の反復見本](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/example-320-physical_hit-repeat.gif)を保存。`contact-{320,640}-<theme>.png/json` の14組は全40体×3用途のピーク位相を原寸の人物周辺96×96（640側は2倍）へ切り出した比較で、UI上端も含みます。全景見本24PNGと反復GIF6枚も保存しています。

## 検証

| 検査 | 結果 |
|---|---|
| 既存保持 | 754依存のGit blob/SHA256一致。前工程78ファイル・背景415・warp73・採用版40体・UI・36 HTML/src等 |
| 配置 | 240配置×7背景＝1,680ケース。固定セル・基準点、UI非重複 |
| 全コマ合成 | 40体×7背景×2寸法×3用途×4コマ＝6,720描画 |
| Pillow／Chromium | 5,784完全一致、936は元の半透明画素内だけRGB最大1。差分計243,261画素、alpha／範囲外差分0 |
| 半透明参照 | 元人物領域のPillow RGBAパッチへ置換後、全6,720画面のSHA256一致。領域外の不一致を許容しない |
| 時間境界 | Node90件・ブラウザ180件。単発終了後残画素0、反復空白・再開、先頭再生・一時停止・シーク |
| 表示 | UI有無84条件、全コマstrip6件、原寸／整数2倍、390pxページ横溢れ0 |
| 保存と編集 | 全24 PNG保存・全24編集書出しの復号画素一致、6定義×4コマの編集画面時間再生、終端保持とclean状態 |
| catalog／Manifest | 実catalog84件・既存82collection保持、2 Manifest意味往復。応答差替えなし |
| 回帰 | 関連Node73件・静的検査成功 |
| Chromium | 153.0.8010.0、ページ例外0・HTTP失敗0 |

[検証集計](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/validation-summary.json)、[ブラウザ全件](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/browser-validation.json)、[再現](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/reproduction.json)、[環境](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/environment.json)を保存。半透明の差分は既存人物6体に由来する描画丸めで、元alphaを変更して一致させていません。全体CIの対象head・run・結果はPR本文に記録します。

両寸法の全フレーム、320側の7背景・全40体・3用途のピーク比較、640全景とブラウザ画面を目視しました。暖色の人物／砂漠での打撃・炎、緑系人物での回復は色差が小さい組合せもあり、淡い芯・縁・位相変化を含めて確認しています。炎の初期・残光は小さな局所表現で、全身を包む攻撃ではありません。[目視記録](../assets/battle/effects/battle-effect-basic-generated-r001/evidence/visual-review.json)を参照できます。

## 再実行と次工程

```sh
python assets/battle/effects/battle-effect-basic-generated-r001/scripts/reproduce.py --check
node assets/battle/effects/battle-effect-basic-generated-r001/scripts/verify_contract.mjs
node assets/battle/effects/battle-effect-basic-generated-r001/scripts/verify_browser.cjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
node test/p0-static-check.mjs
```

Python/Pillow/NumPy、Node、Playwright/Chromiumを使います。必要なら `DQ1_CHROMIUM` と撮影用 `DQ1_FONT_CSS` を指定します。原稿の`source/conversion.json`に処理条件、`source/palette.json`に固定色を保存。`reproduce.py`は当バッチの派生物だけを出力し、原画・既存素材・catalogを書き換えません。ブラウザはrepository rootを `/DQ1Editor/` として一時配信します。

次は10.42で氷・雷・毒を各4コマ・64px／32pxへ追加します。[次バッチ定義](../assets/battle/effects/battle-effect-basic-generated-r001/next-batch.json)に、中心基準、480/400/640ms、共通16色以内、新規2collection追加後86件と検証条件を記録しました。強化・弱化・全身warp・level_up、追加斬撃、状態icon、戦闘計算・発火条件・対象選択・音・正式採用／ゲーム適用は別工程です。
