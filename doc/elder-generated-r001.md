# 老人elderの4方向歩行 r001

2026-10-11。PR #101反映後のmaster `10d5e1f836cd8528e91cdbd9fb4f67f3e73643d5` を基準に、制作計画10.52を実施しました。4方向×2コマの32px原稿8枚と、完成32pxから派生した16px8枚、計16PNG。既存94件を保持し、独立candidate2件を追加して素材管理96件です。`user_approved=false`。

## 素材

- [比較画面](../assets/characters/elder-generated-r001/preview.html)
- [32px Manifest](../assets/characters/elder-generated-r001/generated-32/manifest.json) / [16px Manifest](../assets/characters/elder-generated-r001/generated-16/manifest.json)
- [32px歩行](../assets/characters/elder-generated-r001/evidence/walk-32.gif) / [16px歩行](../assets/characters/elder-generated-r001/evidence/walk-16.gif)
- [既存6人との16px比較](../assets/characters/elder-generated-r001/evidence/roster-16.gif)

| ID | 方向 | コマ | Atlasセル |
|---|---|---|---|
| 0 / 1 | down | 0 / 1 | 列0、行0 / 1 |
| 2 / 3 | left | 0 / 1 | 列1、行0 / 1 |
| 4 / 5 | right | 0 / 1 | 列2、行0 / 1 |
| 6 / 7 | up | 0 / 1 | 列3、行0 / 1 |

各寸法4 animation、180ms×2=360ms反復、autotile0。Atlas/sampleは4×2。足元は32pxの(16,30)、16pxの(8,15)、可視最下端はy29/y14。可視範囲[4,4,28,30)/[2,2,14,15)、最大高さ26/13px、共通16色、二値alpha、透明RGB0です。

## 原画と変換

組込み `image_gen.imagegen` を2回使用し、1774×887 RGBAの全2版を保持しました。初版は正面2コマの足運びが同じだったため、左下の脚と靴を反転する編集を依頼し、修正版 `source/generated/elder-sheet.png` を変換入力にしています。男性村人・僧侶・女性村人のAtlasを画風・体格の参照として使用しました。

頭頂の薄い髪、側頭部から後頭部の白髪、正面/横だけ短い白ひげ。青緑の腰丈上着、細い茶色の腰帯、こげ茶のズボン、茶色の短靴、軽い前傾、杖なし。既存人物より少し低く、後ろ姿は白髪の輪と腰丈の上着で識別します。16pxでは顔の細部より白髪・ひげの色面と短い上着・脚の外形を優先しました。

[実送信英語プロンプトと日本語訳](../assets/characters/elder-generated-r001/source/prompts.md)、[生成条件と原画ハッシュ](../assets/characters/elder-generated-r001/source/generation.json)、[変換設定](../assets/characters/elder-generated-r001/source/conversion.json)を保存しました。モデル・seed・quality・sizeはツールで独立指定していません。AIPaintの作画は行っていません。

原画のセル境界はx=[0,443,887,1330,1774]、y=[0,443,887]。各セルのalpha≥200の全可視画素を測定し、欠落なくbboxを切り出します。最大高さ347px・最大幅218pxから共通縮尺 `min(26/347,24/218)=26/347`、縦横同率のBOX縮小・整数寸法floor、左右中央・下端30へ配置。同一16色へ最近傍減色、alpha≥128を255へ二値化します。

位相1の上16行と胴中央[14,16,18,22)を同方向の位相0に揃えました。腕・短い裾・脚は各生成コマを保持。260画素の整列後、BOXで肌色に埋もれた白髪と短いひげを32px上の64画素で補い、計324画素の全座標・before/afterを[補正記録](../assets/characters/elder-generated-r001/evidence/pixel-corrections.json)に保存しました。補正前8枚と原画マスク8枚も保持。完成32pxだけからBOX16pxを派生し、16px専用原画や別描きの16px補正はありません。

## 検証

- 基準masterの439入力をGit blob/SHA256照合。再現処理は既存437ファイルと保存済み14入力の計451依存をSHA256照合し、103出力をバイト一致で再生成。
- 全16PNGの寸法・透過・16色・余白・下端、Atlas全16切出しのRGBA一致、原画切出しの全可視画素保持を検査。
- 頭と胴中央の位相差0。下半身の変更画素は32pxで正面67・左83・右83・背面66、16pxで21・18・19・23。正面/背面は両寸法で接地する足が左右交代することも検査。
- 既存6人と5地域の床・開扉・階段を原寸と整数倍で比較。ドア/階段上は透過合成の見本で、衝突や遮蔽の仕様ではありません。
- 素材管理の全16PNG保存、編集画面の全16PNG書き出しを元PNGのRGBAと照合。両画面の全4方向と2コマの再生、手動コマ/反復表示を確認。
- Node/ブラウザ各80件の0/179/180/359/360ms等の切替境界、比較40条件、素材管理モバイル横溢れ0。ブラウザエラー・HTTP失敗0。
- catalog96件、既存94件保持、全95 tilesetの意味往復と全sample検証。関連Node30件・静的検査成功。最新headの全体CIはPR本文に記録します。

検査記録: [集約](../assets/characters/elder-generated-r001/evidence/verification-summary.json)、[画素](../assets/characters/elder-generated-r001/evidence/pixel-validation.json)、[Atlas](../assets/characters/elder-generated-r001/evidence/atlas-validation.json)、[Manifest](../assets/characters/elder-generated-r001/evidence/manifest-validation.json)、[catalog](../assets/characters/elder-generated-r001/evidence/catalog-validation.json)、[ブラウザ](../assets/characters/elder-generated-r001/evidence/browser-validation.json)。

## 再現

```bash
python assets/characters/elder-generated-r001/scripts/reproduce.py
python assets/characters/elder-generated-r001/scripts/verify_pixels.py
node assets/characters/elder-generated-r001/scripts/verify_manifest.mjs
node assets/characters/elder-generated-r001/scripts/verify_browser.cjs
```

PythonはPillow 12.3.0・NumPy 2.3.5、ブラウザはPlaywright/Chromium。必要なら`DQ1_CHROMIUM`で実行ファイル、`DQ1_FONT_CSS`で日本語フォントCSSを指定します。原画からの再現は生成サービス・ネットワーク不要。`--output`はバッチ外の未作成フォルダを要求します。

既存の未制作移動NPCの優先順に従い、次は魔術師 `mage` の制作範囲を確認します。既存7人物との外形・衣装・持物の区別、4方向×2コマ、足元、32pxから16pxの派生、保存/書き出し/再生の受入条件を定義してから原画へ進みます。catalogは現在96件、魔術師2件を追加すると98件、後続の子供2件で上限100件に達するため、それ以降は登録方式を別途検討します。NPC AI・会話・サービス・正式採用・ゲーム適用は別工程です。
