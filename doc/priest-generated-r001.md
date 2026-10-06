# 僧侶・治療役4方向歩行 r001

更新日: 2026-10-06 (JST)

PR #63マージ後のmaster `1c0131e68e10f8f7b5e2c992196561352037288a` を基準に、priest_healerの4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。全素材は `candidate`、`user_approved: false`、素材管理は48コレクションです。

## 原画と変換

保存先は `assets/characters/priest-generated-r001/` です。[英語プロンプトと日本語訳](../assets/characters/priest-generated-r001/source/prompts.md)、[原画SHA256・切出し・変換条件](../assets/characters/priest-generated-r001/source/conversion.json)、[全16PNGの出典とID](../assets/characters/priest-generated-r001/id-mapping.json) を保存しました。

組込み画像生成で新規シート1回と姿勢修正1回、合計2回を使用しました。モデル識別子は非公開です。初回の背面上下で同じ足が前に出ていたため、下段の背面の足を交替し、横向きの下段も腕・裾・足の姿勢を調整しました。初回と修正後の原画を両方保持し、修正後シートから全8コマを切り出しています。

短い灰色の髪、生成りの帽子と長衣、紫のストールと背面の肩布、黄土色の腰紐、茶のズボンと革靴を持つ人物です。裾をふくらはぎ下までとして、中央の割れと靴で歩行を表現します。原画上の小さな装飾は縮小時に簡略化されます。

原画アルファ200以上を採用し、各切出しを縦横比を保って高さ28pxへBOX縮小、アルファ128以上を不透明とし、共通16色へ減色しました。透明画素のRGBAはすべて0です。32pxの足元基準はセル内 `(16,30)`、16pxでは `(8,15)` です。最下端の人物画素は32pxでy29、16pxでy14となり、既存4人物と同じ基準です。全コマを1セル内に収め、外周の透明余白を保っています。

方向ごとに位相1の上部11行を位相0と共通化し、帽子と頭部の揺れを抑えました。[補正前後の画素記録](../assets/characters/priest-generated-r001/evidence/pixel-validation.json) と補正前PNGを保持しています。16pxは完成32pxのBOX縮小・同じ16色への減色で、専用の描き直しはありません。

```text
0,1  priest_down_0 / priest_down_1
2,3  priest_left_0 / priest_left_1
4,5  priest_right_0 / priest_right_1
6,7  priest_up_0 / priest_up_1
```

productionのroleとarchetypeはともに `priest_healer` です。各方向180ms×2コマ、360ms周期の4ループです。Manifestは既存編集画面との互換性のためtileset形式ですが、画像は地形と独立した1セル内の透過人物です。

## 既存人物・地域との比較

[32px人物比較](../assets/characters/priest-generated-r001/evidence/roster-32.gif) と [16px人物比較](../assets/characters/priest-generated-r001/evidence/roster-16.gif) は上段から主人公・村人・兵士・商人・僧侶です。4方向と2位相を同時表示し、共通の足元と寸法で服色・輪郭を比較しました。16pxでは明るい長衣と紫の肩・胸が主要な識別要素となり、顔・腰紐・刺繍の細部は省略されます。

[32px地域比較](../assets/characters/priest-generated-r001/evidence/context-comparison-32.gif) と [16px地域比較](../assets/characters/priest-generated-r001/evidence/context-comparison-16.gif) はフィールド・町・室内・城内・ダンジョンの5地域です。各方向の5人組は左から僧侶・主人公・村人・兵士・商人です。開扉前には上向き僧侶を配置し、城内・ダンジョンの2×2階段と人物の大きさも比較しました。参照地形・既存人物PNGのSHA256を変換条件に記録し、元素材は保持しています。

この合成は表示上の実寸比較です。扉の通過判定、階段遷移、壁による遮蔽の実装確認ではありません。移動AI、移動速度、会話、治療サービス、正式採用は後続です。

[32px歩行](../assets/characters/priest-generated-r001/evidence/walk-32.gif) と [16px歩行](../assets/characters/priest-generated-r001/evidence/walk-16.gif) も保存しています。歩行は各方向2コマの簡略表現です。

## 検証と最小人物構成

原画と参照素材から90生成ファイルを再現し、PNG全画素・JSON・GIF全フレームと時間を比較しました。両寸法の8フレーム、16色以内、二値アルファ、透明RGB、足元・余白・頭部固定を検証しています。位相差は32pxで109〜140画素、16pxで32〜40画素あり、全方向の下半身にも差が残ります。

[Manifest検証](../assets/characters/priest-generated-r001/evidence/manifest-validation.json) で往復変換、代表4件・全8件、4ループの切替境界80件を確認しました。

実HTTPとChromiumで全16PNGの保存画素・透過、選択と反復Canvas、4方向×2位相の手動表示、配置見本の時間再生、編集画面への各8枚・4定義の受渡しと全方向の2コマ再生を確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0pxです。[ブラウザー検証](../assets/characters/priest-generated-r001/evidence/browser-validation.json) と画面画像を保存しています。

[最小人物構成の充足検証](../assets/characters/priest-generated-r001/evidence/minimum-roster-validation.json) は、主人公とNPC4役の全10コレクションについてManifest・4方向ループ・実PNG寸法を確認します。32pxと16pxそれぞれで主人公8枠、NPC32枠、合計40歩行枠が揃っています。人物表示候補の充足であり、操作・会話・サービスやP0全体の完了を意味しません。

ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRへ記録します。

```sh
python assets/characters/priest-generated-r001/scripts/reproduce.py
node assets/characters/priest-generated-r001/scripts/verify_manifest.mjs
node assets/characters/priest-generated-r001/scripts/verify_minimum_roster.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/characters/priest-generated-r001/scripts/verify_browser.cjs
```

再現はPillow・NumPyを使用し、既定は読取検証です。`--output` はバッチ外の新規ディレクトリへ書き出し、画像生成を再呼出ししません。画面検証にはPlaywright・Chromium・日本語フォントが必要です。

次は [物体12用途の参照整理と不足4枠](./asset-production-plan.md#1015-次バッチ-物体12用途の参照整理と不足4枠) です。既存看板・扉・階段8用途を新作として二重計上せず、宝箱閉・開、転移マーカー、汎用イベント物体を補完します。
