# 生成草／沼境界アニメーション r001 制作・検証記録

制作日: 2026-10-05 (JST)。基準masterはPR #52マージ後の `a4c2f7e72b49ad57d63c04abcad79554a4691327` です。

草／沼境界14形状と接続用全面沼を300ms×3コマ、900ms周期の15ループへ展開しました。保存先は [overworld-grass-swamp-animation-generated-r001](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/README.md) です。32px原稿・16px派生を独立candidateとして登録し、素材管理は26コレクションになりました。

## 枚数・ID・再利用

各寸法47枚の内訳は、境界の追加f1/f2が28枚、既存沼本体f1/f2から接続用に調整した2枚、静止境界・全面沼・草地A/Bの再利用17枚です。個別PNGは計94枚です。静止版と既存沼本体アニメーションは保持しています。新規に描いた境界形状数や生成原画数と、回転・再利用を含む登録枚数は区別します。

ID0〜16は静止版と同じです。ID1〜14が境界、15が接続用全面沼、0と16が草地A/Bです。境界f1はID17〜30、f2はID31〜44、全面沼f1/f2はID45/46です。Atlasは8列6行で1空枠、32px版256×192、16px版128×96です。代表表示17件、全フレーム47件、アニメーション15件です。

NW1・NE2・SE4・SW8の四隅指定で、1が沼、0が草地です。共有する2角の材質が一致する辺を手動で接続します。対角mask5/10は沼を分離し、中央の草をつなぎます。現行N/E/S/W自動接続ブラシとは別方式で、autotilesは0件です。[配置規則](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/corner-layout-rule.json) に各maskの3位相IDも保存しました。正式採用・既存マップへの適用は別工程です。

## 生成と再試行

組込み `image_gen.imagegen` で、静止原画4枚をそれぞれf1/f2へ編集しました。各位相は同じf0原画が入力で、f1からf2を派生していません。草・泥・葦・浮草・外周を維持し、水たまり内の反射位置を変える指示です。半写実的な地面とフラットな2〜3層の陰影を引き継ぎました。

合計11回生成し、最終8原画と差し替えた初稿3枚を保存しました。いずれも1254×1254の不透明PNGを加工前のまま保持しています。外角f1は初稿がf0と同じ画素になり、直線f2は16pxでf0と一致したため、波紋の幅と青灰色を補強しました。対角f1も16pxで北西の水たまりが動かなかったため再生成しました。最終版では全15ループの3位相と各水たまりの変化が残っています。

[英語プロンプトと日本語訳](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/source/prompts.md)、言語別テキスト、参照f0原画、生成回数、選択理由を保存しています。基本の水色は `#33433F`、反射は `#455A66`、再試行の幅広い反射には減色後の青灰色を残すため `#4B6273` を指定しました。モデル個別識別子はツールに表示されないため推測していません。

## 変換と固定範囲

全キャンバス `[0,0,1254,1254]` をBOXで32×32へ縮小し、共通16色へRGB二乗距離最小・同点は先頭色で減色します。ディザリングは使いません。静止版で記録した各辺8行の逆座標写像をそのまま適用し、位相画像から境界位置を再計算しません。

静止版のeditable32マスク内で、生成画像の色が水色index1/10の場合だけf0へコピーします。マスク外と、マスク内でも生成結果が水色でない画素はf0を維持します。全面沼の追加位相は、既存沼アニメーションの32px画像から同じ方法でコピーしました。静止版のマスク自体は変更していません。

基準4形状の完成32pxを静止版と同じ時計回り回転で14境界へ展開します。完成32px全体をBOX16と同じパレットで派生し、16pxだけの描き直しは行いません。16pxは平均・再減色を経るため、水面マスク内の変化色にはindex1/10に加え中間のindex2も含みます。元の草・泥・葦と固定領域の画素は維持しています。

[conversion.json](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/source/conversion.json) に画像・依存ファイルのハッシュ、切り出し、選択原画、変換規則を保存しました。[pixel-validation.json](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/evidence/pixel-validation.json) は原画縮小後から完成までと、f0から追加位相までの全変更座標・前後RGBを記録します。縮小原画、座標補正後、採用画素マスク、差分PNGも保持します。68枚の水面／固定マスクは静止版と同じ画素です。

再現はリポジトリ内の静止版スクリプトと保存済み設定を利用し、依存ファイルのSHA256と静止版の再現一致を先に検証します。画像生成そのものの再実行ではなく、保存原画からの変換結果を再現する手順です。

## 時間・接続・画素の検証

全94PNGについて寸法・不透明性・共通16色、全94枠の四隅連結性を確認しました。各寸法17枚のf0は静止版と画素一致し、全15ループの固定領域・元の草泥葦・外周の変化は0画素です。各ループは両寸法とも3種類の画素内容を持ちます。

16pxでの遷移変化数は、f0→f1、f1→f2、f2→f0の順に、外角mask1が1/2/1画素、直線mask3が1/2/1画素、内角mask7が4/6/2画素、対角mask5が2/4/2画素、全面沼が4/6/6画素です。回転形状も同じ変化数です。対角の2水たまりには合計1/3画素、内角の2水たまりには5/1画素の変化が残ります。各水たまり単独で必ず3種類になる保証ではなく、タイル全体の3種類と、各水たまりがループ中に動くことを確認しています。

両寸法で全9位相組合せを照合しました。各寸法の対応辺1,152組、草地Bとの48辺、24×18配置の7,398辺で、計412,704回の画素照合に不一致はありません。f2→f0の変化数は各ループで内部遷移の最大値以下です。Manifestの時刻境界・周回・大きい時刻を360件検証しました。

[16px拡大ループ](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/evidence/canonical-loops-16.gif) と [16px配置ループ](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/evidence/sample-map-16-loop.gif) を保存しています。GIFは3フレーム・各300ms・無限ループで、全フレームを元PNGと照合しました。小さな16px水面は1〜数画素の控えめな変化です。同じ模様と位相が反復し、内部の水たまりはタイル間で連続しません。共有角が合わない辺や混合タイル単独の反復接続、旧沼アニメーションとの混在辺は保証しません。

## 素材管理・編集画面

実HTTPの `/DQ1Editor/` とChromiumで、各寸法の代表17・全47・アニメーション15の表示を確認しました。15ループ×3コマ×2寸法の計90コマについて、選択・反復CanvasがPNGと一致しています。連続再生では対角の選択表示と全15ループを含む配置全体を各位相PNGと照合しました。

基準mask1/3/5/7と全面沼の全3位相、計30PNGを取得しました。全94sourceと出典・設定・固定／水面マスク参照先はHTTP200です。編集画面へ各47枚・15定義が渡り、全定義のフレームID・300ms設定、対角ループの実時間3コマ再生を確認しました。全15定義それぞれの編集画面での実時間再生を個別に測定したわけではありません。

ページ例外・HTTPエラーは0件、390px幅の横はみ出しは0pxです。[browser-validation.json](../assets/tilesets/overworld-grass-swamp-animation-generated-r001/evidence/browser-validation.json) と画面証跡を保存しています。初回は短時間に多数のPNGを取得する処理がタイムアウトしたため、検証スクリプトのクリック間隔を180msにして再実行し、全取得が成功しました。アプリ本体の変更はありません。

ローカルの非monster範囲Node111テストと静的チェックは成功しています。PR #53のhead `9fb3b1bd1032635a4187ec6cb2dddca9def312e9` では [Node tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37289066959) と [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37289066599) が成功しました。全Node149テスト成功・失敗0、HTTP Chromium統合検証も成功しています。PR #53は2026-10-05 (JST) にmasterへマージ済みです。

```sh
python assets/tilesets/overworld-grass-swamp-animation-generated-r001/scripts/reproduce.py
node assets/tilesets/overworld-grass-swamp-animation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-grass-swamp-animation-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読取検証、`--output` はバッチ外の新規ディレクトリだけを許可します。次は [町・城・洞窟の入口用途の整理](./asset-production-plan.md#104-次バッチ-町城洞窟の入口用途の整理) です。
