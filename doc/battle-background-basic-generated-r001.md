# 戦闘背景初回3題材 r001

制作日: 2026-10-08 (JST)
基準: PR #87反映後のmaster `288933a7c3010d27cbbba8f338ed36acb35b230d`
状態: 独立candidate、`user_approved=false`

[制作計画10.38](./asset-production-plan.md)に従い、草原・森林・洞窟を組込み画像生成から制作しました。既存モンスター・UI・アプリruntimeを保持し、全景背景6PNGと素材管理2コレクションを追加しています。素材管理は78→80件です。戦闘処理や正式採用は含みません。

## 成果物

保存先は [`assets/battle/backgrounds/battle-background-basic-generated-r001/`](../assets/battle/backgrounds/battle-background-basic-generated-r001/) です。

| ID | 名前 | 原稿 | 派生 |
|---|---|---|---|
| 0 | field / 草原 | [640×480](../assets/battle/backgrounds/battle-background-basic-generated-r001/generated-640/source/field.png) | [320×240](../assets/battle/backgrounds/battle-background-basic-generated-r001/generated-320/source/field.png) |
| 1 | forest / 森林 | [640×480](../assets/battle/backgrounds/battle-background-basic-generated-r001/generated-640/source/forest.png) | [320×240](../assets/battle/backgrounds/battle-background-basic-generated-r001/generated-320/source/forest.png) |
| 2 | cave_dungeon / 洞窟 | [640×480](../assets/battle/backgrounds/battle-background-basic-generated-r001/generated-640/source/cave_dungeon.png) | [320×240](../assets/battle/backgrounds/battle-background-basic-generated-r001/generated-320/source/cave_dungeon.png) |

- 640×480と320×240を別collectionへ登録。共通32色、全面alpha255、animations/autotilesは0。
- 長方形の背景全体を1 tileとして保管。Atlasは1列×3行、640×1440と320×720。平面sampleは1×3セル。
- `tileset`は既存素材管理へ渡す保管形式です。マップ用反復地形や戦闘runtime対応を意味しません。
- [専用プレビュー](../assets/battle/backgrounds/battle-background-basic-generated-r001/preview.html)で題材・寸法・40体・原寸/整数2倍・人物/UI/文字/ガイドを切り替えられます。
- [battle-layout.json](../assets/battle/backgrounds/battle-background-basic-generated-r001/battle-layout.json)はバッチ専用。`runtime_support=false`です。

## 原画と変換

組込み`image_gen.imagegen`を題材ごとに1回、計3回使用しました。入力参照画像はなく、3版をすべて無変更保存しています。各原画は1448×1086、RGB。実送信した英語プロンプトと日本語訳をそれぞれ `source/<subject>.prompt.en.txt` / `.ja.txt` に保存しました。日本語ファイルは翻訳で、別の生成要求ではありません。

[generation.json](../assets/battle/backgrounds/battle-background-basic-generated-r001/source/generation.json)に原画のSHA256・実寸・生成出力名・プロンプトとの対応、[conversion.json](../assets/battle/backgrounds/battle-background-basic-generated-r001/source/conversion.json)に全変換条件を記録しています。

| 題材 | 原画の切出し範囲（右端・下端を含まない） | 切出し実寸 |
|---|---|---|
| field | `[28,36,1420,1080)` | 1392×1044 |
| forest | `[40,50,1408,1076)` | 1368×1026 |
| cave_dungeon | `[16,21,1432,1083)` | 1416×1062 |

すべて4:3のまま切り出し、引き伸ばしません。中央の遠景と地面の境界をy144/72付近に合わせ、側面の幹・柱を保持する範囲です。草や岩の輪郭には自然な起伏があり、画面を横断する人工的な直線を描き足してはいません。

1. 原画の記録済み範囲をBOXで640×480へ縮小。
2. 3原画の縮小像を縦に連結してMEDIANCUT32で共通パレットを選び、[palette.json](../assets/battle/backgrounds/battle-background-basic-generated-r001/source/palette.json)へ固定。
3. 各640画像を固定パレットへ減色。ディザなし、全面不透明。
4. 完成した640画像からBOXで320×240へ縮小し、同じパレットへ減色。

各PNGは21〜30色、6PNG全体の可視RGBは32色です。背景の色数上限であり、人物・UI合成後の総色数を32へ制限しません。人物やUIを背景パレットへ変換していません。

[corrections.json](../assets/battle/backgrounds/battle-background-basic-generated-r001/source/corrections.json)に全6段階・計1,021,421変更画素を記録しました。段階別gzip JSONLには、全変更の`[x,y,beforeRGBA,afterRGBA]`があります。座標は切出し・縮小後、減色直前の画素座標です。省略やサンプリングはありません。gzip時刻は0に固定。手描き補正・AIPaint作画は0件です。

## 配置・見え方

寸法・位置はPR #87の配置条件を引き継ぎます。320版では人物を採用版48/64pxの原寸、640版では整数2倍とし、元PNG・alphaを変更しません。高精細rendered/640は使っていません。

| 項目 | 320×240座標 | 640×480座標 |
|---|---|---|
| 地平線/床壁の水平基準 | y72 | y144 |
| 静かな人物領域 | `[96,80,224,160)` | `[192,160,448,320)` |
| 接地した人物の可視下端 | y152 | y304 |
| 飛行/浮遊タグの可視下端 | y132 | y264 |
| UI全体 | `[16,168,304,232)` | `[32,336,608,464)` |

中央は平坦な地面、森林の幹/枝と洞窟の岩柱/鉱物光は左右・上部へ寄せました。人物に重なる手前の遮蔽物、穴、段差、水はありません。背景はUIの背後まで描き、人物・枠・文字・新しい影を焼き込んでいません。

320版では全40体を3題材の一覧で目視し、640版では小型・横長・浮遊・大型の原寸合成とブラウザ表示を確認しました。緑の細い`thorn_pod`/`thorn_wyrm`は草原との色相差が小さく、既存の輪郭を含めて確認しています。任意の追加演出や複数敵でも同じ視認性を保証する判定ではありません。

[visual-review.json](../assets/battle/backgrounds/battle-background-basic-generated-r001/evidence/visual-review.json)に範囲と所見を保存。`evidence/contact-{640,320}-{field,forest,cave_dungeon}.png`の6枚に全40体を原寸で並べています。個別の代表・半透明比較PNG、240組のRGBA hash、UIなし比較も保持します。見本のラベルは背景素材の外に描画しています。

## 検証結果

| 検証 | 結果 |
|---|---|
| 基準依存ファイル | 118ファイルをGit blob/SHA256へ照合。既存採用版40体、UI、36 HTML/src等を保持 |
| 再現 | 原画から141出力を再構築しバイト一致 |
| Manifest | 2寸法・6PNG、ID/寸法/Atlas/候補状態、serialize/parse意味往復に成功 |
| catalog | 既存78件を保持して2件追加。実catalog80件、検証時の応答差替えなし |
| 配置 | 40体×2寸法=80位置、3題材で240境界ケース。UIとの重複0 |
| Canvas比較 | 240組×UIあり/なし=480描画。412完全一致、68は既存半透明部分だけRGB/channel最大1 |
| 差分の範囲 | 68描画合計20,462画素の丸め差。alpha/UI/半透明部分以外の差分0 |
| 表示操作 | 2寸法×3題材×3人物/UI条件=18切替。原寸/整数2倍も確認 |
| 素材管理PNG保存 | 全6枚、復号画素一致。gallery/detail/sampleも確認 |
| 編集画面PNG書出し | 全6枚、復号画素一致。長方形canvasと90度回転拒否・clean状態保持 |
| ローカル回帰 | 関連Node73件、静的検査成功 |
| 実ブラウザ | Chromium153.0.8010.0、ページ例外0、HTTP失敗0 |

UIあり/なしそれぞれ206描画が完全一致、34描画が半透明限定の丸め差です。既存6体に含まれる非二値alphaを変更して合わせる処理はありません。全体Node/ブラウザCIの対象head、runリンクと結果はこの変更のPR本文へ記録します。

初回のローカルブラウザ起動は実行ファイル欠損によるSIGSEGVでした。既存の圧縮配布物から復元後、全検証が成功しています。また、既存catalog回帰テストの件数assertを78→80に更新しました。詳細は [validation-history.json](../assets/battle/backgrounds/battle-background-basic-generated-r001/evidence/validation-history.json) にあります。

## 再実行

リポジトリrootで実行します。Python/Pillow版は変換設定へ記録済みです。ブラウザ検証にはPlaywrightとChromiumを用意します。環境のChromiumを使う場合は`DQ1_CHROMIUM`、文字描画確認用のローカルCSSを使う場合は`DQ1_FONT_CSS`を指定できます。

```sh
python assets/battle/backgrounds/battle-background-basic-generated-r001/scripts/reproduce.py --check
node assets/battle/backgrounds/battle-background-basic-generated-r001/scripts/verify_contract.mjs
node assets/battle/backgrounds/battle-background-basic-generated-r001/scripts/verify_browser.cjs
node test/p0-static-check.mjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/pixel-editor-core.test.mjs test/latest-request.test.mjs
```

`reproduce.py`の引数なし実行は当バッチの派生物だけを書き直します。原画、既存モンスター/UI、catalog、アプリruntimeは書き換えません。更新対象文書とcatalogの基準入力は不変snapshotを参照します。ローカルHTTPで専用プレビューを開く際は、repository rootを`/DQ1Editor/`へ割り当ててください。

## 現行アプリとの境界・次工程

素材管理gallery/detailは4:3を保持しますが、tileset編集の一覧サムネイルと反復表示は正方形に変形します。正本は元PNG・Atlas・編集canvas・専用プレビューです。長方形の90度回転は拒否。一般画像変換の512px上限へ640px素材を通さず、当バッチとtileset編集/書出しを使います。これらの既存制約をアプリ変更で解消したPRではありません。

次は制作計画10.39で砂漠・山・沼・城内を同じ配置条件で追加します。複数敵、高精細rendered/640合成、影/effect/状態icon、カメラ移動・視差・アニメーション、遭遇地域との紐付け、戦闘処理、正式採用・ゲーム適用は別工程です。
