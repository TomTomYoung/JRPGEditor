# 篝火4フレーム r001

器付き篝火を透過1セル・4コマ、32px原稿と16px派生の各4枚として制作したcandidateです。150ms×4の600msループを各寸法1定義登録し、素材管理は56コレクションです。

## 原画・変換と固定部分

組込み画像生成1回で新規4コマの原画シートを制作しました。原画に他画像は入力していません。[原画・英日プロンプト・変換設定](../assets/objects/brazier-generated-r001/source/) を保存しています。器付きの地上物体で、既存の松明・暖炉は変更しません。

1254×1254px RGBA原画から設定済みの600px正方形4区画を切り出します。alpha>=128の二値化、BOXで28×28へ縮小、松明と共通の16色への最近色変換、二値透過を適用し、32×32の(2,2)へ配置します。完全透過のRGBは0です。

32pxではy>=20と、y>=14の非炎色（パレット後半10色）をf0から共通化します。器と台座・脚は全コマで画素一致し、炎は4種類の形を保ちます。16pxは完成した32pxをBOX縮小・減色した後、縮小時に混ざる炎と器の縁を揃えるため、非炎色の領域をf0から再固定します。両寸法のマスクと変更前後の全座標・色を保存しています。

## 配置

ID0〜3がf0〜f3、基準配置はID0です。1セル内に収めた透過物体として床に重ねます。地面との継ぎ目を持つ地形素材ではありません。sample-mapは4個の篝火が同位相で再生する確認用です。placement-rules.jsonに下辺寄せの基準点と600ms周期を記録しました。

## 検証

- 再生成47ファイルが一致。全8枚で二値透過、透過RGB=0、16色以内、四辺に余白、全4位相相異、器・支持部の画素一致。
- Manifestの読み書き往復、候補状態、PNGと出典URL、時間境界20件を確認。
- 全8PNGのダウンロードと画素一致。選択・反復Canvas各8件、全4位相の時間再生と配置Canvasが原稿に一致。
- 5地域×4位相×2寸法の40背景合成がブラウザーの合成結果と一致。主人公との寸法比較を含むPNG/GIFを保存。
- 編集画面の各4枚・各1ループが4コマ再生。390px幅でページ横溢れ0、ページ例外・HTTP失敗0。
- ローカル既存Node111件と静的検査成功。GitHub全体CIはPRに記録。

証跡は [evidence](../assets/objects/brazier-generated-r001/evidence/) に保存しています。

```sh
python assets/objects/brazier-generated-r001/scripts/reproduce.py --check
node assets/objects/brazier-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/objects/brazier-generated-r001/scripts/verify_browser.cjs
```

照明・ダメージ・接触・イベント・正式採用は別工程です。次は制作計画10.21のワープ4フレームです。
