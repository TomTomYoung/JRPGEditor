# 子供NPCの4方向歩行 r001

2026-10-15。制作計画10.55・10.56。基準masterはPR #104反映後 `cbd9fe3200389ce2084f9be6d06557286cf6da8c`。

[子供NPCの4方向歩行r001](./child-generated-r001.md)を制作しました。栗色の短髪、錆橙の上着、短い手足、帽子・持物なし。32px原稿8枚と完成32pxからの16px派生8枚、計16PNGのcandidateです。原画1版・英日プロンプト・変換と全補正を保存し、既存98件を保持して素材管理100件になりました。次は制作計画10.57の登録上限・一覧操作・読込方式の設計です。

[制作範囲](./child-walk-scope-r001.md)、[歩行・既存人物・5地域の比較画面](../assets/characters/child-generated-r001/preview.html)、[原画と英日プロンプト](../assets/characters/child-generated-r001/source/prompts.md)を保存しました。

## 制作物と登録

`assets/characters/child-generated-r001/` に全16PNG、32px/16px Atlas、Manifest、4ループずつ、sample、パレット、配置条件を保存しています。ID0/1正面、2/3左、4/5右、6/7背面。4列×2行、180ms×2の360msループ、autotile0。`child-generated-r001-32` と `child-generated-r001-16` の2件を追加し、既存98件は一致、合計100件です。candidate、user_approved=false。正式採用・ゲーム適用は未実施です。

## 原画と変換

組込みimage_gen.imagegenを1回使用。主人公・男性村人・女性村人のAtlasを画風と体格の参照とし、帽子なしの栗色短髪、錆橙の上着、紺の膝丈ズボン、短い手足の少年を生成しました。原画1774×887pxと実送信英語・日本語訳を保持しています。

全8体共通の等方縮尺 `min(22/344,18/173)=22/344`、floor、32pxセル中央・下端30へ配置。原画のalpha200以上を全て保持した切出しを検査。正面の原画上下段は接地足に合わせて順を交換しました。顔と服の色面が縮小で潰れたため32px側で補正し、頭・胴中央を固定、正面/背面の位相1の脚を位相0から反転、背面位相0の上がった靴の下端を整理しました。全393画素のbefore/afterと理由を [補正記録](../assets/characters/child-generated-r001/evidence/pixel-corrections.json) に保存しています。

32px完成稿からBOX16pxを派生。共通16色以内（実使用14色）、二値alpha、透明RGB0、ディザーなし。許容領域[6,8,26,30)/[3,4,13,15)、最大高さ22/11px、足元(16,30)/(8,15)。既存8人物の同方向より背が低く、全員と接地位置が揃うことを全16枚で検査しました。16pxでは顔の細部は簡略化されますが、頭と短い体、橙色の服、4方向と踏み替えを確認できます。

## 検証と再現

487基準入力をGit blobとSHA256で照合。499依存、103出力のバイト一致再現、全16PNG/Atlas切出し、体格と共通足元、全99 tilesetの意味往復、全sample、Node80時間境界、関連Node30件と静的検査が成功しました。実catalog100件は受理、101件の追加fixtureは拒否され、上限を変更していません。

mageの専用検証はcatalog98件固定から追加を許容する検査へ修正しました。既存96件の一致とmage自身のManifest/再生検査を維持し、現行catalog全件を検査します。mage103出力の再現も成功しています。

[PR #105](https://github.com/TomTomYoung/DQ1Editor/pull/105) の完全checkoutで、全体Node149件・ブラウザ18件、mage専用検証、子供専用の全16PNG保存/編集書出し・全方向再生・80時間境界・比較40条件が成功しました。ページ例外・HTTP失敗は0。ブラウザ画面9枚と [CI記録](../assets/characters/child-generated-r001/evidence/ci-validation.json) を保存しました。証跡採取headは `91d8ee50f68769c9e89bdbf875af94167c14efe6`、証跡と文書を追加した最新headの結果はPR本文を参照します。

```bash
python assets/characters/child-generated-r001/scripts/reproduce.py
python assets/characters/child-generated-r001/scripts/verify_pixels.py
node assets/characters/child-generated-r001/scripts/verify_manifest.mjs
node assets/characters/child-generated-r001/scripts/verify_browser.cjs
```

Python/Pillow12.3.0/NumPy2.3.5、Playwright1.57.0、sandbox有効のChromiumを使用。5地域比較は透過表示の検証で、会話・移動AI・通行・遮蔽の実装ではありません。

次は10.57、登録上限・一覧操作・読込方式の設計です。
