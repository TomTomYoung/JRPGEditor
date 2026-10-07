# 室内間仕切り16状態 candidate r001

制作日: 2026-10-07 (JST)。基準はPR #83反映後のmaster `e334bad153023d656bf2a2ff92e1924a5d381058`。HANDOFFの基準同期を先行commitとして保存し、制作計画10.34と[方式確定記録](./interior-wall-scope-r001.md)に従って制作しました。

木床・石床の同一床内に置く幅1セルの間仕切りを各16形状、32px原稿・16px派生で追加しました。既存24部材/寸法を再利用し、各56枚・計112PNG、独立candidate2コレクションです。既存素材やゲームの参照先は変更していません。正式採用は未実施で、`user_approved=false` です。

## 保存先と構成

バッチ: `assets/tilesets/interior-wall-autotile-generated-r001/`

| 項目 | 32px / 16pxの各寸法 |
| --- | --- |
| ID0..3 | 元の木床・石床・外側・壁材質4枚 |
| ID10..17 / 30..37 | 元の木床/石床用外周8枚ずつ |
| ID50..53 | 元の北壁扉、床2種×閉/開 |
| ID100..115 | 木床用間仕切りmask00..15、新規16枚 |
| ID200..215 | 石床用間仕切りmask00..15、新規16枚 |
| 合計 | 新規32＋再利用24＝56枚、全て不透明1セル |
| Atlas | 8列×7行、256×224 / 128×112px |
| autotile | `interior-partition-wood` / `interior-partition-stone`、各16状態 |
| animation | 0定義 |

N=1 / E=2 / S=4 / W=8のbitmask-4です。登録IDは `interior-wall-autotile-generated-r001-32` と `interior-wall-autotile-generated-r001-16`。素材管理は74→76コレクションで、既存74件の内容を保持しました。

出力は [32px Manifest](../assets/tilesets/interior-wall-autotile-generated-r001/generated-32/manifest.json)、[16px Manifest](../assets/tilesets/interior-wall-autotile-generated-r001/generated-16/manifest.json)、同階層のAtlas・production・source PNG・閉開のsample-mapです。[ID対応](../assets/tilesets/interior-wall-autotile-generated-r001/id-mapping.json)と[配置規則](../assets/tilesets/interior-wall-autotile-generated-r001/placement-rules.json)も保存しています。

## 生成原画と変換

組込み `image_gen` を1回使用しました。既存 `wall_fill` の32pxをnearestで512pxへ拡大した画像を様式参照にし、床・窓・扉・苔・大欠損を含まない石積み材質を新規生成しました。原画は1254×1254pxの不透明RGBで、未加工のまま [partition-material.png](../assets/tilesets/interior-wall-autotile-generated-r001/source/generated/partition-material.png) に保存しています。生成後の画素整形は下記の決定的変換です。AIPaintは使用していません。

[英日プロンプト一覧](../assets/tilesets/interior-wall-autotile-generated-r001/source/prompts.md)、[実送信英語](../assets/tilesets/interior-wall-autotile-generated-r001/source/prompt.en.txt)、[日本語訳](../assets/tilesets/interior-wall-autotile-generated-r001/source/prompt.ja.txt)、生成履歴、参照画像、[変換設定](../assets/tilesets/interior-wall-autotile-generated-r001/source/conversion.json)、パレットを保存しました。原画・参照画像・再利用元52ファイルはSHA-256で固定しています。再利用元は48PNG、2Manifest、パレット、室内配置規則です。

1. 原画全面をBOXで32pxへ縮小し、既存室内パレットの5色 `#202D36 / #455A66 / #66818A / #92A0A0 / #E7D9AC` へRGB最近傍減色します。
2. 材質の向かい合う2px端部を揃えます。変更35画素の座標と前後RGBAを `evidence/material-adjustments.json` に保存しました。
3. 中央 `[8,8,24,24)` と有効方向の幅16pxの腕へ材質を合成し、それ以外は元の床画素を使います。非接続側の北縁・側縁は2px、南壁面は4px。優先順位は南壁面→側縁→北縁→上面材質です。接続方向は隣セルへ続く形状として扱い、接続口を縁で塞ぎません。
4. 完成32pxをBOXで16pxへ縮小し、共通16色へ減色。中央 `[4,4,12,12)` と幅8pxの腕の外側を元16px床へ復元します。16pxだけを別に描き直していません。

形状マスク32枚、補正前画像64枚、全補正座標と前後RGBAを保存しました。32pxの形状補正は計2,216画素。16pxの床復元による変更は0画素でしたが、保護範囲の完全一致を検査しています。両寸法とも56枚の完成RGBAは全て異なります。

`source/plan-*.json` はPR #83時点の設計入力を変更せず複製したものです。その中の「未制作」は設計時点の履歴で、現在の制作状態は各 `generated-*/production.json` を正本とします。

## 配置見本と制約

50×26セルの木床・石床2室に、間仕切り160セルを配置しました。各床の全16形状、元の外周壁、北壁扉を含みます。閉扉 `sample-map.json` をcatalogの標準見本とし、開扉 `sample-map-open.json` を別に保存しました。両状態の合計で55種類のIDを配置しています。ID3 `wall_fill` は外周用部材ではないため部屋には置かず、全素材一覧・反復表示で確認しました。

![16pxの閉扉・間仕切り配置](../assets/tilesets/interior-wall-autotile-generated-r001/evidence/sample-map-closed-16-preview.png)

孤立・端・縦横・角・T字・十字は同じ床上で使います。元の外周壁・扉・別床との間には少なくとも1セルの床を空けます。見本では斜めも含む8近傍でこの間隔を確認しています。

既存外周17壁部材は方角と室内外に応じた手動配置を維持します。新ruleは自身のmemberだけを接続相手とし、別床の間仕切り・元の外周・扉へ自動接続しません。現在のブラシは対象セルを上書きするため、床・扉・家具への誤描画を防ぐガードはありません。消去時の再接続も対象外です。

この形状は線状の間仕切りです。2×2の塗り潰しでは中央に32px版で16×16px、16px版で8×8pxの床が残ります。厚壁・室内外推論・斜め内角・新しい扉/窓・損傷/苔・別床間接続は別設計です。通行、イベント、ゲーム適用、正式採用は今回の検証に含みません。

## 検証結果

| 検証 | 結果 |
| --- | --- |
| 原稿・再利用元 | 52依存ファイルを固定、再利用48PNGは元バイトと一致 |
| PNG / Atlas | 全112枚・寸法・不透明・パレット・Atlas切出し一致 |
| 床の保護領域 | 不一致0画素 |
| 接続辺 | 427,584画素、不一致0 |
| Manifest / sample | 2Manifest、semantic round-trip、閉開各1,300セル成功 |
| 実ブラシ | 全16mask×正逆順×2床×2寸法＝128中心ケース、異種隣接640ケース成功 |
| 見本を実ブラシで再構築 | 1,300セル中160間仕切りを両寸法・正逆順で一致、入力とgameplay不変 |
| 決定的再現 | 259ファイルを保存済み出力とバイト一致 |
| ローカル回帰 | 関連Node111件成功、静的検査成功 |
| Chromium 153.0.8010.0 | 全112PNG保存・全112PNG編集画面書出し、画素一致 |
| ブラウザ表示 | 全112選択/反復/見本Canvas、全64rule-mask選択、原画等URL読込成功 |
| 閉開見本 / モバイル | 両寸法一致、390pxで横溢れ0、page error・HTTP失敗0 |

接続辺の内訳は、同ruleの全対応口49,152、新壁と床3,072、全mask星形配置72,960、反復4,608、元の部屋/扉55,488、間仕切り入り閉開見本242,304画素です。

ブラウザの開扉確認は、検証時だけcatalog応答のsample参照を保存済み `sample-map-open.json` へ差し替え、実際のアプリ読込・描画を比較しました。開閉切替UIを追加したわけではありません。素材編集画面では定義・選択・PNG書出しを確認し、ブラシはNodeとChromium内で実 `applyAutotileBrush` モジュールを呼び出しています。ブラシ描画UIの検証とは区別します。

証跡: [画素検査](../assets/tilesets/interior-wall-autotile-generated-r001/evidence/pixel-validation.json)、[Manifest/ブラシ](../assets/tilesets/interior-wall-autotile-generated-r001/evidence/manifest-validation.json)、[再現](../assets/tilesets/interior-wall-autotile-generated-r001/evidence/reproduction-validation.json)、[実ブラウザ](../assets/tilesets/interior-wall-autotile-generated-r001/evidence/browser-validation.json)、同階層のスクリーンショット・回帰TAP。GitHub全体CIのhead SHAとrun URLはPR本文へ記録します。

## 再現手順

repository rootで実行します。PythonはPillow・NumPy、ブラウザ検証はPlaywright・Chromiumを必要とします。

```bash
python assets/tilesets/interior-wall-autotile-generated-r001/scripts/reproduce.py --check
node assets/tilesets/interior-wall-autotile-generated-r001/scripts/verify_manifest.mjs
node assets/tilesets/interior-wall-autotile-generated-r001/scripts/verify_browser.cjs
node test/p0-static-check.mjs
node --test test/asset-library.test.mjs test/cell-selection-channel.test.mjs test/latest-request.test.mjs test/pixel-editor-core.test.mjs test/default-gameplay-assets.test.mjs test/tileset-*.test.mjs test/unified-*.test.mjs
```

`reproduce.py` は引数なしなら再出力し、`--check` なら一時領域で生成して保存済み259ファイルと照合します。画像生成を再実行する手順ではありません。ブラウザは `DQ1_CHROMIUM` で実行ファイル、`DQ1_FONT_CSS` でオフライン時のフォントCSSを指定できます。今回の保存クリック間隔は220msです。

次は制作計画10.35で、今回を含むP1最低条件を再確認し、P2 UI最低5用途の現行consumer・寸法・9slice形式・共用可否を整理します。全地域への任意拡張や正式採用と、最低candidate数の充足を分けて判定します。
