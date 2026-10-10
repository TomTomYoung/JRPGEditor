# 老人elderの歩行制作範囲 r001

2026-10-11。PR #100反映後のmaster `c6fcb4388334d68ddd780f53759e74ac4669d769` を基準に制作計画10.51を実施しました。既存6人物・96PNGを保持し、次に制作する老人 `elder` の外観・寸法・歩行・変換・比較条件を定義します。今回は原画生成0回、production PNG追加0、catalog94件のままです。

正本は [次バッチ定義](../assets/production/elder-walk-scope-r001/next-batch.json)。[比較・寸法画面](../assets/production/elder-walk-scope-r001/preview.html)では既存6人物と可視範囲の設計枠を表示します。枠は完成した老人の輪郭ではありません。

## 外観の決定

高齢の成人男性。帽子を着けず、頭頂の薄い髪と左右から後頭部へ回る白髪、短い白ひげ。青緑の腰丈の上着、細い茶色の腰帯、こげ茶のズボン、茶色の短靴とします。頭と肩を少し前へ傾け、両脚と靴が見える外形にします。

初回は杖なしです。脚・腕・上着の裾で歩行を表し、杖の接地位相を持ち込みません。白髪と短いひげ、短い上着の組合せで区別し、魔術師の持物も先に決めません。後ろ姿には後頭部の白髪を描き、顔のひげを描き込みません。

| 既存人物 | 老人との外形の区別 |
|---|---|
| 主人公 | 白髪・短いひげ、少し低い姿勢 |
| 男性村人 | 茶髪から白髪、青緑の腰丈上着 |
| 兵士 | 帽子・兜・鎧を着けない |
| 商人 | 黄土色の帽子・荷袋を持たない |
| 僧侶・治療役 | 白い長衣にせず、上着とズボンを分ける |
| 女性村人 | 団子髪・前掛け・長い裾を使わない |

[16色の開始配色案](../assets/production/elder-walk-scope-r001/palette-plan.json)を保存しました。既存パレットは変更しません。実際の原画と16pxでの識別を見て、次バッチの最終共通パレットを決めます。

## 次バッチの枚数・配置

`assets/characters/elder-generated-r001/` に、同一人物の4方向×2コマを32px原稿8枚・完成32pxから16px派生8枚、計16PNGとして制作します。原画は1題材の4列×2行シートを基本とし、再生成した全版を保持します。生成回数は制作時に実測します。

| 方向 | ID | Atlas列 | 行 |
|---|---|---|---|
| down | 0 / 1 | 0 | コマ0 / 1 |
| left | 2 / 3 | 1 | コマ0 / 1 |
| right | 4 / 5 | 2 | コマ0 / 1 |
| up | 6 / 7 | 3 | コマ0 / 1 |

Atlas/sample4×2、各寸法4ループ、180ms×2=360ms、autotile0。独立candidate2件を追加し、`user_approved=false`、catalog94→96件を予定します。上限100件に対する残りは4件です。

| 条件 | 32px原稿 | 16px派生 |
|---|---|---|
| セル | 32×32 | 16×16 |
| 可視範囲（右端・下端を含まない） | [4,4,28,30) | [2,2,14,15) |
| 高さ上限 | 26px | 13px |
| 足元基準 | (16,30) | (8,15) |
| 最下端の可視画素 | y29 | y14 |

足元を既存6人と揃え、少し前に傾いた姿勢を表すため高さ上限を既存の28pxから2px下げます。これは外形の制作目標です。完成PNGが出るまで老人としての識別性や歩行の自然さは判定しません。

## 生成と変換の条件

組込み画像生成→ドット化を使います。男性村人・僧侶・女性村人のAtlasを見て視点と人物寸法を参照し、実送信英語プロンプトと日本語訳・全原画版・参照・生成条件を保存します。

全8体のalphaと格子を測定し、共通の等方縮尺 `min(26/最大高さ,24/最大幅)` を使います。各寸法の整数化はfloor、セル中央と足元30へ配置。コマ別の縦横変形を避け、切出し画素の欠落を検査します。頭と胴中央の位相位置を揃え、脚・腕・短い裾の動きを残します。変更は全座標のbefore/after RGBAを保存します。

共通16色以内、二値alpha、透明RGB0、ディザーなし。16pxは完成32pxからBOX縮小し、同じパレットへ減色・二値化。16pxだけを別生成せず、必要なら32px側の見え方から修正して補正履歴を残します。

## 今回の検証

- 基準masterの442入力をGit blob/SHA256で照合。4文書とcatalogはスナップショットを保存しました。
- 全93 tilesetの意味往復、全sample、monster40体のapproved参照、catalog94件保持を確認。
- 既存6人物96PNGと12 Atlasをデコードし、寸法・二値透過・透明RGB0・パレット・下端・Atlas切出しを照合。48方向ペアすべてに下半身の位相差があります。
- 5地域の床・壁・開扉・階段、42参照PNGをデコード。草地が同一画素でもフィールドと町は別パスなので、2寸法とも個別の参照として数えます。
- 老人のメモリ内Manifest2定義・各8枠・4ループ・sample・80時間境界を検査。登録はしません。catalog96/100件は受理、101件は拒否することを実コードで確認。
- 設計16セル・56領域対の非交差、2寸法の倍率関係、足元と高さ上限を検査。Python14出力をバイト一致再現。
- Chromiumで2寸法×2倍率×2コマ×5地域の40条件を確認。既存人物のcanvasはPillow参照とRGBA一致、地域42画像の参照集合・寸法も一致。モバイル横溢れ0。計画中の4ループはブラウザでも80時間境界を検査。
- 関連Node30件と静的検査成功。最新headの全体CIはPR本文へ記録します。

記録: [画素](../assets/production/elder-walk-scope-r001/evidence/walking-pixels.json)、[寸法](../assets/production/elder-walk-scope-r001/evidence/geometry.json)、[定義・容量](../assets/production/elder-walk-scope-r001/evidence/scope-validation.json)、[ブラウザ](../assets/production/elder-walk-scope-r001/evidence/browser-validation.json)。

```bash
python assets/production/elder-walk-scope-r001/scripts/reproduce.py --check
node assets/production/elder-walk-scope-r001/scripts/verify_scope.mjs --check
node assets/production/elder-walk-scope-r001/scripts/verify_browser.cjs
```

PythonはPillow/NumPy、ブラウザはPlaywright/Chromiumを使用。必要なら`DQ1_CHROMIUM`と日本語フォントCSSの`DQ1_FONT_CSS`を指定します。比較画面はrepositoryをHTTPで配信して開きます。

## 次工程10.52

定義した老人を原画生成し、全16PNG保存/編集書き出し・両画面の全方向再生・原寸での識別・5地域への合成・全補正の再現・最新headのCIを検証します。今回の寸法図やメモリ内定義を、未生成の老人の完成検査として扱いません。NPC AI・会話・サービス・接触・通行・遮蔽・正式採用・ゲーム適用は別工程です。
