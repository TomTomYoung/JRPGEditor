# 生成草／土境界 r001 制作・検証記録

制作日: 2026-10-04 (JST)。基準master: `a7c4e9a5b20b7638ca430ae003f69f2b13e2bb68`（PR #48マージ後）。

反映確認: 2026-10-05 (JST)、[PR #49](https://github.com/TomTomYoung/DQ1Editor/pull/49) はmasterへマージ済みです。merge commitは `d28c50c2b4648184f9e83139501916bc7041a0d0`。素材の状態は引き続きcandidateです。

草原と土の境界14形状を画像生成からドット化しました。32px原稿と16px派生を独立したcandidateコレクションとして保持しています。既存マップへの自動採用、既定tilesetの変更、正式承認は行っていません。

## 収録と配置方式

保存先は [overworld-grass-dirt-generated-r001](../assets/tilesets/overworld-grass-dirt-generated-r001/README.md) です。各コレクション17枚、合計34個別PNGです。新規境界は14形状×2寸法の28枚。残りは全面土の接続調整版1枚と既存草地2枚を各寸法に収録しています。素材管理は合計20コレクションになりました。

四隅の材質を指定するcorner-maskを使います。NW1・NE2・SE4・SW8の各ビットが1なら土、0なら草です。ID0 `grass_a` は全面草、ID1〜14 `grass_dirt_01`〜`grass_dirt_14` は境界、ID15 `dirt_connected` は全面土、ID16 `grass_b_context` は既存草地Bです。Atlasは4列5行で3空枠、32px版128×160、16px版64×80です。

共有する2つの角の材質が一致する隣接辺は、全画素を揃えてあります。例えば右隣との接続では左タイルのNE/SEと右タイルのNW/SWが一致します。対角mask5/10では、2つの土領域を離し、残る2角の草地を中央でつなぐ方式に固定しました。全16状態は異なる画素で、両寸法で判別できます。別の対角解釈や回転に依存しない地表模様は未制作です。

現行の `bitmask-4` 自動ブラシはタイル中心のN/E/S/W近傍を調べるため、今回の四隅指定とは異なります。Manifestのautotilesとanimationsは0件です。[corner-layout-rule.json](../assets/tilesets/overworld-grass-dirt-generated-r001/corner-layout-rule.json) は手動配置用の参考ルールで、自動ブラシへの登録ではありません。corner型ブラシの実装は後続です。

## 原画とプロンプト

組込みimage_genを4回使い、外角NW（mask1）、北側の直線境界（mask3）、SWだけが草の内角（mask7）、NW/SEが独立した土の対角（mask5）を生成しました。すべて1254×1254の不透明な原画です。既存比較原画の草地・土の切り出しと、既存32pxを示す参照ボードを各回に渡しています。半写実的な地表、2〜3層のフラットな陰影、草と土の大きな領域、細い芝の縁を指定しました。

[英語プロンプト全文と日本語訳](../assets/tilesets/overworld-grass-dirt-generated-r001/source/prompts.md) と個別TXTを保存しています。参照した比較原画、元プロンプト、抽出設定、grass_a/grass_b/dirtの32pxも保存しました。生成結果と参照画像は元ファイルのバイトを保持し、SHA-256と参照元パスを [conversion.json](../assets/tilesets/overworld-grass-dirt-generated-r001/source/conversion.json) に記録しています。AIPaintの手描きは使っていません。

## 切り出し・縮小・減色

4原画の全面 `[0,0,1254,1254]` をBOXで32×32へ縮小します。比較バッチと同じ16色を使い、RGB二乗距離が最小の色へ減色します。同値ならパレット先頭、ディザなしです。

比較版のgrass_aは `[0,0,311,310]`、dirtは `[629,0,939,310]` の切り出しから再現し、元32pxと一致することも確認しました。座標は左上を含み、右下を含まない範囲です。草地A/Bは既存32pxをそのまま使います。

混合辺の補正では土に属するパレットindex6/7/8/9/12/15を使って、各行を草→土または土→草の一段階へ最も近く分ける位置を求めます。候補は1〜31、誤分類数が同じなら16に近い位置、さらに同じなら小さい位置を選びます。N/E/S/Wの順に対象辺を上へ回し、外から8行について切り替え位置を中点16へ近づけます。補正重みは `(8-depth)/8`、丸めは0.5切り上げ。3点の逆座標写像を線形補間し、元画像の画素を最近傍で移します。全行の元位置・補正先位置・参照列を記録しています。

その後、各辺の外周2行を共通色列へ揃えます。同種の辺は草index3 `#568447` または土index8 `#C6A16A`。草→土の混合辺はindex3を14画素、続いてindex2・7・7、最後にindex8を15画素とし、逆方向はこの色列を反転します。芝の暗緑と黄土の細い縁を中点周辺に残します。

調整した基準4枚を時計回りに回転します。mask1は0/90/180/270度で1/2/4/8、mask3は3/6/12/9、mask7は7/14/13/11、mask5は0/90度で5/10です。原画から縮小・減色した32pxに対し、辺補正で変えた画素数はmask1が13、mask3が17、mask7が38、mask5が19です。回転元が同じ形状は地表模様を共有します。

全面土は比較版の外周2pxだけをindex8へ揃えた派生です。変更は32pxで7画素で、内側28×28は維持しています。元の比較版は変更していません。完成した32pxをBOXで16pxへ縮小し、同じ16色へ再減色します。16pxだけの描き直しはありません。土の16px派生は元の比較版16pxと同じ画素になります。草地A/Bの16pxも元候補と一致し、A/B同士は同一画素です。このため32pxは17種類、16pxは16種類の画素内容を17枠に保持しています。

調整前後PNG、変更画素のマスクPNG、全変更座標と前後RGB、座標写像は [pixel-validation.json](../assets/tilesets/overworld-grass-dirt-generated-r001/evidence/pixel-validation.json) とevidenceに保存しています。

## 画素・配置・見た目の検証

全34PNGの寸法・不透明性・固定16色への所属を検査しました。草と土それぞれの四隅を起点に4近傍で連結成分を調べ、1〜4個の角が想定どおりつながることを両寸法で検証しています。mask5/10では土が2成分に分かれ、草が中央を通る1成分になることを確認しました。装飾的な小石の孤立成分は地形角の接続とは分けて扱います。

全16状態の左右・上下について、共有する角の材質が一致する128組を検査しました。両寸法で6,144画素です。草地Bとの接続16辺を各寸法で確認し、768画素です。24×18セルの配置は822隣接辺、両寸法で39,456画素です。合計46,368回の接続画素照合で不一致は0件でした。角の材質が合わない組合せを接続可能とはみなしません。

配置には大きな土の面、草地の穴、孤立した土、対角2状態、細い土の帯を含め、全16状態と草地Bを使っています。[sample-vertices.json](../assets/tilesets/overworld-grass-dirt-generated-r001/source/sample-vertices.json) の25×19頂点から24×18セルのIDを再計算し、Manifestと配置JSONへの対応も検証しました。

16pxでは小石と草の細かな模様が減りますが、緑と黄褐色の領域、外角・内角・直線・対角の区別は残っています。共有辺には色の切れ目がありません。32pxの直線境界には細い芝の凹凸が残り、16pxでは簡略な階段状の縁になります。全面土の小石は反復し、回転形状には同じ模様が現れます。固定パレットの候補として、この反復と草地A/Bの16pxでの差消失を記録します。

## 素材管理と編集画面

実HTTP＋Chromiumで2コレクションを開き、各17枚、candidate、autotiles0、配置768×576/384×288を確認しました。全34枚の選択Canvasと3×3反復Canvasの画素が個別PNGと一致し、配置Canvasも保存PNGと全画素一致しています。混合境界の同種3×3表示は表示忠実度の確認です。反復の接続は、角の材質を合わせた配置サンプルと全対応辺の検査で判断しています。

各寸法で4基準形状と全面土のID1/3/5/7/15をPNG取得しました。参照パスのHTTP読込、編集画面への17枚の受渡しを確認しています。ページ例外・HTTPエラーは0件、390px幅で文書全体の横はみ出しは0pxです。

ローカルの非monster範囲のNodeテスト111件と静的チェックが通過しています。PR #49のhead `6680152af7aebbff5b8cc7d230c9b695697c2485` では全リポジトリのNode149テスト（149 pass / 0 fail）と素材管理CIも成功しました。[Node tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37207500254) と [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37207500241) を2026-10-05に再確認しています。ブラウザ画面、検証JSON、ログ、全ファイルハッシュをevidenceへ保存しました。

## 再現と次工程

リポジトリのルートから実行します。

```sh
python assets/tilesets/overworld-grass-dirt-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-grass-dirt-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-grass-dirt-generated-r001/scripts/verify_browser.cjs
```

`reproduce.py` は既定で読み取り検証です。`--output /new/path` ではバッチ外の新規ディレクトリへ再出力します。PillowとNumPyを使用し、ブラウザ検証はPlaywrightを使用します。原画の再生成は不要です。

次は草原と砂漠の境界です。その後に草原と沼、入口用途の整理、町・室内・城・ダンジョンの最低構成が続きます。草／水は既存の水際セットと同じ対象で、重複発注しません。自動cornerブラシ、草と森・山の表現方式、地形3種が集まる境界は別の検討項目として残します。
