# UI最低5用途 r001 — 制作・検証記録

制作日: 2026-10-08 (JST)
基準: PR #85反映後のmaster `c21b3c3691488d3460bf48095d2c6ef56bdc5703`
状態: **candidate / user_approved=false**

[制作計画10.36](./asset-production-plan.md)と[確定仕様](../assets/production/p1-minimum-ui-scope-r001/next-batch.json)に従い、組込みimage_genで原画4点を生成し、32px原稿・完成32pxからBOX派生した16pxを制作しました。枠9部材＋記号4枚、各寸法13枚、計26PNG。独立2コレクションを追加し、素材管理は76→78件です。既存76件の内容、既存素材、ゲームデータ、アプリHTML/srcは保持しています。

保存先: [`assets/ui/ui-basic-generated-r001/`](../assets/ui/ui-basic-generated-r001/)
表示見本: [専用Canvas fixture](../assets/ui/ui-basic-generated-r001/preview.html)（HTTPで開く）
定義: [32px Manifest](../assets/ui/ui-basic-generated-r001/generated-32/manifest.json) / [16px Manifest](../assets/ui/ui-basic-generated-r001/generated-16/manifest.json) / [配置sidecar](../assets/ui/ui-basic-generated-r001/ui-layout.json)

## 素材と寸法

| 用途 | ID | 32px | 16px |
|---|---|---|---|
| ウィンドウ枠9分割 | 0..8 | 全体96×96、各32×32 | 全体48×48、各16×16 |
| 右カーソル | 9 | 可視範囲[10,8,22,24) | [5,4,11,12) |
| 上矢印 | 10 | [8,10,24,22) | [4,5,12,11) |
| 下矢印 | 11 | 完成上矢印の上下反転 | 完成上矢印の上下反転 |
| 中空の四隅マーカー | 12 | [4,4,28,28) | [2,2,14,14) |

枠IDはNW/N/NE/W/C/E/SW/S/SEの順です。透明余白2/1px、枠帯4/2px、内容の内側余白8/4px。角固定、辺はその軸方向、中央は不透明な単色で整数セル反復し、最小3×3セルです。Atlasは4×4セルで末尾3セルを透明のまま残します。

記号の共通anchorはセル中心[16,16]/[8,8]で、方向付き記号のalpha重心を意味しません。マーカー中央の[10,10,22,22)/[5,5,11,11)は完全透過です。共通可視RGBは8色、alpha0/255、透明RGB0。animation・autotileは各0定義です。

## 原画・変換・補正

生成は**組込みimage_gen**を4回、各題材1版、透明背景指定、参照画像なしで実施しました。枠、右カーソル、上矢印、四隅マーカーの[無変更原画](../assets/ui/ui-basic-generated-r001/source/generated/)をすべて保存しています。下矢印のための追加生成は行っていません。[生成履歴](../assets/ui/ui-basic-generated-r001/source/generation-history.json)には生成ID、SHA256、寸法、alpha範囲、各英日プロンプトのパスを記録しました。[プロンプト案内](../assets/ui/ui-basic-generated-r001/source/prompts.md)と同じディレクトリの `*.prompt.en.txt` が実送信全文、`*.prompt.ja.txt` が日本語訳です。

[変換設定](../assets/ui/ui-basic-generated-r001/source/conversion.json)と[8色パレット](../assets/ui/ui-basic-generated-r001/source/palette.json)を固定しています。原画のalpha128以上の範囲を切り出し、BOX縮小後に最近傍RGBへ減色し、alphaを二値化。枠は生成原画の上辺から採った暗色・象牙・金の帯材質を四辺へ反復し、内側を単色濃紺へ統一しました。原画には微細な色ムラがあるため、完全な無補正縮小ではありません。

三角記号は生成輪郭とその反転を合わせて対称性を整え、縮小で欠けた先端は残存輪郭をNEARESTで指定範囲へ戻しています。輪郭には1pxの濃紺を保持。16pxは完成32pxからBOX縮小・減色・二値化し、同じ形状調整を適用しました。16pxマーカーはBOXで細い腕の明色が失われたため、alphaを増やさず、対応する完成32pxの2×2画素内の明色を24画素へ復元しました。

[全補正記録](../assets/ui/ui-basic-generated-r001/source/corrections.json)は26段階・12,412エントリで、各座標のbefore/after RGBAを収録します。これは段階間の延べ変更数で、重複しない最終画素数ではありません。縮小・減色前画像は `source/processed/`、最終alphaマスクは `source/masks/` に保存。手作業の未記録画素編集や別の16px原画はありません。

## 配置見本とconsumerの境界

現行素材管理が読む標準sampleは8×6セルの平面配置で、上5行に8×5セルの枠、最下行に記号4枚を置き、全13 IDを表示します。1セルに複数タイルを持たせていません。

`ui-layout.json` はバッチ専用の配置定義です。現行ゲーム・エディタに画像9sliceローダーを追加したという意味ではありません。専用Canvas fixtureで枠→記号→実描画の文字の順に重ね、3×3最小パネル、7×4会話、10×6メニュー、既存勇者/木床へのマーカー合成を確認します。合成参照PNGは文字を含まず、文字入りPNGはブラウザの検証出力です。素材PNGに文字を焼き込まず、新規フォントも作成していません。

人物・床4PNGと計画3JSON、基準catalogの計8依存ファイルは[依存記録](../assets/ui/ui-basic-generated-r001/source-dependencies.json)に保存し、基準Git blob/SHA256と照合しました。人物・床は合成の背景だけに使い、新しいUI素材として登録していません。

![16pxの会話・メニュー・選択マーカーを3倍表示](../assets/ui/ui-basic-generated-r001/evidence/fixture-16-light-3x.png)

## 検証結果

| 検査 | 結果 |
|---|---|
| 再現 | [121出力をバイト比較](../assets/ui/ui-basic-generated-r001/evidence/reproduction.json)、すべて一致 |
| 画素・枠 | [12配置213,760座標、接続13,056画素](../assets/ui/ui-basic-generated-r001/evidence/pixel-validation.json)で条件一致 |
| 記号 | 全8記号の指定範囲、矢印方向、上下反転、マーカー4連結成分・透明中央を検査 |
| パレット/透過 | 共通8色、alpha0/255、透明RGB0、Atlas空き3セル透過 |
| Manifest/sample | [2定義の検証・意味往復](../assets/ui/ui-basic-generated-r001/evidence/manifest-validation.json)、各13 ID/48セル、既存76件保持 |
| 素材管理 | 全26枚の選択/反復/平面見本の画素一致、全26PNG保存 |
| 編集画面 | 全26枚を受け渡し、PNG書き出しの画素一致、animation/autotile各0 |
| 専用Canvas | [枠12配置＋文字なし合成24枚がPillow参照と画素一致](../assets/ui/ui-basic-generated-r001/evidence/browser-validation.json) |
| 視認 | 原寸/3倍、明/暗/市松の12表示条件、文字範囲、人物との合成。[目視記録](../assets/ui/ui-basic-generated-r001/evidence/visual-review.json) |
| 回帰 | [関連Node111件](../assets/ui/ui-basic-generated-r001/evidence/node-regression.tap)・[静的検査](../assets/ui/ui-basic-generated-r001/evidence/static-check.txt)成功 |
| ブラウザ | Chromium153.0.8010.0、ページ例外0・HTTP失敗0、素材管理390px横溢れ0 |

ローカルは部分チェックアウトで、全体Node試行は旧monster/overworld fixtureが未取得のため145件中11失敗でした。[試行ログ](../assets/ui/ui-basic-generated-r001/evidence/full-local-incomplete.txt)を保持し、全体合格には数えていません。完全なチェックアウトを使うGitHub CIのhead・run・結果はPR本文へ記録します。

## 再実行

リポジトリルートで実行します。Python3 + Pillow/NumPy、Node、Playwright/Chromiumが必要です。記録環境のバージョンは目視記録にあります。

```sh
python assets/ui/ui-basic-generated-r001/scripts/reproduce.py --check
node assets/ui/ui-basic-generated-r001/scripts/verify_manifest.mjs
node --test test/asset-library.test.mjs test/cell-selection-channel.test.mjs test/latest-request.test.mjs test/pixel-editor-core.test.mjs test/default-gameplay-assets.test.mjs test/tileset-*.test.mjs test/unified-*.test.mjs
node test/p0-static-check.mjs
node assets/ui/ui-basic-generated-r001/scripts/verify_browser.cjs
```

ブラウザスクリプトは一時HTTPサーバーを `/DQ1Editor/` 配下で起動します。通常はインストール済みPlaywright Chromiumを使用し、必要なら `DQ1_CHROMIUM` へ実行ファイル、`DQ1_FONT_CSS` へ検証用フォントCSSを指定できます。未指定のフォントで文字入りスクリーンショットは変わり得ますが、素材・文字なし合成の画素比較は変わりません。121出力の再現にはブラウザスクリーンショットを含めません。

任意pxサイズの9slice伸長、小数倍表示、点滅、状態/品目icon、エディタCSS置換、ゲームUI実装、正式採用は別工程です。次は制作計画10.37に従い、戦闘背景の寸法・consumer・モンスター/UIとの合成範囲を確認します。
