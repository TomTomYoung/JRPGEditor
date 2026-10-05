# 生成草／沼静止境界 r001 制作・検証記録

制作日: 2026-10-05 (JST)。基準master: `b0896f3a134b94ec5c26c5cc5706c4b5a0143c3b`（PR #51マージ後）。

草原と沼の静止境界14形状を画像生成 → ドット化で制作しました。32px原稿・16px派生を独立candidateとして保存しました。正式採用と既存マップへの適用は別工程です。

## 保存範囲と配置方式

保存先は [overworld-grass-swamp-generated-r001](../assets/tilesets/overworld-grass-swamp-generated-r001/README.md) です。各寸法17枚は、新規境界14枚、接続調整した全面沼1枚、既存草地A/Bの2枚です。合計34個別PNG、独立2コレクションを追加し、素材管理は24コレクションになります。

NW1・NE2・SE4・SW8の四隅をビットで指定します。1が沼、0が草地です。ID0 `grass_a` は全面草地、ID1〜14 `grass_swamp_01`〜`grass_swamp_14` は境界、ID15 `swamp_connected` は接続用全面沼、ID16 `grass_b_context` は草地Bです。Atlasは4列5行で3空枠、32px版128×160、16px版64×80です。

隣接タイルの共有する2角の材質が一致する場合、全辺が接続します。対角mask5/10は沼を2領域に分離し、中央を通る草地を1領域につなぎます。草地A/Bは16pxで同一画素になるため、17枠に含まれる異なる画素内容は32pxで17種類、16pxで16種類です。

[corner-layout-rule.json](../assets/tilesets/overworld-grass-swamp-generated-r001/corner-layout-rule.json) は手動配置の参考メタデータです。現行の中心セルN/E/S/Wを判定するbitmask-4自動ブラシとは別方式で、animationsとautotilesは空です。

## 原画・プロンプト・変換

組込み `image_gen.imagegen` を4回使用し、外角NW（mask1）、北側直線（mask3）、南西だけ草地の内角（mask7）、北西／南東に沼が分かれる対角（mask5）を各1枚生成しました。各1254×1254の不透明PNGを加工前のまま保存しました。

参照は比較版草地原画の切り出しと、生成補完r001の沼原画です。草 `#568447`、暗い泥地 `#3E5945`、水たまり `#33433F`、水紋 `#455A66` を指定し、半写実的な地表と2〜3層のフラットな陰影を合わせました。[英語プロンプトと日本語訳](../assets/tilesets/overworld-grass-swamp-generated-r001/source/prompts.md)、言語別テキスト、参照画像、呼出情報、寸法・ハッシュを保存しています。個別モデル識別子はツールで公開されないため推測しません。

全原画を `[0,0,1254,1254]`（右下を含まない）で切り出し、Pillow BOXで32×32へ縮小します。比較版と同一16色のRGB二乗距離最小色へ減色し、同距離では先頭色を選びます。ディザリングは使いません。

沼の分類はパレットindex0/1/2/6/10/11/12です。混合辺はN/E/S/Wの順に上へ回し、外側8行だけ材質の分割位置を中点16へ寄せます。元の分割位置は誤分類最小、同点なら16に近い位置、さらに同点なら小さい位置です。重み `(8-depth)/8`、0.5切り上げと3点の逆座標線形写像を用い、元の色を最近傍で移します。これは細かな葦まで意味分割する方法ではなく、角からつながる地形面を分類する方法です。

外周2行は同種の辺を草index3／沼index2に揃え、混合辺を `[3×16,2×16]` または逆順にします。基準原画の補正はmask1が91画素、mask3が121画素、mask7が183画素、mask5が106画素です。参照座標と全変更画素の前後RGBを [pixel-validation.json](../assets/tilesets/overworld-grass-swamp-generated-r001/evidence/pixel-validation.json) に記録しています。

外角・直線・内角を0/90/180/270度、対角を0/90度の時計回り回転で14形状へ展開します。全面沼は既存f0の外周2pxをindex2へ揃えた別候補で、32pxで162画素を変更、内側28×28は保持します。完成した32pxをBOX16と同一パレットで派生し、全面沼16pxでは外周36画素が元候補から変わります。16pxだけの描き直しはありません。草地A/Bは両寸法で元候補と画素一致します。

元の沼と沼本体3コマは変更していません。連続する沼には本バッチの `swamp_connected` を使います。既存の全面沼や沼本体アニメーションと混在した辺の接続は保証しません。

## 水面・固定マスク

後続のアニメーション用に、各17枚×2寸法のeditable/fixedを白黒PNGで保存しました。合計68マスクで、白255が対象領域です。水面マスクと固定マスクは互いの厳密な補集合で、全画素を重複なく分割します。[変換設定](../assets/tilesets/overworld-grass-swamp-generated-r001/source/conversion.json) と [マスク見本](../assets/tilesets/overworld-grass-swamp-generated-r001/evidence/water-mask-review.png) を参照してください。

接続補正後の基準32pxで水たまりの内側を保守的な多角形として記録しました。16pxの水面候補は、対応する32pxの4画素中心が全て多角形内、かつ16pxの色がindex1/10であるセルだけです。32pxでは16pxマスクを2×2へ拡張し、32pxのindex1/10と交差させます。外周は32pxで2px、16pxで1pxを固定します。境界と同じ回転でマスクも展開し、全面沼の多角形は既存の沼アニメーションから引き継ぎました。

基準mask1/3/7/5/15の可動候補は32pxで9/29/64/24/102画素、16pxで3/8/19/7/30画素です。内角の2水たまりは16pxで13/6画素、対角は3/4画素、全面沼は18/5/7画素を確保しています。草・泥・葦・外周と、保守的な領域外の水面は固定します。多角形はマスクのメタデータで、タイルの描き直しではありません。

全34組で補集合、非水色の除外、外周固定、32pxから16pxへのブロック対応を検証しました。これは静止f0の準備です。追加位相や再生ループを制作済みには数えません。

## 形状・接続・判別性

全34PNGの寸法、不透明性、共通16色への所属を確認しました。四隅からの連結成分を検査し、全16状態と対角の沼2領域・中央の草地1領域を両寸法で確認しました。

共有する角が一致する左右・上下128組で6,144画素、草地Bとの16辺ずつで768画素、24×18配置の822辺ずつで39,456画素を照合し、合計46,368回の不一致は0件です。25×19頂点から配置IDを再計算し、大きい沼、草地の穴、孤立した沼、細い沼、対角を含む全16状態を確認しました。角の材質が合わない辺や混合タイル単独の反復接続は保証しません。

[16px比較](../assets/tilesets/overworld-grass-swamp-generated-r001/evidence/material-comparison-16.png) では、沼が暗い湿地として残り、草の緑、土の黄褐色、水面の青と区別できます。縮小すると原画の細かな葦や水紋は一部消えます。大きな面では同じ水たまり模様が反復し、回転形状では模様の向きも回転します。辺の色一致は確認済みですが、内部の水たまりをタイル間で連続させる設計ではありません。

## 素材管理と再現

実HTTPの `/DQ1Editor/` サブパスとChromiumで、全34枚の選択・3×3反復Canvas、配置Canvasの保存PNGとの画素一致を確認しました。基準mask1/3/5/7と全面沼ID15の計10PNGを取得し、寸法を確認しました。source・原画・変換設定・水面／固定マスクの参照先はHTTP200です。編集画面へ各17枚が渡り、autotile一覧は0件です。

ページ例外・HTTPエラーは0件、390px幅の横はみ出しは0pxです。[browser-validation.json](../assets/tilesets/overworld-grass-swamp-generated-r001/evidence/browser-validation.json) と画面証跡を保存しました。既存の検証用Chromium133・Noto Sans JP環境を使用し、アプリ側のコードやCSSは変更していません。反復Canvasの照合は表示機能の検査で、混合境界の自己接続保証ではありません。

ローカル静的チェックと非monster範囲のNode111テストが成功しました。全リポジトリのNodeテストと素材管理CIはPR上でcommitと結果を対応させます。

```sh
python assets/tilesets/overworld-grass-swamp-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-grass-swamp-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-grass-swamp-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトの既定動作は読取検証です。`--output` はバッチ外の新規ディレクトリだけを許可します。保存原画からPNG・マスク・Manifest・Atlas・配置・検証記録を再現し、画像生成自体は再実行しません。

次は [草／沼境界の水面アニメーション](./asset-production-plan.md#103-次バッチ-草沼境界の水面アニメーション) です。corner型自動ブラシ、3種地形の交点、入口用途、フィールド統合、正式採用・既存マップ適用は後続です。
