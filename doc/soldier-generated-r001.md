# 兵士4方向歩行 r001

更新日: 2026-10-06 (JST)

PR #61マージ後のmaster `3b4354e9117b9cdcaa491a3507d43b3bd3012020` を基準に、soldier_guardの4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。全素材は `candidate`、`user_approved: false`、素材管理は44コレクションです。

## 原画と変換

保存先は `assets/characters/soldier-generated-r001/` です。[英語プロンプトと日本語訳](../assets/characters/soldier-generated-r001/source/prompts.md)、[原画SHA256・切出し・変換条件](../assets/characters/soldier-generated-r001/source/conversion.json)、[全16PNGの出典とID](../assets/characters/soldier-generated-r001/id-mapping.json) を保存しました。

組込み画像生成を1回使用し、4列×2行の同一人物シートから8コマを切り出しました。モデル識別子は非公開です。鋼色の兜・胸当て・前腕当て、赤い長袖服、濃灰色のズボン、暗色のブーツで、主人公・村人と区別する兵士候補です。手は軽く握った歩行姿勢です。武器を振る動作や盾を構える動作は今回の歩行枠に含めていません。

原画アルファ200以上を採用し、各切出しを縦横比を保って高さ28pxへBOX縮小、アルファ128以上を不透明とし、共通16色へ減色しました。透明画素のRGBAはすべて0です。32pxの足元基準はセル内 `(16,30)`、16pxでは `(8,15)` です。最下端の人物画素は32pxでy29、16pxでy14となり、主人公・村人と同じ基準です。装備を含む全コマが1セル内に収まり、外周の透明余白を保っています。

方向ごとに位相1の上部11行を位相0と共通化し、兜と頭部の微妙な揺れを抑えました。[補正前後の画素記録](../assets/characters/soldier-generated-r001/evidence/pixel-validation.json) と補正前PNGを保持しています。16pxは完成32pxのBOX縮小・同じ16色への減色で、専用の描き直しはありません。

```text
0,1  soldier_down_0 / soldier_down_1
2,3  soldier_left_0 / soldier_left_1
4,5  soldier_right_0 / soldier_right_1
6,7  soldier_up_0 / soldier_up_1
```

productionのroleとarchetypeはともに `soldier_guard` です。各方向180ms×2コマ、360ms周期の4ループです。既存チップ編集画面との互換性のためManifestはtileset形式ですが、画像は1セル内の透過人物です。地形へ焼き込まず独立RGBAとして配置します。

## 既存人物・地域との比較

[32px人物比較](../assets/characters/soldier-generated-r001/evidence/roster-32.gif) と [16px人物比較](../assets/characters/soldier-generated-r001/evidence/roster-16.gif) は上段から主人公・村人・兵士です。4方向と2位相を同時表示し、共通の足元と寸法で服色・輪郭を比較しました。16pxでは銀色の兜と胸、赤い胴が主要な識別要素で、顔・防具の細部・暗い靴の材質差は省略されます。

[32px地域比較](../assets/characters/soldier-generated-r001/evidence/context-comparison-32.gif) と [16px地域比較](../assets/characters/soldier-generated-r001/evidence/context-comparison-16.gif) はフィールド・町・室内・城内・ダンジョンの5地域です。各方向の3人組は左から兵士・主人公・村人です。町・室内・城内・ダンジョンの開扉前には上向き兵士を配置し、城内・ダンジョンの2×2階段と人物の大きさも比較しました。参照した地形・既存人物PNGのSHA256を変換条件に記録し、元素材は保持しています。

この合成は表示上の実寸比較です。扉の通過判定、階段遷移、壁による遮蔽を保証するものではありません。巡回AI、移動速度、会話、通行制御、戦闘、正式採用は後続です。

[32px歩行](../assets/characters/soldier-generated-r001/evidence/walk-32.gif) と [16px歩行](../assets/characters/soldier-generated-r001/evidence/walk-16.gif) も保存しています。歩行は各方向2コマの簡略表現で、多コマの滑らかな巡回動作ではありません。

## 検証

原画と参照素材から90生成ファイルを再現し、PNG全画素・JSON・GIF全フレームと時間を比較しました。両寸法の8フレーム、16色以内、二値アルファ、透明RGB、足元・余白・頭部固定を検証しています。位相差は32pxで116〜158画素、16pxで33〜43画素あり、全方向の下半身にも差が残ります。

[Manifest検証](../assets/characters/soldier-generated-r001/evidence/manifest-validation.json) で往復変換、代表4件・全8件、4ループの切替境界80件を確認しました。

実HTTPとChromiumで全16PNGの保存画素・透過、選択と反復Canvas、4方向×2位相の手動表示、配置見本の時間再生、編集画面への各8枚・4定義の受渡しと全方向の2コマ再生を確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0pxです。[ブラウザー検証](../assets/characters/soldier-generated-r001/evidence/browser-validation.json) と日本語表示の画面画像を保存しています。

ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRへ記録します。主人公バッチの透過配置の残像修正・回帰テストを継承しています。

```sh
python assets/characters/soldier-generated-r001/scripts/reproduce.py
node assets/characters/soldier-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/characters/soldier-generated-r001/scripts/verify_browser.cjs
```

再現はPillow・NumPyを使用し、既定は読取検証です。`--output` はバッチ外の新規ディレクトリへ書き出し、画像生成を再呼出ししません。画面検証にはPlaywright・Chromium・日本語フォントが必要です。

最小NPC4系統中、村人・兵士の2系統がcandidate制作済みです。残る商人・僧侶は16歩行枠、主人公を含む最小40枠のうち24枠が揃いました。次は [商人の歩行8フレーム](./asset-production-plan.md#1013-次バッチ-商人の歩行8フレーム) です。
