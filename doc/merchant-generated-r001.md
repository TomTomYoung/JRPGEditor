# 商人4方向歩行 r001

更新日: 2026-10-06 (JST)

PR #62マージ後のmaster `838dfc5001961239e54aa43934e79a7f9ef463ec` を基準に、merchantの4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。全素材は `candidate`、`user_approved: false`、素材管理は46コレクションです。

## 原画と変換

保存先は `assets/characters/merchant-generated-r001/` です。[英語プロンプトと日本語訳](../assets/characters/merchant-generated-r001/source/prompts.md)、[原画SHA256・切出し・変換条件](../assets/characters/merchant-generated-r001/source/conversion.json)、[全16PNGの出典とID](../assets/characters/merchant-generated-r001/id-mapping.json) を保存しました。

組込み画像生成を1回使用し、4列×2行の同一人物シートから8コマを切り出しました。モデル識別子は非公開です。黄土色の丸い帽子、深緑の膝丈上着、生成りの襟元、茶革のベルトとズボン、暗い革靴で、主人公・村人・兵士と区別する商人候補です。小さな革袋を人物の左腰に固定しています。原画では正面の画面右・背面の画面左・左向きの手前に見え、右向きでは体の奥に隠れる関係を両位相で確認しました。両手は空で歩行に合わせて動きます。

原画アルファ200以上を採用し、各切出しを縦横比を保って高さ28pxへBOX縮小、アルファ128以上を不透明とし、共通16色へ減色しました。透明画素のRGBAはすべて0です。32pxの足元基準はセル内 `(16,30)`、16pxでは `(8,15)` です。最下端の人物画素は32pxでy29、16pxでy14となり、主人公・村人・兵士と同じ基準です。革袋を含む全コマが1セル内に収まり、外周の透明余白を保っています。

方向ごとに位相1の上部11行を位相0と共通化し、帽子と頭部の微妙な揺れを抑えました。[補正前後の画素記録](../assets/characters/merchant-generated-r001/evidence/pixel-validation.json) と補正前PNGを保持しています。16pxは完成32pxのBOX縮小・同じ16色への減色で、専用の描き直しはありません。

```text
0,1  merchant_down_0 / merchant_down_1
2,3  merchant_left_0 / merchant_left_1
4,5  merchant_right_0 / merchant_right_1
6,7  merchant_up_0 / merchant_up_1
```

productionのroleとarchetypeはともに `merchant` です。各方向180ms×2コマ、360ms周期の4ループです。既存チップ編集画面との互換性のためManifestはtileset形式ですが、画像は1セル内の透過人物です。地形へ焼き込まず独立RGBAとして配置します。

## 既存人物・地域との比較

[32px人物比較](../assets/characters/merchant-generated-r001/evidence/roster-32.gif) と [16px人物比較](../assets/characters/merchant-generated-r001/evidence/roster-16.gif) は上段から主人公・村人・兵士・商人です。4方向と2位相を同時表示し、共通の足元と寸法で服色・輪郭を比較しました。16pxでは黄土色の帽子と深緑の上着が主要な識別要素です。革袋は腰の茶色い画素へ簡略化され、口ひげ・指・バックルなどの細部は省略されます。袋の形だけで商人と判別する設計にはしていません。

[32px地域比較](../assets/characters/merchant-generated-r001/evidence/context-comparison-32.gif) と [16px地域比較](../assets/characters/merchant-generated-r001/evidence/context-comparison-16.gif) はフィールド・町・室内・城内・ダンジョンの5地域です。各方向の4人組は左から商人・主人公・村人・兵士です。町・室内・城内・ダンジョンの開扉前には上向き商人を配置し、城内・ダンジョンの2×2階段と人物の大きさも比較しました。参照した地形・既存人物PNGのSHA256を変換条件に記録し、元素材は保持しています。

この合成は表示上の実寸比較です。扉の通過判定、階段遷移、壁による遮蔽を保証するものではありません。移動AI、移動速度、会話、売買サービス、正式採用は後続です。

[32px歩行](../assets/characters/merchant-generated-r001/evidence/walk-32.gif) と [16px歩行](../assets/characters/merchant-generated-r001/evidence/walk-16.gif) も保存しています。歩行は各方向2コマの簡略表現で、多コマの滑らかな移動動作ではありません。

## 検証

原画と参照素材から90生成ファイルを再現し、PNG全画素・JSON・GIF全フレームと時間を比較しました。両寸法の8フレーム、16色以内、二値アルファ、透明RGB、足元・余白・頭部固定を検証しています。位相差は32pxで111〜140画素、16pxで25〜39画素あり、全方向の下半身にも差が残ります。

[Manifest検証](../assets/characters/merchant-generated-r001/evidence/manifest-validation.json) で往復変換、代表4件・全8件、4ループの切替境界80件を確認しました。

実HTTPとChromiumで全16PNGの保存画素・透過、選択と反復Canvas、4方向×2位相の手動表示、配置見本の時間再生、編集画面への各8枚・4定義の受渡しと全方向の2コマ再生を確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0pxです。[ブラウザー検証](../assets/characters/merchant-generated-r001/evidence/browser-validation.json) と日本語表示の画面画像を保存しています。

ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRへ記録します。主人公バッチの透過配置の残像修正・回帰テストを継承しています。

```sh
python assets/characters/merchant-generated-r001/scripts/reproduce.py
node assets/characters/merchant-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/characters/merchant-generated-r001/scripts/verify_browser.cjs
```

再現はPillow・NumPyを使用し、既定は読取検証です。`--output` はバッチ外の新規ディレクトリへ書き出し、画像生成を再呼出ししません。画面検証にはPlaywright・Chromium・日本語フォントが必要です。

最小NPC4系統中、村人・兵士・商人の3系統がcandidate制作済みです。残る僧侶・治療役は8歩行枠、主人公を含む最小40枠のうち32枠が揃いました。次は [僧侶・治療役の歩行8フレーム](./asset-production-plan.md#1014-次バッチ-僧侶治療役の歩行8フレーム) です。
