# 戦闘エフェクト属性3用途 r001

制作日: 2026-10-09 (JST)
基準: PR #91反映後のmaster `27a4f9ffea6ff4f1896810e5ca1fb6ee9ece0863`
状態: 独立candidate、`user_approved=false`

制作計画10.42の氷・雷・毒を各4コマ、64px原稿／32px派生の計24PNGへ制作しました。新規2コレクションを追加し、素材管理は84→86件です。

保存先: [`assets/battle/effects/battle-effect-elements-generated-r001/`](../assets/battle/effects/battle-effect-elements-generated-r001/)

| 用途 | ID | 時間 | 合計 | セル内基準点（64／32） |
|---|---|---|---|---|
| ice / 氷 | 0〜3 | 120ms×4 | 480ms | (32,32)／(16,16) |
| lightning / 雷 | 4〜7 | 80/80/120/120ms | 400ms | (32,32)／(16,16) |
| poison / 毒 | 8〜11 | 160ms×4 | 640ms | (32,32)／(16,16) |

各寸法12枚、4列×3行Atlas（256×192／128×96）、全12コマsample、3非ループ定義、autotile0です。

![32px全コマ・整数4倍](../assets/battle/effects/battle-effect-elements-generated-r001/evidence/atlas-32-4x.png)

## 原画・変換

組込み `image_gen.imagegen` で用途別の透過2×2原画を新規3回生成しました。参照画像はなく、全3版を無変更保存。[実送信英語・日本語訳](../assets/battle/effects/battle-effect-elements-generated-r001/source/prompts.md)、[生成履歴](../assets/battle/effects/battle-effect-elements-generated-r001/source/generation.json)、[変換設定](../assets/battle/effects/battle-effect-elements-generated-r001/source/conversion.json)を保持しています。

3原画とも1254×1254 RGBA。627px正方形の均等2×2切出し→alpha128閾値・透明RGB0→共通56×56 BOX縮小→64セルの(4,4)へ配置→固定16色／二値透過→完成64からBOX32→同じパレット／透過、の順です。全用途・全コマで同じ幾何変換を使い、コマ別の外接矩形フィットや再中心合わせはありません。閾値以上の原画画素の切り落とし0、四辺余白4／2px、全コマ非空かつ用途内4コマが別画像です。

初期の全体MEDIANCUT16では毒の黄緑が消えたため、縮小済み原画の画素から氷5色・雷4色・毒の紫5色／緑2色を抽出し、共通16色に固定しました。毒の緑分類はG>1.2RかつG>1.2B。色距離で最近色へ割当て、ディザなし。初期パレットも履歴に保持しています。原画への描き足し・手描き・AIPaint使用はありません。

[補正履歴](../assets/battle/effects/battle-effect-elements-generated-r001/source/corrections.json)は36段階・940,943画素の全座標／前後RGBAをgzip JSONLへ保存。縮小・配置は別途明示。原画から149出力を再生成し、すべてバイト一致しました。

## 配置・再生

全3用途とも、320画面で配置済み人物の可視alpha外接矩形中心を整数化し、640画面はその2倍にします。背景→人物→効果→UIの順で、全セルと下部UIの最小距離は12／24pxです。人物のalpha・既存背景・UIを保持しています。

[専用プレビュー](../assets/battle/effects/battle-effect-elements-generated-r001/preview.html)は単発の合計時間で非表示、反復確認は200ms空白後に再開します。Manifestは`loop=false`。現行素材管理／編集画面は最終コマを保持するため、その動作も確認・記録しました。毒は一過性の滴や靄で、継続する状態iconやダメージ処理ではありません。

## 検証

| 項目 | 結果 |
|---|---|
| 既存保持 | 959依存ファイルのGit blob／SHA256照合。以前の84collectionを保持 |
| 素材 | 24PNG、共通16色、二値透過、透明RGB0、固定基準点、余白4／2px |
| 再現 | 149出力すべてバイト一致 |
| 配置・全コマ | 1,680配置、40体×7背景×2寸法×3用途×4コマ＝6,720描画 |
| Pillow／Chromium | 5,784完全一致、936は既存人物の半透明画素だけRGB最大1。alpha／領域外差分0 |
| 参照パッチ検査 | 元人物範囲をPillow参照へ戻した後、全6,720画面のSHA256一致 |
| 時間境界 | Node90件・ブラウザ180件。終了後消去、反復空白、再開、一時停止、シーク |
| 保存・編集 | 全24PNG保存／全24編集書出しが復号画素一致、6定義×4コマの時間再生・終端保持 |
| 表示 | 全コマstrip6件、UI条件84件、原寸／整数2倍、390pxでページ横溢れ0 |
| ローカル回帰 | 関連Node73件、静的検査成功 |
| ブラウザ | Chromium153.0.8010.0、ページ例外0・HTTP失敗0、実catalog86件、応答差替えなし |

[検証集計](../assets/battle/effects/battle-effect-elements-generated-r001/evidence/validation-summary.json)、[ブラウザ全件](../assets/battle/effects/battle-effect-elements-generated-r001/evidence/browser-validation.json)、[再現](../assets/battle/effects/battle-effect-elements-generated-r001/evidence/reproduction.json)、[目視記録](../assets/battle/effects/battle-effect-elements-generated-r001/evidence/visual-review.json)に詳細を保存しました。ローカルは部分チェックアウトなので、全体Node／ブラウザCIの対象head・run・結果はPR本文へ記録します。

両寸法の全コマ、320側の全7背景・40体のピーク比較、640側の大型人物合成と素材管理を目視しました。毒と紫の人物、氷と水色の人物、雷と黄色の人物では色差が小さくなる組合せがあり、緑の滴や明るい芯・形状・時間変化を含めて確認しています。32pxの開始・残光は少数の画素による局所効果です。

## 再実行・次工程

```sh
python assets/battle/effects/battle-effect-elements-generated-r001/scripts/reproduce.py --check
node assets/battle/effects/battle-effect-elements-generated-r001/scripts/verify_contract.mjs
node assets/battle/effects/battle-effect-elements-generated-r001/scripts/verify_browser.cjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
node test/p0-static-check.mjs
```

Python/Pillow/NumPy、Node、Playwright/Chromiumを使用。必要なら`DQ1_CHROMIUM`・`DQ1_FONT_CSS`を指定します。前バッチから再利用したプレビュー／検証スクリプトは今回の用途・時間・件数に適合させています。

次は10.43の強化・弱化の制作範囲確認です。回復・毒との見分け、基準点、動き、時間を先に確定します。[次工程定義](../assets/battle/effects/battle-effect-elements-generated-r001/next-batch.json)を参照してください。全身warp・level_up、正式採用・戦闘計算・発火条件・ゲーム適用は別工程です。
