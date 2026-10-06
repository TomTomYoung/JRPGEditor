# 松明4フレーム r001

2026-10-06 (JST)。PR #67反映後のmaster `37111d1656a591fec2e5b176b7ade3760b6c7ebf` を基準に制作しました。画像生成→ドット化によるcandidateで、正式採用・照明・ダメージ・接触・イベントは別工程です。

[32px素材管理](../assets.html?collection=torch-generated-r001-32) / [16px素材管理](../assets.html?collection=torch-generated-r001-16) / [生成原画と英日プロンプト](../assets/objects/torch-generated-r001/source/prompts.md)

## 収録

透過1セルの立て松明です。壁固定型ではありません。32px原稿と16px派生の各4枚、ID 0〜3を `torch-flame` の150 ms×4コマ、600 msループとして登録しました。Atlasは4列×1行、128×32と64×16です。代表は1枚、全コマ表示は4枚、animationは1定義、autotileは0です。素材管理は52コレクションになります。

炎の形は左へ傾く中形、上へ伸びる形、右へ傾く中形、低く広い形の順です。木の柄・鉄の受けと足はf0から共通化し、支持部の揺れを抑えています。32px下半分16行と16px下半分8行は全コマで完全一致します。

## 原画と変換

組込み `image_gen` を1回使用し、透明な2×2シートを生成しました。[原画](../assets/objects/torch-generated-r001/source/torch-sheet.png) は1254×1254 RGBAです。送信した英語プロンプトと日本語訳、原画SHA256・切り出し・パレット・変換手順を保存しました。

4領域の切り出しは `[54,12,654,612]`, `[640,12,1240,612]`, `[54,610,654,1210]`, `[640,610,1240,1210]`。右端・下端は排他的です。各600×600領域を、原画alpha 128以上を残してBOXで28×28へ縮小し、16色パレットのRGB距離最小色へ減色します。縮小後alphaも128以上を不透明とし、透明RGBを0へ揃え、32pxキャンバスの(2,2)へ配置します。

支持部はf0の不透明画素のうち、y≥16の全色と、y≥11の支持部用パレット10色を固定マスクにします。他コマの同領域にある支持部色を除いてf0を重ねます。炎用6色は上部に保持します。処理前の各コマ、支持マスク、変更した全座標・前後RGBAを記録しました。これは保存済み生成原画からの切り出し・減色・合成で、新たな手描き原画の代用ではありません。

16pxは仕上げた32pxをBOX縮小し、同じパレット・透過閾値で再減色した派生です。全コマの周囲に透明余白があり、炎は4枚とも異なります。小サイズでは柄の巻き付けや鉄の細部は簡略化されています。

根拠: [変換設定](../assets/objects/torch-generated-r001/source/conversion.json)、[画素検証・変更座標](../assets/objects/torch-generated-r001/evidence/pixel-validation.json)、[配置ルール](../assets/objects/torch-generated-r001/placement-rules.json)。

## 検証

- 46生成ファイルを読み取り再生成で照合。原画ハッシュ、16色以内、二値透過、透明RGB、余白、支持部固定、炎4コマの差を確認。
- 2 Manifestを既存validator・serialize/parseで検証。代表1枚・全4枚・animation1件・autotile0件、境界時刻20件を確認。
- 実HTTP `/DQ1Editor/` 配下のChromiumで全8PNG取得と画素一致、全8コマの選択・反復Canvas一致、600 msループの全位相と配置Canvas一致。
- 5地域の床と主人公へ合成した4位相×2寸法を、ブラウザー側でも独立に合成し、計40地域・位相の画素一致を確認。
- チップ編集画面へ各4枚・1定義を渡し、4コマの再生を確認。ページ例外・HTTPエラー0、390px幅の横はみ出し0px。
- ローカル既存Node111件・静的検査成功。カタログ登録数の既存テストは50から52へ更新。GitHub全体CIはPRへ記録します。

[Manifest検証](../assets/objects/torch-generated-r001/evidence/manifest-validation.json)、[ブラウザー検証](../assets/objects/torch-generated-r001/evidence/browser-validation.json)、同evidence配下の原寸・拡大・背景比較PNG/GIFと実画面を参照します。

背景比較の行順はフィールド、町、室内、城内、ダンジョンです。各行に松明と主人公を並べています。発光による周囲の明るさや影の変化を実装したものではありません。

## 再現

PythonはPillow・NumPy、ブラウザー試験はNode PlaywrightとChromiumが必要です。

```sh
python assets/objects/torch-generated-r001/scripts/reproduce.py --check
node assets/objects/torch-generated-r001/scripts/verify_manifest.mjs
node assets/objects/torch-generated-r001/scripts/verify_browser.cjs
```

`--check` を外すと生成物を再出力します。実行ファイルは `DQ1_CHROMIUM`、Work環境のPlaywrightは `CODEX_PRIMARY_RUNTIME_NODE_MODULES` で指定できます。原画を再生成する必要はありません。

次は計画10.19として、既存室内暖炉を基に、木床・石床の2×2部材を保つ4フレームを候補制作します。
