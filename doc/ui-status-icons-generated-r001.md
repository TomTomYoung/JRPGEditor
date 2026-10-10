# 追加状態アイコン6用途 r001 — 制作・検証記録

制作日: 2026-10-10 (JST)  
基準: PR #97反映後のmaster `d069a27272f77344a223c2e671c619a49429d8fc`  
状態: **candidate / user_approved=false**

[制作計画10.48](./asset-production-plan.md)と[確定した次バッチ](../assets/production/ui-status-icon-scope-r001/next-batch.json)に従い、組込みimage_genを6回使用して6原画を生成し、32px原稿と完成32pxから派生する16px、計12PNGを制作しました。独立2コレクションを追加し、素材管理は90→92件です。既存90件の内容は保持しています。

保存先: [`assets/ui/ui-status-icons-generated-r001/`](../assets/ui/ui-status-icons-generated-r001/)  
表示見本: [状態表示preview](../assets/ui/ui-status-icons-generated-r001/preview.html)（HTTPで開く）  
定義: [32px Manifest](../assets/ui/ui-status-icons-generated-r001/generated-32/manifest.json) / [16px Manifest](../assets/ui/ui-status-icons-generated-r001/generated-16/manifest.json) / [配置sidecar](../assets/ui/ui-status-icons-generated-r001/status-layout.json)

## 素材と寸法

| ID | PNG名 | 用途・形 | 32px可視範囲 | 16px可視範囲 |
|---|---|---|---|---|
| 0 | status_poison | 毒、しずく＋独立した泡 | [6,4,26,28) | [3,2,13,14) |
| 1 | status_sleep | 睡眠、右へ開いた三日月 | [5,4,26,28) | [2,2,13,14) |
| 2 | status_silence | 沈黙、口＋右上から左下への斜線 | [4,6,28,26) | [2,3,14,13) |
| 3 | status_curse | 呪い、内部に亀裂のある菱形 | [4,4,28,28) | [2,2,14,14) |
| 4 | status_buff | 強化、軸と連続した下台座の上矢印 | [5,4,27,28) | [2,2,14,14) |
| 5 | status_debuff | 弱化、分かれた上台座と下矢印 | [4,5,28,26) | [2,2,14,13) |

共通anchorはセル中心(16,16)/(8,8)です。alpha重心を意味しません。余白は最小4/2px、alphaは0/255、透明RGBは0、共通可視RGBは16色、ディザなし。Atlasは3列×2行の96×64/48×32、sampleも3×2で全6 IDを含みます。各寸法のanimation/autotileは0です。

## 原画・変換・補正

生成モードは**組込みimage_gen（built-in）**。6題材それぞれ1版で、全6原画を無変更で保持しています。[生成履歴](../assets/ui/ui-status-icons-generated-r001/source/generation.json)に寸法・SHA256・参照・英日プロンプトを記録しました。[プロンプト集](../assets/ui/ui-status-icons-generated-r001/source/prompts.md)と `source/prompts/*.en.txt` は実送信全文、`*.ja.txt` は日本語訳です。既存UIの [32px比較画像](../assets/ui/ui-basic-generated-r001/evidence/contact-32.png)を画風の参照として渡しました。既存枠や記号を新作として複製していません。

[変換設定](../assets/ui/ui-status-icons-generated-r001/source/conversion.json)に固定した整数正方形で切り出します。alpha128以上の原画画素は切出しによって失われません。BOXで24×24へ縮小し、32pxセルの(4,4)に配置。共通16色の用途別部分集合へ最近傍RGB減色し、alpha128で二値化します。原画にある中間色・半透明の縁はこの段階で整理しています。パレットは [計画の16色](../assets/ui/ui-status-icons-generated-r001/source/plan/palette-plan.json)と同じです。

32pxでは、呪いの内部亀裂37画素と沈黙の斜線43画素を既存可視領域内で太らせました。暗い枠内で弱化の軸が弱かったため、内部の青灰66画素を同じ計画パレット内の明色へ変更しました。その完成32pxからBOXで16pxを派生し、減色・二値化後、対応する32pxの2×2画素に基づいて輪郭の濃紺と沈黙の象牙色を復元しています。特徴を補正する段階ではalphaを変えず、新しい外形画素を描き足していません。

[補正記録](../assets/ui/ui-status-icons-generated-r001/source/corrections.json)は30段階・延べ2,851変更画素です。各段階の全座標とbefore/after RGBAをgzip JSONLに保存しています。減色・alpha整理・初期16px試作も含む延べ数で、最終画像の独立画素数ではありません。寸法が変わる切出し・BOX縮小は設定と中間PNGで記録し、同一座標の画素差分とは区別しています。原画と初期試作は `source/raw/` と `source/processed/` に残しました。

## 配置・見え方

横一列は10×6セル、2段は7×7セルの既存UI枠を使用します。枠→アイコン→文字の順に描画し、状態名を素材PNGへ焼き込みません。全6種、各1種、表示なしを切り替えられます。表示なしでは毎回Canvasを再構築してアイコンを消去します。配置sidecarはバッチ専用で、ゲームの状態処理や汎用9sliceローダーではありません。

![16px状態表示を3倍で確認](../assets/ui/ui-status-icons-generated-r001/evidence/preview-16-row-dark-3x.png)

カラーとグレースケールの比較画像は、列が毒・睡眠・沈黙・呪い・強化・弱化、行が暗色・明色・市松です。各行に原寸と4倍を並べています。16pxでも泡の1pxの隙間、三日月の開口、口の両側と斜線、菱形内の亀裂、矢印の向きと台座を確認しました。呪いの内部線は16pxで9画素・2回の方向変化に縮まります。32pxほど細部は残らず、状態名も併用します。

[既存記号との比較16px](../assets/ui/ui-status-icons-generated-r001/evidence/comparison-16.png) / [32px](../assets/ui/ui-status-icons-generated-r001/evidence/comparison-32.png)は、新6種・既存上三角・既存下三角・毒effect・強化effect・弱化effectの11列です。effectは既存f2を元の32/64pxで表示しており、同寸法の静止アイコンへ再登録していません。

## 検証結果

| 検査 | 結果 |
|---|---|
| 基準照合 | [223依存ファイル](../assets/ui/ui-status-icons-generated-r001/source-dependencies.json)のGit blob/SHA256一致 |
| 再現 | [190出力](../assets/ui/ui-status-icons-generated-r001/evidence/reproduction.json)をバイト比較して一致（一覧189＋報告自体1） |
| 画素 | [全12枚](../assets/ui/ui-status-icons-generated-r001/evidence/pixel-validation.json)の寸法・余白・16色・二値alpha・透明RGB0・保存Atlas切出し一致 |
| 形 | 両寸法で6画像と6外形が重複なし。泡・開口・斜線・亀裂・台座・上下方向を検査 |
| Manifest | [既存90件保持、全91 tileset意味往復](../assets/ui/ui-status-icons-generated-r001/evidence/manifest-validation.json)、新2件各6 ID・sample全6セル |
| 素材管理 | 全12枚の選択・反復・sample画素一致、実際に全12PNG保存 |
| 編集画面 | 全12枚を受渡し、実際のPNG書出しを原PNGと画素比較して一致 |
| 配置 | [2寸法×2配置×3背景×8表示=96合成](../assets/ui/ui-status-icons-generated-r001/evidence/browser-validation.json)がPillow参照と完全RGBA一致。表示なしへの切替も含む |
| 文字・操作 | 実描画144ラベルの計測が予約領域内、原寸/3倍の24 UI条件、比較画像4種の読込・整数寸法 |
| モバイル | 素材管理とpreviewの390px幅で文書の横溢れ0。大きいCanvasは枠内スクロール |
| 回帰 | [関連Node27件・静的検査成功](../assets/ui/ui-status-icons-generated-r001/evidence/verification-summary.json) |

ブラウザのページ例外とHTTPエラーは0。目視の対象と観察は [visual-review.json](../assets/ui/ui-status-icons-generated-r001/evidence/visual-review.json)へ記録しました。ローカルは部分チェックアウトなので、全体CIの結果・対象head・run URLは今回のPR本文へ記録します。

## 再実行と次工程

Python3 + Pillow/NumPy、Node、Playwright/Chromiumを使用し、リポジトリルートで実行します。

```sh
python assets/ui/ui-status-icons-generated-r001/scripts/reproduce.py --check
node assets/ui/ui-status-icons-generated-r001/scripts/verify_manifest.mjs
node --test test/asset-library.test.mjs test/tileset-validation.test.mjs
node test/p0-static-check.mjs
node assets/ui/ui-status-icons-generated-r001/scripts/verify_browser.cjs
```

ブラウザ検証は一時HTTPサーバーを起動します。必要なら `DQ1_CHROMIUM` に実行ファイル、`DQ1_FONT_CSS` に日本語フォントCSSを指定できます。文字は記録環境でNoto Sans JPを使用しました。フォントによって文字入りPNGは変わり得ます。190出力の再現対象にはブラウザのスクリーンショット・文字入りPNGを含めません。

状態の継続表示だけを表すcandidateです。能力別の強化/弱化、効果量、残り時間、重ね掛け・解除・発火・対象選択・正式採用・ゲーム適用は別工程です。次は制作計画10.49で、現在の92コレクションと残課題を再照合し、追加NPC・地域装飾・品目アイコンなどの次バッチを根拠付きで選定します。道具・装備は実際の品目一覧と表示方式を確認するまで必要数を決めません。
