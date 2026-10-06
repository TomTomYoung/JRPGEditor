# 村人4方向歩行 r001

更新日: 2026-10-06 (JST)

PR #60マージ後のmaster `fc56cd4719f599dbcc133ab017ca7ebe444a3b09` を基準に、村人4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。`villager` の最初の人物を `villager_male` へ割り当てています。汎用村人と男性村人を別々の必須枠として数えません。全素材は `candidate`、`user_approved: false`、素材管理は42コレクションです。

## 原画と変換

保存先は `assets/characters/villager-generated-r001/` です。[英語プロンプトと日本語訳](../assets/characters/villager-generated-r001/source/prompts.md)、[原画SHA256・切出し・変換条件](../assets/characters/villager-generated-r001/source/conversion.json)、[全16PNGの出典とID](../assets/characters/villager-generated-r001/id-mapping.json) を保存しました。

組込み画像生成で4列×2行の原画シートを作り、側面と後ろ姿の位相差が弱かったため、下段3体を修正生成しました。初回と修正版の2原画、両方の英日プロンプトを保持しています。モデル識別子は非公開です。8コマは1枚の採用原画からの切出しです。

丸い茶色の帽子、小さな口ひげ、緑のベスト、生成りの長袖シャツ、赤茶色のズボン、濃茶色の靴の成人男性です。青い服の主人公と区別できるよう、服色と肩幅・帽子の輪郭を変えています。側面は踏み出しと膝を上げる姿勢を組み合わせた簡略2コマで、滑らかな多コマ歩行ではありません。

原画アルファ200以上を採用し、各切出しを縦横比を保って高さ28pxへBOX縮小、アルファ128以上を不透明とし、共通16色へ減色しました。透明画素のRGBAはすべて0です。32pxの足元基準はセル内 `(16,30)`、16pxでは `(8,15)` です。32pxの最下端人物画素はy29、16pxはy14で、主人公と同じ基準です。

方向ごとの頭部の揺れを抑えるため、位相1の上部11行を位相0と共通化しました。[補正前後の画素記録](../assets/characters/villager-generated-r001/evidence/pixel-validation.json) と補正前PNGを保持しています。16pxは完成32pxをBOX縮小して同じ16色へ戻した派生です。

```text
0,1  villager_down_0 / villager_down_1
2,3  villager_left_0 / villager_left_1
4,5  villager_right_0 / villager_right_1
6,7  villager_up_0 / villager_up_1
```

各方向180ms×2コマ、360ms周期の4ループです。既存のチップ編集画面との互換性のためManifestはtileset形式ですが、画像は1セル内の透過人物です。地形へ焼き込まず独立したRGBAとして配置します。NPC移動AI・会話・サービス処理は実装していません。

## 主人公・地域との比較

[32px人物比較](../assets/characters/villager-generated-r001/evidence/hero-villager-32.gif) と [16px人物比較](../assets/characters/villager-generated-r001/evidence/hero-villager-16.gif) は上段が主人公、下段が村人です。両者の足元と寸法を揃え、4方向・2位相を同時表示しています。16pxでも村人の生成りの袖・緑の胴・帽子が識別要素になります。口ひげや衣装の細部は縮小で省略されます。

[32px地域比較](../assets/characters/villager-generated-r001/evidence/context-comparison-32.gif) と [16px地域比較](../assets/characters/villager-generated-r001/evidence/context-comparison-16.gif) はフィールド・町・室内・城内・ダンジョンの5地域です。各方向で左が村人、右が主人公の対です。町・室内・城内・ダンジョンの開扉前に村人を、城内・ダンジョンの2×2階段上に人物を配置しています。使用した地形と主人公PNGのSHA256を記録し、元素材は保持しています。

これは表示上の実寸比較です。扉の通過判定、階段遷移、地形による遮蔽を保証するものではありません。地形と人物を重ねる順序や移動速度は後続です。

[32px歩行](../assets/characters/villager-generated-r001/evidence/walk-32.gif) と [16px歩行](../assets/characters/villager-generated-r001/evidence/walk-16.gif) も保存しています。

## 検証

原画と参照素材から90生成ファイルを再現し、PNG全画素・JSON・GIF全フレームと時間を比較しました。両寸法の8フレーム、16色以内、二値アルファ、透明RGB、足元位置、頭部固定を検証しました。位相差は32pxで154〜202画素、16pxで41〜58画素あり、全方向の下半身にも差があります。

[Manifest検証](../assets/characters/villager-generated-r001/evidence/manifest-validation.json) で往復変換、代表4件・全8件、4ループの切替境界80件を確認しました。

実HTTPとChromiumで全16PNGの保存画素・透過、選択と反復Canvas、4方向×2位相の手動表示、配置見本の時間再生、編集画面への各8枚・4定義の受渡しと全方向の2コマ再生を確認しています。ページ例外・HTTPエラー0、390px幅の横はみ出し0pxです。[ブラウザー検証](../assets/characters/villager-generated-r001/evidence/browser-validation.json) と日本語表示の画面画像を保存しました。

ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CIの結果はPRへ記録します。主人公バッチで追加した透過配置の残像修正・回帰テストを継承しています。

```sh
python assets/characters/villager-generated-r001/scripts/reproduce.py
node assets/characters/villager-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/characters/villager-generated-r001/scripts/verify_browser.cjs
```

再現はPillow・NumPyを使用し、既定は読取検証です。`--output` はバッチ外の新規ディレクトリへ書き出します。生成を再呼出ししません。画面検証にはPlaywright・Chromium・日本語フォントが必要です。

最小NPC4系統のうち村人1系統がcandidate制作済みとなり、兵士・商人・僧侶の3系統24歩行枠が未制作です。主人公を含む最小40歩行枠のうち16枠が揃いました。別意匠の村人、NPC移動AI・会話・サービス、正式採用は後続です。次は [兵士の歩行8フレーム](./asset-production-plan.md#1012-次バッチ-兵士の歩行8フレーム) です。
