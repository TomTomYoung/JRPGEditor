# 生成フィールド統合 r001 制作・検証記録

制作日: 2026-10-05 (JST)。基準masterはPR #54マージ後の `d79bfd0e6793c80cc63afca3fa97e6d583228c84` です。

制作済みの生成candidateを [overworld-integrated-generated-r001](../assets/tilesets/overworld-integrated-generated-r001/README.md) にまとめました。32px原稿と16px派生を独立した2コレクションへ登録し、この時点で素材管理は30コレクションでした。各172枚、代表94枚、31アニメーション、2種類の4近傍autotileを持ちます。既存collection・旧マップ・承認状態は保持し、統合版も `candidate`、`user_approved: false` です。

## 選択元とID

比較版と11の生成補完バッチ、計12バッチを照合しました。[integration.json](../assets/tilesets/overworld-integrated-generated-r001/source/integration.json) に明示的な172件の選択、変換条件、508依存ファイルのSHA256を保存しています。今回の画像生成呼び出しは0回で、新しい原画やプロンプトはありません。各元バッチにある原画・英日プロンプト・マスク・変換履歴へ参照を残します。

[id-mapping.json](../assets/tilesets/overworld-integrated-generated-r001/id-mapping.json) に寸法別344件の出典collection・元ID・統合先ID・PNGハッシュ・元source metadataを保持しています。対応を数値IDだけで推測せず、collectionと寸法を含む名前空間で扱います。

```text
0 / 1        草地A / B
2 / 3        森 / 山（外周を調整した別派生）
4 / 5        木 / 岩
6 / 7        接続用の全面土 / 全面砂漠
8 / 9 / 10   町 / 城 / 洞窟入口
11 / 12      結界 / 単独民家
13 / 14      横橋中間部 / 縦橋中間部
20〜35       道路mask 0〜15
40〜43       橋端部 北 / 東 / 南 / 西
100〜163     水際・全面水16形状×4位相（100 + 16×位相 + mask）
201〜214     草／土境界mask 1〜14
221〜234     草／砂漠境界mask 1〜14
300〜344     草／沼mask 1〜15×3位相（300 + 15×位相 + mask − 1）
```

元240論理タイルのうち172件を選択し、別の55件は32pxと16pxの両方のRGBAが統合先と一致する対応として記録しました。この55件は草地、静止f0、接続補助などの重複で、Atlasへ追加していません。片方の寸法だけの一致では同一素材とみなしません。草地A/Bの用途別IDも保持します。

残る13件は元collectionに保持した別候補です。比較版の土・水・道路4形状・城・横橋、生成補完版の砂漠・沼、単独沼アニメーションの3位相が該当します。統合版では接続調整済みまたは境界アニメーション版を選んでおり、この13件を画素同一として置換していません。172枚は新作172種類という意味ではありません。

## 画素と寸法

完成PNG344枚のうち341枚は元ファイルとバイト単位で同一です。森は32pxの外周2行・2列を草色 `#568447` へ揃え、31画素を変更しました。山も同じ外周処理で1画素を変更しました。森では外周の暗い葉・影も調整対象になっています。中央の画素は保持しています。

16pxは完成32pxをBOX平均し、共通16色へRGB二乗距離最小で減色した派生です。森は元16pxから4画素変わり、山16pxは変更0画素で元PNGを再利用しました。ディザ、16pxだけの描き直し、手動AIPaint編集はありません。[森・山の変更前後](../assets/tilesets/overworld-integrated-generated-r001/evidence/basic-adjustments.png) を比較し、変更前後の座標とRGBAを [pixel-validation.json](../assets/tilesets/overworld-integrated-generated-r001/evidence/pixel-validation.json) に全件保存しました。

全PNGは不透明です。Atlasは16列×11行、176枠中172枠を使用し、末尾4枠は透明です。32px版512×352、16px版256×176で、個別PNGとAtlasの画素を照合しています。

## 接続方式と制約

水際と道路だけをN1/E2/S4/W8のbitmask-4として登録しています。草／土・草／砂漠・草／沼はNW1/NE2/SE4/SW8の四隅指定で、[corner-layout-rules.json](../assets/tilesets/overworld-integrated-generated-r001/corner-layout-rules.json) を使う手動配置です。corner型の自動接続ブラシを実装したことにはなりません。沼の境界14形状と全面沼は300ms×3、水系16形状は180ms×4です。フレームID・時間・loopは元の定義と一致します。

水際の接続は全16位相組合せの中央通水部と、同じ角文脈での全辺を保証対象にしています。異なる角文脈の全辺不一致は各寸法1,536組残ります。4近傍だけで任意の斜め内角を表せるとは扱いません。土・砂漠の対応辺、沼の全9位相組合せの対応辺、草地A/Bとの外周は全辺を照合しています。

橋端部と中間部は静止画像です。直線岸に接する周囲の水際4位相すべて、橋端部と道路の対応出口、端部と中間部の辺が一致しました。橋画像内の水が動くわけではありません。角の岸、両岸を1マスで表す橋、橋下の水アニメーションは未対応です。結界は単体・同種反復だけを検証し、草地への遷移は含みません。

## 配置と再生

48×36セルの配置見本に、縦橋と横橋を別の長方形の池へ置き、道路・入口・森・山を配置しています。下段には土・砂漠・沼の四隅境界を分けて配置しました。[sample-layout.json](../assets/tilesets/overworld-integrated-generated-r001/source/sample-layout.json) に角の材質指定を保存しています。3種地形の交点と結界は見本へ置いていません。画像確認用であり、通行・接触・イベント・入場遷移は持ちません。

配置全体の水4位相×沼3位相、計12状態について、全隣接辺を検査しました。配置内の除外辺は0です。各素材の接続検査と合算し、32pxで1,408,256画素、16pxで704,128画素、計2,112,384画素を照合しました。保証対象の不一致は0です。

[16px配置ループ](../assets/tilesets/overworld-integrated-generated-r001/evidence/sample-map-16-loop.gif) と [32px配置ループ](../assets/tilesets/overworld-integrated-generated-r001/evidence/sample-map-32-loop.gif) は720msと900msの最小公倍数3,600msを28フレームで再生します。全GIFコマを復号し、期待するPNGとの画素一致・表示時間・無限ループを検証しました。[16px代表一覧](../assets/tilesets/overworld-integrated-generated-r001/evidence/representatives-16.png) では94代表のIDと形状を確認できます。

## 実画面と再現

実HTTP `/DQ1Editor/` とChromiumで両寸法を開き、各63静止画像と109アニメーションコマ、計344画像の選択・反復Canvasを元PNGと照合しました。代表94・全172・アニメーション31のフィルタ、2自動接続定義の各16形状、22PNGの取得、全sourceと出典URLのHTTP200を確認しました。配置の連続再生は期待する12状態の画素と一致し、水4位相と沼3位相を観測しています。

チップ編集画面へ各172枚・31アニメーション・2自動接続定義を渡し、全定義のIDと時間を照合しました。実時間の再生は全面水と対角沼を各寸法で確認しています。ページ例外・HTTPエラー0、390px幅のページ全体の横はみ出し0pxです。配置Canvasには内部表示領域内のはみ出しがあり、Canvas全体の収まりとは区別します。既存編集画面のAtlasは低倍率でラベルが重なるため、拡大または左側一覧を使います。[browser-validation.json](../assets/tilesets/overworld-integrated-generated-r001/evidence/browser-validation.json) に観測範囲を記録しています。

Manifestの検証・serialize/parse一致、全出典ID、元animation/autotileとの対応、時間境界、四隅配置360セル、候補状態を確認しました。ローカル非monster範囲のNode111テストと静的チェックも成功しています。PR #55のhead `1a2bef7ec02c213d9536068eccbb7cf9eb74468c` で [Node tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37302091836)（149件）と [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37302091915)（Node149件・ブラウザー17件）が成功しました。PR #55はmaster `2159c239ed720726a97a4d7836fc1e7ff4284e36` へマージ済みです。

```sh
python assets/tilesets/overworld-integrated-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-integrated-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-integrated-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読取検証し、`--output` ではバッチ外の新しいディレクトリへだけ出力します。保存済みの完成PNGから統合を再現するもので、画像生成を再実行しません。後続の [townの最低部材](./town-generated-r001.md) もcandidate制作済みです。統合candidateの制作と、正式採用・既存マップ切替は別工程です。
