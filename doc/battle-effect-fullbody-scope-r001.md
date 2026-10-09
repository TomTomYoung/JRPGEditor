# 全身ワープ・レベルアップの制作範囲 r001

確認日: 2026-10-10 (JST) · 基準master `fb27ea503a9e0417b005374fb06330f8d05129f7`（PR #94反映後）

**次の原画は全身ワープ・レベルアップ各6コマ、160px原稿／80px派生、計24PNGです。** 今回は寸法・配置・再生の検査図形で仕様を検証しました。新規原画0、production追加0、素材管理88件を保持しています。

[専用preview](../assets/production/battle-effect-fullbody-scope-r001/preview.html) · [次工程の制作定義](../assets/production/battle-effect-fullbody-scope-r001/next-batch.json) · [全40体の被覆測定](../assets/production/battle-effect-fullbody-scope-r001/evidence/body-coverage.json)

| 用途 | 形・色・動き | フレーム | 時間 |
|---|---|---|---|
| warp_fullbody | 紫／藍と薄紫の芯。足元から左右の門と途切れた楕円が身体を囲み、上へ閉じて消える | 芽→上昇→全高→ピーク→収束→残光 | 120ms×6＝720ms |
| level_up | 象牙／黄色の星と珊瑚色の縁。斜めの光条と四芒星が全身の周囲へ広がり、上昇して消える | 火花→扇状→拡大→ピーク→分散→残星 | 140ms×6＝840ms |

矢印・文字・数字は入れません。ワープは紫／緑の毒滴と、レベルアップは金の上向き山形の強化・ミント色の回復弧と区別します。確定パレットと実際の形の可読性は生成原画で改めて検証します。

## セル・基準点・被覆

承認済み40体の元PNGを復号し、alphaが0より大きい全画素を測定しました。320表示の最大幅53px、最大高59px。64pxセルでは上下4pxの余白を引くと56pxしか残らないため、全身用に80pxを採用します。640表示は原稿160pxを使います。

320表示の基準点は可視alpha矩形の水平中央（切捨て）と下端。セル内(40,68)へ合わせます。浮遊体は持ち上がった可視下端へ追従。160pxでは基準点(80,136)、配置も正確に2倍です。全コマ同じ登録位置で、個別の再中心合わせはしません。

80pxで身体を収める半開区間は`[10,5,71,72]`。全40体の可視矩形との間に上下左右4px以上の余裕があります。ピークの演出外形は`[8,4,72,73]`へ達し、身体の周囲を囲む設計です。**全身とは外形の範囲であり、全画素を不透明に塗りつぶす意味ではありません。** 人物の画像・alpha・位置を変更せず、転移先や消失処理も実装しません。

背景→既存人物→前面効果→既存UI。地上体のセルはy84〜164、UI開始y168まで4px、640では8pxの間隔です。浮遊体のセル下端はy144、間隔24px。40体×2用途×2寸法＝160配置、7背景で1,120条件を検証しました。レベルアップも全身の周囲へ星を広げるため同寸法を使い、局所的な強化と分けます。小型体も同じセルで、大きな演出になる点は次工程の目視対象です。

![検査図形と既存実素材の原寸比較](../assets/production/battle-effect-fullbody-scope-r001/evidence/comparison-80.png)

矩形と白いコマ識別印は検査用です。ワープの門やレベルアップの星の原画ではなく、絵の品質・動きの自然さを判定したものではありません。

## 既存mapワープの保持

既存map warpは16/32px、200ms×4の800msループ。静止マーカーと光は別素材のままです。比較previewでは元の配置規則に従い、可視下端、セル内中心(8,8)／(16,16)、人物の背面へ描きます。新しい全身ワープの前面単発効果へ置換せず、自動で重ね合わせもしません。

比較用の回復・強化は既存32/64pxの4コマ実素材を可視下端に配置します。新規6コマと既存4コマのstripは実寸で表示し、コマ数を切り詰めません。

## 再生と素材管理

新2用途は`loop=false`。専用previewは合計時間で効果だけ非表示、反復は200msの空白を挟みます。先頭から再生、停止、シーク、選択時リセットを検証。既存map warpの800msループも維持します。

素材管理／編集画面の既存挙動は最終コマ保持で、自動消去しません。素材管理の時間はコレクション内で共有されるため、時間検査は定義ごとに再読込して開始点を揃えました。runtime改修はしていません。

各寸法12枚、ID0〜5が全身ワープ・6〜11がレベルアップ。6列×2行Atlasは960×320／480×160、sample6×2、各2非ループ定義、autotile0。今回の検査用2collectionはブラウザ応答にだけ追加し、実catalogへ登録していません。80/160pxの任意整数セルを現行validator、保存、編集、再生が扱えることを検証しました。

## 検証結果

| 項目 | 結果 |
|---|---|
| 元素材保持 | 1,398依存のGit blob／SHA256一致、既存88collection保持 |
| 決定的再現 | 43出力のバイト一致、検査PNG24枚 |
| 身体被覆 | 40体全非ゼロalpha画素、両寸法、4/8px以上の矩形余裕 |
| 全合成 | 40体×7背景×2寸法×2用途×6コマ＝6,720件、参照Canvas全RGBA一致 |
| 境界保持 | セル外・UIの変更0、単発終了時の残画素0 |
| 時間境界 | Node76件、ブラウザ152件、既存mapループ22件 |
| PNG取得 | 全24保存・全24編集書出しが復号画素一致 |
| 実時間再生 | 素材管理24コマ・編集24コマ、4非ループ定義の終端保持 |
| UI | 原寸／整数倍、全コマstrip10条件、390px横溢れ0 |
| 回帰 | 関連Node73件、静的検査、ページ例外／HTTP失敗0 |

完全な全体CIは対象head、run URL、件数をPR本文へ記録します。ローカルは部分checkoutのため、旧monster／overworld依存を含む全149件とブラウザ統合18件は完全checkoutのCIで確認します。

[検証集計](../assets/production/battle-effect-fullbody-scope-r001/evidence/validation-summary.json) · [ブラウザ全件](../assets/production/battle-effect-fullbody-scope-r001/evidence/browser-validation.json) · [仕様](../assets/production/battle-effect-fullbody-scope-r001/scope.json)

```sh
python assets/production/battle-effect-fullbody-scope-r001/scripts/reproduce.py --check
node assets/production/battle-effect-fullbody-scope-r001/scripts/verify_contract.mjs
node assets/production/battle-effect-fullbody-scope-r001/scripts/verify_browser.cjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
node test/p0-static-check.mjs
```

Python/Pillow、Node/Playwright/Chromiumを使用。必要なら`DQ1_CHROMIUM`・`DQ1_FONT_CSS`を指定します。

## 次工程10.46

組込み画像生成で各用途3列×2行の透過原画を作り、全版・実送信英日プロンプト・参照を保存。固定格子切出し、全6コマ共通変換で160px原稿を作り、完成160からBOX80を派生します。余白8/4px、二値alpha、透明RGB0、共通16色以内、ディザなし。全変更画素を記録します。

計24PNG、独立candidate2collectionを追加し88→90件とする予定です。`user_approved=false`。全6コマの形・色・動き・被覆外形・小型体への強さを、原寸80pxと7背景で改めて目視します。追加斬撃、状態icon、状態計算、発火、対象選択、音、正式採用／ゲーム適用は別工程です。
