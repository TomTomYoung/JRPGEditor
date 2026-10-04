# 生成水際・静止16形状の制作記録

制作日: 2026-10-04。基準master: `4ef931b59de3365dc691bacd98d3986fdf9bd437`。先行する4種追加PR #43がマージされた後の制作です。

保存単位は [overworld-shoreline-generated-r001](../assets/tilesets/overworld-shoreline-generated-r001/README.md) です。32px原稿と16px派生の独立2コレクションを追加しました。すべて `candidate / user_approved: false` です。旧AIPaint版、比較4コレクション、生成補完4種、既定マップは保持しています。

## 今回の制作数

4近傍の水際15形状と全面水1形状、合計16形状の静止f0を制作しました。北1、東2、南4、西8で、水がある隣接方向のビットを立てます。mask 15は全面水です。

各コレクションに配置見本用の既存草地を1枚収録しているため、素材管理の表示件数は17枚です。草地は比較生成版 `grass_a` の再利用で、新しい地形の制作数には足しません。個別PNGは両寸法で34枚、新規水系は16題材×2寸法の32枚です。

水際オートタイルは各Manifestに1定義、members 0〜15を明示しました。animationsは0件です。4フレーム構成の64枠のうち、今回制作したのはf0の16枠です。f1〜f3の48枠と16形状分のanimation登録が残ります。

## 生成原画とプロンプト

組み込みの `image_gen.imagegen` を使い、全面水と北側の直線状の岸を生成しました。水の初稿は16pxに縮小すると波が点状に弱まったため、同じ原画を参照して波の幅と太さを増やす編集を1回行いました。生成2回と編集1回、計3回です。AIPaintは使っていません。原画は各1254×1254pxです。

採用した入力は `source/generated/water-v2.png` と `north_shore.png`、初稿は `water.png` として保持しています。生成器の出力PNGはそのまま保存しました。実行した英語プロンプトと日本語訳は [source/prompts](../assets/tilesets/overworld-shoreline-generated-r001/source/prompts/) にあります。原画と再利用草地のSHA-256は [conversion.json](../assets/tilesets/overworld-shoreline-generated-r001/source/conversion.json)、生成経路は [generation.json](../assets/tilesets/overworld-shoreline-generated-r001/source/generation.json) です。

これは独立に生成した16枚を並べる方式ではありません。生成した原画2系統の色・質感を使い、接続に必要な形状を決定的な変換で作る方式です。変換内容も原画と一緒に保存します。

## 切り出し・縮小・減色・形状展開

水面は全画面 `[0, 0, 1254, 1254]` をBOXで32×32へ縮小します。岸は `[0, 220, 1254, 500]` の帯を切り出し、BOXで32×8へ縮小します。草・土・浅瀬の部分を4分の1チップの深さへ収めるための、記録した縦横別の縮小です。

両入力を既存比較バッチと同じ順序の16色へ、RGB距離の二乗和が最小になる色を選んで減色します。同値はパレットの先頭側を使い、ディザリングは使いません。

水面の外側2pxを既存水色 `#39738B` に揃えます。岸の外側2行を既存草地色 `#568447` に揃え、帯の左右それぞれ外側2列を向かい合う列と平均して同色化します。処理前と処理後のPNG、全変更画素は [evidence](../assets/tilesets/overworld-shoreline-generated-r001/evidence/) に保存しています。

水を基本面とし、水が隣接しない辺に岸の帯を置きます。北は `strip[y,x]`、東は `strip[31-x,y]`、南は `strip[31-y,x]`、西は `strip[x,y]` で参照し、転置と反転で向きを変えます。複数の岸が重なる角は最も近い辺を使い、同距離は北・東・南・西の順です。岸の深さは32pxで8pxです。強い方向性を持つ落ち影は原画に指定していません。

完成した各32px形状をBOXで16×16へ縮小し、同じパレットに再減色します。16pxの独立作画ではありません。再利用草地は比較32px画像から同じ処理で16pxに派生させ、既存比較16pxとRGBAが一致することも確認しています。

各形状の深い水面領域を32pxの白黒マスクとして保存しました。後続のアニメーションでこの領域だけを変更すれば、今回の岸を固定してフレームを制作できます。今回のバッチには静止画像のみを登録しています。

## 画素・接続の検証

[pixel-validation.json](../assets/tilesets/overworld-shoreline-generated-r001/evidence/pixel-validation.json) に使用色数、不透明性、RGBAハッシュ、端の調整画素、接続検査の件数を記録しました。全チップは共通16色内です。16pxの全面水にも基底の青と異なる画素が15個残っています。

32pxでは、接続可能な水同士の全組合せについて中央16pxの辺を2,048画素比較しました。角の文脈も一致する組合せでは全辺を1,024画素比較し、草地に接する閉じた辺も1,024画素確認しました。16pxでは順に1,024、512、512画素です。いずれも一致しました。これは合計6,144画素の比較です。

4近傍だけでは斜めの隣接情報を表せません。角の文脈が異なる水同士には、各寸法で96組の角部分の不一致があります。中央の通水部分は接続しています。これは今回隠さず残した既知の表現制約であり、任意配置で全画素がつながる保証はしていません。[内角の限界例](../assets/tilesets/overworld-shoreline-generated-r001/evidence/four-neighbor-inner-corner-limit.png)を保存しました。斜め内角を揃える場合は47タイル等の別セットが必要です。

[一覧ボード](../assets/tilesets/overworld-shoreline-generated-r001/evidence/contact-sheet.png)の原寸と整数倍表示、[湖・島・細い川・孤立池の見本](../assets/tilesets/overworld-shoreline-generated-r001/evidence/sample-map-16-preview.png)を目視確認しました。16pxでも草・岸・水面の区別と波の横方向の形が残ります。単一の水面から作ったため波の周期性はあります。これは制作担当の目視評価で、ユーザーの正式採用ではありません。

## エディターでの検証

32pxのAtlasは128×160、16pxは64×80です。最後の行の空き3枠は透明で、Manifestのチップには登録しません。配置見本は24×15セルで、32px版は768×480、16px版は384×240です。見本にterrain/passable/eventは含めません。

[Manifest検証](../assets/tilesets/overworld-shoreline-generated-r001/evidence/manifest-validation.json)では、現行モジュールによる解析・保存往復・素材管理の読込に加え、実際の `applyAutotileBrush` で全16マスクを作りました。360セルの配置見本も、水セルを順方向・逆方向に描いて同じID配置になることを確認しています。

[ブラウザ検証](../assets/tilesets/overworld-shoreline-generated-r001/evidence/browser-validation.json)には、両コレクション17チップ、16個のマスク選択、全17枚のsource PNGのHTTP取得、代表4形状（0・5・10・15）のPNGダウンロードと寸法、原画と変換記録の参照、編集画面への受渡しを記録しています。記録対象のページエラーとHTTPエラーは0件です。PCと390px幅の表示を保存しています。

Pythonの再現処理で、全チップ・Atlas・配置見本のRGBA、成分画像、深い水域のマスク、Manifestと制作情報が一致します。原画を再生成することなく、保存した入力から検証できます。HTML静的検査とローカル取得済み非monster系Nodeテスト111件も確認し、リポジトリ全体はPRのCIで確認します。

## 次の不足

水系は静止16形状が候補として揃いました。次はf1〜f3の48枚を制作し、岸の固定、全フレームの接続、ループを確認してanimationsを登録します。既存比較の単独 `water` は履歴として保持し、今回の水面候補へ自動差し替えません。

その他の生成版不足は、道路の残り12形状、橋端部、沼の追加2フレーム、異種地形境界、町・城・洞窟入口の用途確定です。今回の制作は、町・室内・城・ダンジョンの完成や、既存マップへの正式採用を意味しません。
