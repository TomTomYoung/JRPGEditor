# 生成町・城・洞窟入口 r001 制作・検証記録

制作日: 2026-10-05 (JST)。基準masterはPR #53マージ後の `91ad5072c0a81c470c4db51528528038501f75e3` です。

ワールドマップ上の町・城・洞窟の入口用途を整理し、[overworld-entrance-generated-r001](../assets/tilesets/overworld-entrance-generated-r001/README.md) に32px原稿・16px派生のcandidateを登録しました。独立2コレクションを加え、素材管理は28コレクションです。各寸法6枚は入口3枚、草地A/Bの2枚、比較用の民家1枚です。入口用に新規生成した図案は町1枚です。

## 用途と流用の判断

旧フィールドのManifestでは、町入口はID8・town、城入口はID9・castle、洞窟入口はID10・caveのterrain提案を持ちます。旧町入口の原稿は2棟の屋根を描いています。比較版のcottageは単独の民家であり、そのまま町全体の記号にすると一軒家との区別が弱くなります。このため町入口は3棟の集落として新規に生成し、cottageは単独の民家の比較候補として保持しました。

城は比較版castleの左右の塔と中央の門、洞窟は比較版caveの岩と暗い開口を流用します。16pxの原寸・整数倍表示を目視し、町の分かれた3屋根、城の左右の塔、洞窟の暗い穴、民家の単独屋根で用途を見分けられることを確認しました。これは今回の制作者による目視確認で、ユーザーの採用承認や第三者による識別試験ではありません。

対応は [usage-map.json](../assets/tilesets/overworld-entrance-generated-r001/usage-map.json) に記録しています。入口候補は新しい各collectionのID8・9・10、表示補助は草地Aが0・草地Bが1・民家が12です。数値IDはcollection内の名前空間に属します。たとえば旧overworldのID1は森、新しい入口セットのID1は草地Bです。数値だけで既存マップの参照先を置換しません。

町入口はtown内部、城入口はcastle内部、洞窟入口はdungeon内部へつなぐための外観候補です。画像・Manifest・配置見本へ通行、接触条件、遷移先map ID、出現座標、向きは追加していません。usage-map内の旧terrain値は出典の記録です。入口画像が揃ったことと、内部の床・壁・扉・階段が揃ったことは別に扱います。

## 生成とドット化

組込み `image_gen.imagegen` を1回使用しました。比較版の生成アトラスを絵柄・材質の参照として渡し、上中央と左右下の3棟、間の短い小道、四辺の草地を指示しました。半写実的な形を2〜3層のフラットな明暗へ簡略化する既存方針を維持しています。生成モデルの個別識別子はツールに表示されないため推測していません。

[生成原画](../assets/tilesets/overworld-entrance-generated-r001/source/generated/town-entrance.png) は1254×1254の不透明PNGで、加工前のファイルを保持しました。[英語プロンプトと日本語訳](../assets/tilesets/overworld-entrance-generated-r001/source/prompts.md)、参照アトラス、既存の切り出し座標とプロンプトも保存しています。

町は全キャンバス `[0,0,1254,1254]` をBOXで32×32へ縮小し、共通16色のRGB二乗距離最小・同点は先頭色で減色しました。16pxは完成32pxをBOX平均して同じパレットへ減色した派生です。ディザ、町の画素修正、16pxだけの描き直しはありません。原画の細かな瓦や窓は縮小で簡略化され、16pxは3つの屋根のまとまりを読む表現になります。

洞窟・民家・草地A/Bは比較版の両寸法PNGをバイト単位でコピーしました。全8ファイルについて同一ハッシュと32pxから16pxへの変換一致を確認しています。

城は比較版32pxの外周2行・2列を草色 `#568447` に揃えた別派生です。変更は32pxで7画素、16pxで1画素です。変更前は右端に草の暗い点が残っていました。建物内部は保持し、16pxを調整後の32pxから派生しています。変更座標・前後RGBAは [pixel-validation.json](../assets/tilesets/overworld-entrance-generated-r001/evidence/pixel-validation.json) に全件保存しました。元の比較版castle・旧AIPaint版は変更していません。

[conversion.json](../assets/tilesets/overworld-entrance-generated-r001/source/conversion.json) に元画像と依存ファイルのSHA256、切り出し範囲、縮小・減色、城の外周調整を記録しています。

## 配置と接続

Atlasは3列×2行、32px版96×64、16px版48×32です。空き枠はありません。animationsとautotilesはともに0件です。草地上へ置く不透明な1マスの記号で、小道や建物はチップ内に収まります。道路端部へ直接つながる入口や、山の中に埋め込む洞窟の境界形状は含みません。

20×12の配置見本は、上左に町、上右に城、下左に洞窟、下右に民家を置き、草地A/Bとの隣接を確認します。これは入口の見分けと草地接続の確認用で、移動・入場ができるゲームマップではありません。

全12PNGの寸法・不透明性・共通16色、32pxから16pxへの変換、Atlasと個別PNGの一致を確認しました。各寸法の6枚すべての相手と4方向を照合し、144組ずつの辺、両寸法計6,912画素が一致しています。さらに配置見本448辺ずつ・21,504画素を照合し、合計28,416画素に不一致はありません。建物の辺が全面草であるため、同種反復にも継ぎ目の色差はありません。

[比較一覧](../assets/tilesets/overworld-entrance-generated-r001/evidence/contact-sheet.png) に32px・16px・原寸と旧3入口を並べ、[16pxの拡大一覧](../assets/tilesets/overworld-entrance-generated-r001/evidence/entrances-16-zoom.png) も保存しました。

## 素材管理・編集画面の検証

実HTTPの `/DQ1Editor/` とChromiumで両collectionを開きました。全12枚の選択表示と反復Canvas、両配置サンプルは元PNGと画素一致しています。町・城・洞窟・民家の計8PNGをダウンロードし、寸法を確認しました。全sourceと各素材の出典・プロンプト・設定参照先はHTTP200でした。

町入口を選択してチップ編集画面へ移り、各6枚の受け渡しを確認しました。素材管理のページ例外・HTTPエラーは0件、390px幅の横はみ出しは0pxです。[browser-validation.json](../assets/tilesets/overworld-entrance-generated-r001/evidence/browser-validation.json) と画面証跡を保持しています。アプリ本体の変更はありません。

Manifestの検証・serialize/parseの一致、旧キーとの対応、候補状態、配置の全ID参照を確認しました。ローカルで利用可能な非monster範囲のNode111テストと静的チェックが成功しています。PR #54のhead `9722dce3e3f9a3305166cbf13d275a7c53b06038` では [Node tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37297629385) の149テストと [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37297629347) の実HTTPブラウザ17項目が成功しました。PR #54は2026-10-05 (JST) にmaster `d79bfd0e6793c80cc63afca3fa97e6d583228c84` へマージ済みです。

```sh
python assets/tilesets/overworld-entrance-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-entrance-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-entrance-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読取検証、`--output` はバッチ外の新規ディレクトリだけを許可します。画像生成そのものの再実行ではなく、保存原画から完成PNGを再現します。

次は [生成版フィールドの統合](./asset-production-plan.md#105-次バッチ-生成版フィールドの統合) です。用途対応と制作済みcandidateは今回で整理できました。正式採用・既存マップの切替・ゲーム上の入口遷移は別工程です。
