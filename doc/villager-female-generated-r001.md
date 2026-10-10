# 女性村人4方向歩行 r001

2026-10-10。PR #99反映後のmaster `9a3f123ecd89f9a47a460d5983593fab4358dd2c` を基準に、制作計画10.50を実施しました。成人女性村人 `villager_female` の4方向×2コマ、32px原稿8枚と完成32pxから派生した16px8枚、計16PNGです。独立candidate2件を追加し、既存92件を保持して素材管理94件。正式採用・ゲーム適用は別工程です。

## 素材

- [比較画面](../assets/characters/villager-female-generated-r001/preview.html)
- [32px Manifest](../assets/characters/villager-female-generated-r001/generated-32/manifest.json) / [16px Manifest](../assets/characters/villager-female-generated-r001/generated-16/manifest.json)
- [32px歩行](../assets/characters/villager-female-generated-r001/evidence/walk-32.gif) / [16px歩行](../assets/characters/villager-female-generated-r001/evidence/walk-16.gif)
- [既存5人との16px比較](../assets/characters/villager-female-generated-r001/evidence/roster-16.gif)

| ID | 方向 | コマ | Atlasセル |
|---|---|---|---|
| 0 / 1 | down | 0 / 1 | 列0、行0 / 1 |
| 2 / 3 | left | 0 / 1 | 列1、行0 / 1 |
| 4 / 5 | right | 0 / 1 | 列2、行0 / 1 |
| 6 / 7 | up | 0 / 1 | 列3、行0 / 1 |

各寸法4 animation、180ms×2=360ms反復、autotile0。Atlas/sampleは4×2。足元基準は32pxの(16,30)、16pxの(8,15)、可視最下端はy29/y14。可視範囲[4,2,28,30)/[2,1,14,15)、共通16色以内、二値alpha、透明RGB0です。

## 原画と変換

組込み `image_gen.imagegen` を2回使用しました。初版と歩行修正版の1536×1024 RGBA原画を両方保持。初版は正面・背面の足の前後が揃っていたため、2版で入替を依頼しました。採用する変換入力は `source/generated/female-sheet.png`。元の男性村人・主人公・僧侶のAtlasは視点と寸法の参照です。

茶色のまとめ髪、赤紫の普段着、生成りの前掛け、茶色の靴。後ろ姿の生成り色は腰紐で、胸当ては前面だけです。既存人物と同じセル・足元で比較しています。16pxでは顔の細部より衣装の色面と外形を優先します。

[実送信英語プロンプトと日本語訳](../assets/characters/villager-female-generated-r001/source/prompts.md)、[呼出し・原画ハッシュ](../assets/characters/villager-female-generated-r001/source/generation.json)、[変換設定](../assets/characters/villager-female-generated-r001/source/conversion.json)を保存しました。モデル・seed・qualityはツールで指定していません。AIPaintでの作画は行っていません。

4×2の384×512固定セル内でalpha≥200の全可視画素を測定。最大高さ440pxから全8体に共通の縮尺28/440を使い、縦横とも同率でBOX縮小します。寸法の整数丸めだけを許し、コマ別の縦横変形はしません。各コマを下端30へ配置し、同一16色へ最近傍減色、alpha≥128を255へ二値化します。

位相1の上12行と胴中央[14,12,18,20)を同方向の位相0へ揃えました。腕・裾・脚は各生成コマを保持。[全266変更画素](../assets/characters/villager-female-generated-r001/evidence/pixel-corrections.json)の座標とbefore/after、補正前8枚、原画マスク8枚を保存。完成32pxをBOX16へ縮小し、同パレット・二値alphaへ変換します。16px専用原画や別描きの16px補正はありません。

## 検証

- 基準masterの179入力をGit blob/SHA256で照合。再現処理は既存177ファイルと保存済みcatalog/test/参照3枚の計182依存をSHA256照合。
- 103出力をバイト一致で再生成。全16PNGの寸法・透過・色数・余白・下端・Atlas配置、原画の切出し画素保持を検査。
- 頭の位相差は0。下半身の変更画素は32pxで正面57・左64・右70・背面67、16pxで16・19・22・23。
- 既存5人と5地域の床・開扉・階段を原寸と整数倍で比較。ドア・階段上の合成は表示見本で、衝突・遮蔽仕様ではありません。
- 素材管理の全16PNG保存と編集画面の全16PNG書き出しを元PNGのRGBAと照合。両画面の4方向・全位相再生、手動コマと反復表示を検査。
- 時間境界0/179/180/359/360ms等をNode80件・ブラウザ80件で検査。比較ページ40条件、素材管理モバイル横溢れ0。
- catalog94件、既存92件保持、全93 tilesetの意味往復と全sample検証。関連Node30件・静的検査成功。最新headの全体CIはPR本文に記録します。

検査記録: [画素](../assets/characters/villager-female-generated-r001/evidence/pixel-validation.json)、[Manifest](../assets/characters/villager-female-generated-r001/evidence/manifest-validation.json)、[catalog](../assets/characters/villager-female-generated-r001/evidence/catalog-validation.json)、[ブラウザ](../assets/characters/villager-female-generated-r001/evidence/browser-validation.json)。比較ページの高速切替で旧画像のdecodeが中断された初回検査は失敗として扱い、画像を先読みして最新選択だけ反映するよう直した後の検査結果を保存します。

## 再現

```bash
python assets/characters/villager-female-generated-r001/scripts/reproduce.py
node assets/characters/villager-female-generated-r001/scripts/verify_manifest.mjs
node assets/characters/villager-female-generated-r001/scripts/verify_browser.cjs
```

PythonはPillow 12.3.0・NumPy 2.3.5、ブラウザはPlaywright/Chromium。必要なら`DQ1_CHROMIUM`で実行ファイルを指定し、`DQ1_FONT_CSS`で日本語フォントCSSを指定します。保存済み原画からの再現は生成サービス・ネットワーク不要です。`--output`はバッチ外の未作成フォルダを要求します。

次は10.51で老人 `elder` の歩行制作範囲を確認します。既存6人物との衣装・外形の区別、持物、4方向2コマ、足元、16px派生、登録容量を定義してから原画へ進みます。NPC AI・会話・サービス・正式採用・ゲーム適用は別工程です。
