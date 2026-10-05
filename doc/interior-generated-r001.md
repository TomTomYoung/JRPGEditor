# 室内の最低部材 r001

更新日: 2026-10-06 (JST)

PR #56マージ後のmaster `959844f712e9e3f93421025031c0db99c29f1643` を基準に、室内の最低13用途を32px原稿・16px派生の各72枚へ展開しました。状態は `candidate`、`user_approved: false` です。既存セットと既定マップは保持し、素材管理へ独立2コレクションを追加しました。

## 制作物と出典

保存先は `assets/tilesets/interior-generated-r001/` です。[英語プロンプトと日本語訳](../assets/tilesets/interior-generated-r001/source/prompts.md)、[原画12枚と変換条件](../assets/tilesets/interior-generated-r001/source/conversion.json)、[13用途の対応](../assets/tilesets/interior-generated-r001/usage-map.json)、[144PNGの出典とID](../assets/tilesets/interior-generated-r001/id-mapping.json) を保持しています。組込み画像生成を12回使用し、開扉は閉扉原画を参照して生成しました。モデル識別子はツールから公開されていません。

```text
0,1       木床・石床
2         部屋の外側（パレットの暗色、配置見本の補助）
3         壁の全面材質
10〜17    木床用の北西・北・北東・西・東・南西・南・南東の壁
30〜37    石床用の同8形状
50,51     木床用の北壁扉、閉・開
52,53     石床用の北壁扉、閉・開
100〜105  カウンター、3×1部材×床2種
106〜113  本棚、2×2部材×床2種
114〜121  テーブル、2×2部材×床2種
122,123   椅子、1×1×床2種
124〜127  ベッド、1×2部材×床2種
128〜135  暖炉、2×2部材×床2種
136〜147  敷物、3×2部材×床2種
```

床や家具は新規原画から作成しました。町の共通16色パレットを継承しています。床別の家具48部材は同じ7家具の派生で、48種類の家具ではありません。原画の透過は保持し、チップ用のアルファ閾値200、縮小後の閾値128とマスクを保存しています。現在の単一チップ配置用に、木床・石床へ合成した不透明PNGを登録しています。

## 変換と組み立て

原画を切り出し、BOX縮小と共通16色への最近傍RGB減色で32px部材を作りました。木床は原画上半分、石床は左上四半分を使用し、模様を大きく保っています。材質は256pxの中間画像で3pxのMinFilterを使って目地を保ち、木床・石床・壁・家具ごとの階調処理を変換条件に記録しました。家具と床の見分けのため木床は暗め、家具は明暗を広くしています。16pxは完成32pxからBOX縮小と同じパレットへの減色で作成し、16px専用の描き直しは行っていません。

接続端2px、矩形室内の辺・角、扉の開口部 `[8,4,24,28]`、カウンター中央の接続口を調整しました。調整前後の座標とRGBAを [画素検証記録](../assets/tilesets/interior-generated-r001/evidence/pixel-validation.json) に保存しています。再現スクリプトには全合成処理があります。

[部屋と家具の配置規則](../assets/tilesets/interior-generated-r001/room-layout-rules.json) は手動配置です。北壁は正面、他の辺は壁の切断面として描き分けています。矩形室内は幅・高さ3マス以上、扉は北辺の角以外に置きます。壁面ID3は繰返し材質で、矩形の端部へ直接混用しません。家具は床に対応する部品を指定順に置きます。カウンターは左右端の間に中央を反復して延長できます。

今回の8方向部材は四隅を持つ矩形の配置規則で、中心セルのN/E/S/Wだけを見る既存bitmask-4とは異なります。autotilesは0、animationsも0です。暖炉は静止画、扉は開閉の明示状態です。人物歩行素材との実寸比較、多方向の扉、家具回転、壁の自動ブラシ、炎のアニメーションは後続です。

## 配置と検証

[16px・閉扉の5室見本](../assets/tilesets/interior-generated-r001/evidence/sample-16-closed-preview.png) と [開扉の見本](../assets/tilesets/interior-generated-r001/evidence/sample-16-open-preview.png) に、木床の寝室・店・広い部屋、石床の広間・小部屋を配置しました。見本は42×28セルで、ゲーム用の通行・接触・遷移を持たない表示確認データです。

床と壁の反復、壁の全対応辺、扉両状態、家具の外周と床、カウンター延長、5室配置について両寸法計222,624画素の接続比較が成功しました。複数マス絵の内部には異なる色の隣接画素が自然に続くため、境界列の色を強制一致させず、14組の家具を完成絵へ再組立てして全画素一致で検証しています。

Manifest検証・往復変換と13用途のID網羅を確認しました。実HTTPとChromiumで全144PNGの選択・反復Canvas、5室配置の全画素、32PNG取得、原画・出典URL、編集画面の各72枚を確認しました。ページ例外・HTTPエラーは0、390px幅でページ横はみ出し0pxです。大きな配置Canvasの内部スクロールと編集Atlasの低倍率ラベル重なりは既存UIの制約です。[画面検証記録](../assets/tilesets/interior-generated-r001/evidence/browser-validation.json) を参照してください。

```sh
python assets/tilesets/interior-generated-r001/scripts/reproduce.py
node assets/tilesets/interior-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/interior-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読取検証し、`--output` はバッチ外の新規ディレクトリへ書き出します。PillowとNumPyを使用し、画像生成を再呼出ししません。画面検証はPlaywrightとChromiumを使用します。日本語表示確認には日本語フォントが必要です。

正式採用、既存マップ切替とgameplay設定は未実施です。次は [castleの最低12用途](./asset-production-plan.md#108-次バッチ-castleの最低部材) です。
