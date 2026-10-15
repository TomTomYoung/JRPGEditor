# 魔術師mageの4方向歩行 r001

2026-10-15。制作計画10.54。基準は仕様PR #103反映後のmaster `c5059c85e0be1adda820ccdfcf89c73cd54e330f` です。

[魔術師mageの4方向歩行r001](./mage-generated-r001.md)を制作しました。青紫のつば付き尖り帽子と膝丈ローブ、ひげ・持物なし。32px原稿8枚と完成32pxからの16px派生8枚、計16PNGのcandidateです。原画全2版・英日プロンプト・変換と全補正を保存し、既存96件を保持して素材管理98件になりました。次は制作計画10.55の子供NPCの制作範囲確認です。

[歩行・既存人物・5地域の比較画面](../assets/characters/mage-generated-r001/preview.html)で、原寸と4倍、2コマ、フィールド・町・室内・城・ダンジョンを切り替えられます。

## 制作物

- 保存先：`assets/characters/mage-generated-r001/`
- ID0/1 正面、2/3 左、4/5 右、6/7 背面。32px・16pxそれぞれ8枚。
- Atlasとsampleは4列×2行。4アニメーション、180ms×2、360msループ。autotileは0。
- `mage-generated-r001-32` / `mage-generated-r001-16` の2コレクションを追加。既存96件は一致、合計98件。
- candidate、`user_approved=false`。正式採用とゲームへの適用は未実施です。

## 原画からの変換

組込み画像生成を2回使用し、原画2版と英語原文・日本語訳を [生成記録](../assets/characters/mage-generated-r001/source/prompts.md) に保存しました。商人・僧侶・老人の32px Atlasを画風と体格の参照にしました。

修正生成後も下段左向きが右を向いていたため、変換時に左右反転しています。正面2コマは原画の位相順を入れ替えました。これは原画が全条件を満たしたという報告ではありません。頭・帽子・胴中央の位置合わせと、縮小後に接地足が中央へ混ざる正面・背面の脚を32px側で補正しました。全610画素のbefore/after RGBAと理由を [補正記録](../assets/characters/mage-generated-r001/evidence/pixel-corrections.json) に保存しています。

全8体で共通の等方縮尺 `min(28/404,24/209)=28/404` を使い、整数寸法はfloorです。コマごとの縦横変形はしません。足元は(16,30)/(8,15)、可視下端y29/y14。帽子を含めて[4,2,28,30)/[2,1,14,15)内へ配置します。共通16色のパレットで実使用13色、ディザーなし、二値alpha、透明RGB0。完成32pxからBOXで16pxを派生し、同じパレットへ減色します。

帽子と頭、胴中央は全方向の2コマで一致。腕・裾・脚に位相差があり、正面・背面の低い靴は左右交代します。16pxでも尖り帽子とつば、短いローブと両脚を確認しました。既存7人物と比べ、青紫の尖り帽子で区別できます。杖・魔法書・詠唱は今回の対象に含めません。

## 検証

ローカルで477依存（Git blob照合済みの基準463入力を含む）、103出力のバイト一致再現、全16PNG/Atlas切出し、寸法・共通パレット・alpha・歩行位相、全97 tilesetの意味往復、全sample、Nodeの80時間境界、関連テスト30件・静的検査を確認しました。

ローカルの全体テストは既存モンスター等の未取得ファイルで10件失敗し、ブラウザ実行ファイルも取得できませんでした。GitHubの完全checkoutではhead `cde31566ef0d89b2a4614c75b635912860ffe925` の全3workflowが成功しました。Node149件、ブラウザ統合18件、魔術師の全16PNG保存/編集書き出し、素材管理・編集画面の全方向再生、80時間境界、比較40条件、ページ/HTTPエラー0を確認。検証画像9枚とJSONをバッチ内へ保存しました。初回の専用検証はダウンロードしたheadless shellのsandbox起動で停止し、runner標準Chromeをsandbox有効で使用して解決しています。

- [Node149件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38755649538)
- [既存ブラウザ統合18件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38755650021)
- [魔術師専用の再現・画面検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38755649895)
- [検証JSON](../assets/characters/mage-generated-r001/evidence/ci-validation.json)・[画面検証JSON](../assets/characters/mage-generated-r001/evidence/browser-validation.json)

この後の証跡・文書追加commitのCIは [PR #104](https://github.com/TomTomYoung/DQ1Editor/pull/104) に記録します。

```bash
python assets/characters/mage-generated-r001/scripts/reproduce.py
python assets/characters/mage-generated-r001/scripts/verify_pixels.py
node assets/characters/mage-generated-r001/scripts/verify_manifest.mjs
node assets/characters/mage-generated-r001/scripts/verify_browser.cjs
```

PythonはPillow 12.3.0とNumPy 2.3.5、ブラウザはPlaywright/Chromiumです。ブラウザ検証はsandbox有効で実行します。既存地域との重なりは透過表示の確認で、通行・接触・遮蔽やNPC AIの実装ではありません。

次は10.55、子供NPCの制作範囲確認です。子供の2件追加でcatalog上限100件に達するため、以後の追加方法は別途設計します。
