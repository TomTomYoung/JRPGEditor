# 主人公4方向歩行 r001

更新日: 2026-10-06 (JST)

PR #59マージ後のmaster `61b7e07b1b4dd6dbd23185f44bcdd97bb8f7a966` を基準に、主人公4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。全素材は `candidate`、`user_approved: false` です。素材管理は独立2コレクションを追加して40コレクションです。

## 原画と変換

保存先は `assets/characters/hero-generated-r001/` です。[英語プロンプトと日本語訳](../assets/characters/hero-generated-r001/source/prompts.md)、[原画SHA256・切出し・変換条件](../assets/characters/hero-generated-r001/source/conversion.json)、[全16PNGの出典とID](../assets/characters/hero-generated-r001/id-mapping.json) を保存しています。

組込み画像生成で4列×2行の原画シートを作り、正面の2コマが同じ脚を前に出していたため、左下セルを逆位相にする修正生成を行いました。初回と修正版の2原画、両方の英日プロンプトを保持しています。モデル識別子は非公開です。8コマは同じ原画シートの切出しで、8回の独立生成ではありません。

栗色の短髪、青い長袖チュニック、赤茶色の首巻き、ベルト、濃紺のズボン、茶色のブーツで統一した人物候補です。原画のアルファ200以上を採用し、各切出しを縦横比を保って高さ28pxへBOX縮小、アルファ128以上を不透明とし、共通16色へ減色しました。透明画素はRGBAすべて0にしています。

32pxの足元基準はセル内 `(16,30)`、16pxでは `(8,15)` です。32pxは最下端の人物画素がy29、16pxはy14です。フレームごとの髪・顔の微妙な揺れを抑えるため、方向ごとに位相1の上部11行を位相0と共通化しました。[補正前後の画素記録](../assets/characters/hero-generated-r001/evidence/pixel-validation.json) と補正前PNGを保持しています。16pxは完成32pxのBOX縮小・同パレットへの減色で、16px専用の描き直しはしていません。

```text
0,1  hero_down_0 / hero_down_1
2,3  hero_left_0 / hero_left_1
4,5  hero_right_0 / hero_right_1
6,7  hero_up_0 / hero_up_1
```

各方向180ms×2コマ、360ms周期のループです。Manifestは既存のチップ編集画面との互換性のためtileset形式ですが、画像は透過人物です。地形へ焼き込まず、人物を独立した1セルのRGBAとして扱います。表示用アニメーション定義であり、人物操作・移動速度・衝突・地形の前後関係を実装したものではありません。

## 実寸比較

[32px比較](../assets/characters/hero-generated-r001/evidence/context-comparison-32.gif) と [16px比較](../assets/characters/hero-generated-r001/evidence/context-comparison-16.gif) に、フィールド・町・室内・城内・ダンジョンの床へ実寸で重ねた2位相を保存しました。各地域の素材自体は変更していません。町・室内・城内・ダンジョンでは開扉前の上向き、城内とダンジョンでは2×2階段上の人物も比較しています。使用した地形PNGとManifestのハッシュを変換条件に記録しています。

人物は1セル内に収まり、扉の幅・上下階段の大きさとの比較を目視しました。これは配置検討用の合成で、扉を通過できることや階段移動を保証するものではありません。16pxでは目や留め具などの細部が省略され、服色・向き・腕と脚の差が主要な識別要素になります。

[32px歩行](../assets/characters/hero-generated-r001/evidence/walk-32.gif) と [16px歩行](../assets/characters/hero-generated-r001/evidence/walk-16.gif) は4方向の同時比較です。左右の歩行は二つの支持脚ポーズで、2コマの簡略表現です。

## 検証と表示修正

原画から84生成ファイルを再現し、PNGの全画素・JSON・GIFの全フレームと時間を比較しました。両寸法で8フレーム、16色以内、0/255の二値アルファ、透明RGBの0化、足元位置、上部の固定を検証しました。32pxの位相差は方向ごとに89〜101画素、16pxは22〜26画素で、全方向で下半身にも差があります。

Manifest検証・往復変換、代表4件・全8件、4アニメーションの切替境界80件が通っています。[Manifest検証](../assets/characters/hero-generated-r001/evidence/manifest-validation.json) に記録しました。

実HTTPとChromiumで全16PNGのダウンロード画素・透過、選択と反復Canvas、4方向×2位相の手動表示、配置見本の時間再生、編集画面への各8枚・4定義の受渡しと全4方向の2コマ再生を確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0pxです。[ブラウザー検証](../assets/characters/hero-generated-r001/evidence/browser-validation.json) と画面画像を保存しています。

透過人物の導入時、配置見本Canvasに前フレームが残る不具合を再現しました。`src/asset-library-browser.mjs` の配置描画前にCanvas全体を消去する処理を追加しました。以前の不透明な地形では表面化しなかった問題です。`test/asset-library-browser.py` に両寸法の連続再生中の全画素照合を加え、再発を検出します。バッチ専用ブラウザー検証も修正前は配置の画素不一致で失敗し、修正後は成功しました。

ローカルNode非monster範囲111件と静的検査は成功しています。ローカルにはPython版Playwrightがないため、追加したPython回帰テストを含む全体試験はGitHub CIで確認し、結果をPRに記録します。バッチ専用の実ブラウザー試験はNode版Playwrightで実施しています。

```sh
python assets/characters/hero-generated-r001/scripts/reproduce.py
node assets/characters/hero-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/characters/hero-generated-r001/scripts/verify_browser.cjs
```

再現はPillow・NumPyを使用し、既定は読取検証です。`--output` はバッチ外の新規ディレクトリへ書き出します。生成の再呼出しはしません。

主人公の待機専用・攻撃・被弾、NPC4系統、イベント物体、操作とgameplayへの組込み、正式採用は後続です。次は [村人の歩行8フレーム](./asset-production-plan.md#1011-次バッチ-村人の歩行8フレーム) です。
