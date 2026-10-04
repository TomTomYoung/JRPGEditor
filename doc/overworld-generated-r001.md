# 生成フィールド4種の制作・検証記録

制作日: 2026-10-04。基準master: `245533d517f977969574d231945f9c9791179d88`。

[保存バッチ](../assets/tilesets/overworld-generated-r001/README.md)は `overworld-generated-r001` です。砂漠、沼、縦橋中間部、結界の4題材を、各32px原稿と16px派生として保存しました。個別チップは8枚、生成原画は4枚です。素材管理には `overworld-generated-r001-32` と `overworld-generated-r001-16` の2コレクションを追加しました。

すべてcandidateで、ユーザー承認はfalseです。既存比較4セット、旧AIPaint版、数値ID、既定マップの参照は変更していません。

## 原画とプロンプト

組み込みの `image_gen.imagegen` で1素材ずつ、合計4回生成しました。各原画は1254×1254pxの不透明PNGで、返されたファイルをそのまま保存しました。AIPaintによる作画・修正は今回行っていません。生成器が管理する具体的なモデル名はツールから返されていません。

英語プロンプトは[砂漠](../assets/tilesets/overworld-generated-r001/source/prompts/desert.en.txt)、[沼](../assets/tilesets/overworld-generated-r001/source/prompts/swamp.en.txt)、[縦橋](../assets/tilesets/overworld-generated-r001/source/prompts/bridge_vertical.en.txt)、[結界](../assets/tilesets/overworld-generated-r001/source/prompts/barrier.en.txt)にあります。各ファイルと同じ場所の `.ja.txt` が日本語訳です。プロンプトは既存比較ボードを目視したうえで、共通パレットと大きな形、陰影、接続方向を言葉で指定しました。参照画像ファイルの入力はありません。

同じプロンプトでも生成結果は変わり得ます。今回の画素を再現する入力は、保存した原画、切り出し設定、パレットです。

## 変換手順

四種とも全画面 `[0, 0, 1254, 1254]` を切り出します。区切り線の検出や自動トリミングは使いません。

原画をRGBへ変換してBOX平均で32×32に縮小し、[比較バッチと同じ順序の16色](../assets/tilesets/overworld-generated-r001/palette.json)へ減色します。RGB差の二乗和を最小にする色を選び、同値は先頭の色を採用します。ディザリングは使いません。

単純縮小では端に差が残ったため、32pxの外側2列を左右の向かい合う列と、外側2行を上下の向かい合う行と、それぞれ平均して同色化しました。平均は整数切捨て後に同じパレットへ戻します。左右、上下の順で処理します。縦橋はさらに左右の外側2列を既存生成版waterの `#39738B` に合わせました。内部を描き直す処理はありません。

変更された32px画素は砂漠8、沼60、縦橋41、結界10です。[処理前PNG](../assets/tilesets/overworld-generated-r001/evidence/pre-edge-32/)と[全変更座標・前後RGBA](../assets/tilesets/overworld-generated-r001/evidence/pixel-validation.json)を残しました。これは記録した接続処理であり、縮小・減色だけの比較バッチと処理内容を区別します。

調整済み32pxからBOXで16pxへ縮小し、同じパレットに再度減色しました。16px専用の描き直しは行っていません。接続調整を2px幅にすることで、BOX縮小後も上下左右に一致した端画素が残ります。

32px版の色数は砂漠2、沼7、縦橋9、結界9です。16px版は順に2、5、7、9色です。8枚すべて、不透明かつ共通16色の部分集合です。

## 判別性と反復の確認

[単体・原寸・3×3反復ボード](../assets/tilesets/overworld-generated-r001/evidence/contact-sheet.png)を目視確認しました。原寸の小さな表示と最近傍拡大を併記しています。これは制作担当による目視評価で、ユーザーの採用判定や第三者の識別テストではありません。

砂漠は明るい砂色と3本の湾曲した稜線が16pxに残ります。比較版の茶色い土とは明度と模様で区別できます。単一画像の反復なので同じ稜線の周期性は残ります。追加variationは別制作です。

沼は灰緑の地と濃い不定形の水溜まりが残り、青いwater、明るいgrassから区別できます。葦の細部は縮小で弱まり、16pxでは主に湿地の斑点として読み取れます。沼の輪郭を隣の草へ滑らかにつなぐ境界チップ、アニメーションは含みません。

縦橋は中央の茶色い床板と両側の暗い欄干が残ります。[既存水面上の5マス連続配置](../assets/tilesets/overworld-generated-r001/evidence/existing-context-preview.png)で上下の連続と左右の色を確認しました。32pxの中央床はx=9〜22、欄干確認列はx=7、24、16pxでは床x=5〜11、欄干x=3、12です。上下端は全画素一致し、左右端は既存waterと一致します。これは中間部の検証です。旧横橋との曲がり角、道路・岸との接続端部は未制作です。

結界はシアンの菱形と中心の明点が16pxでも残り、反復すると菱形の格子になります。発光の明暗を固定パレット内に収め、草・沼・砂・橋とは異なる形を維持しました。結界の作動アニメーションや通行条件は設定していません。

すべての上下端、左右端のRGBA一致を両寸法で検査しました。一致は同種反復の境界条件であり、異種地形や全方向オートタイルの完成を意味しません。

## 保存とアプリでの検証

各寸法セットに4枚のsource PNG、横一列Atlas、Manifest、production.json、8×8セルの反復見本JSON/PNGを保存しました。Atlasは32px版128×32、16px版64×16、反復見本はそれぞれ256×256、128×128です。見本はvisual専用で、gameplay semanticsを含みません。

[Manifest検証](../assets/tilesets/overworld-generated-r001/evidence/manifest-validation.json)では、現行DQ1Editorの解析・検証・シリアライズ往復、素材管理モデル、64セル見本、原画とプロンプトの参照を確認しました。両セットでanimationsとautotilesは0件です。

[Chromium検証](../assets/tilesets/overworld-generated-r001/evidence/browser-validation.json)では、ローカルHTTPのプロジェクトサブパスから実アプリを開き、両コレクションの4チップと見本、candidate表示を確認しました。全8枚のPNGダウンロード、全原画・英語/日本語プロンプトのHTTP 200、素材管理からチップ編集画面への4枚の引渡しに成功しました。記録対象のJavaScriptページエラーとHTTPエラーは0件です。PC版と390px幅の画面を保存しました。

HTML静的検査と、取得した非monster系のNodeテスト111件も成功しました。ローカル作業用取得では未変更のmonster系テストと旧overworld素材一式を省いているため、この111件をリポジトリ全テスト数とは扱いません。全体のNodeテストはPRのCIでも確認します。

保存済み原画からのRGBA再現、接続検証、元の比較バッチの保全、既定マップ非変更を確認する記録は [package-validation.json](../assets/tilesets/overworld-generated-r001/evidence/package-validation.json) です。

## 次に残るもの

この4種の静止候補は新方式の未制作一覧から外します。生成版の不足は、水際16形状×4フレームの64枠、沼の追加2フレーム、道路の残り12形状、橋の端部、地形境界、入口の用途確定です。既存water候補をf0に使う場合、水系の追加画像は63枚です。候補を正式にまとめる際に、既存比較版の同種接続も別に確認します。

町・室内・城・ダンジョン、キャラクター、物体は従来の制作計画に従います。既存マップへの自動採用は行っていません。
