# 主人公の待機4方向（10.62）

マップで会話や操作待ちの間に使う、主人公の立ち姿の候補です。素材管理で「主人公4方向待機」を検索すると32px原稿と16px派生の2セットを開けます。各セットは下・左・右・上の順でID 0～3です。各方向は静止1コマで、ゲームの停止処理への割り当ては後続の実装です。

![32pxの歩行・待機比較](../assets/characters/hero-idle-generated-r001/evidence/walk-idle-32.png) ![16pxの歩行・待機比較](../assets/characters/hero-idle-generated-r001/evidence/walk-idle-16.png)

各列は同じ方向です。上段・下段は元の歩行2位相、中段は新規の待機姿勢です。原寸の待機も最下段に並べました。[32pxの切替見本](../assets/characters/hero-idle-generated-r001/evidence/transition-32.gif)と[16pxの切替見本](../assets/characters/hero-idle-generated-r001/evidence/transition-16.gif)は、歩行の位相0→待機→位相1→待機の順に繰り返します。待機の720msは比較用の表示時間です。

## 原稿と位置合わせ

既存の歩行位相0を4方向の参照画像に組み、両足を接地させた待機姿勢の原画を1回生成しました。[生成原画、参照画像、英日プロンプト](../assets/characters/hero-idle-generated-r001/source/prompts.md)を保存しています。

4方向を切り出し、既存の歩行と同じ28pxの人物高・16色パレット・足元の座標で32pxセルへ配置しました。頭部は歩行の両位相で共通の上11行をコピーして固定し、靴の83画素を32px側で補正しました。16pxは完成32pxを2×2面積平均で縮小し、元の主人公と同じRGB距離で減色した画像です。[方向別の切出し範囲と補正前後の全画素](../assets/characters/hero-idle-generated-r001/source/conversion.json)を記録しました。

- 全8枚で、足元のアンカーは32pxで (16,30)、16pxで (8,15) です。各コマの最下端の可視画素は歩行の両位相と同じ行にあります。32pxの上11行、16pxの上5行は両位相の画素と一致します。
- 正面と背面では靴底が二つに分かれます。16pxの最下端はx=6と8で、その間のx=7は透明です。横向きでは靴底が一続きになり、つま先がすねよりも顔の向きへ張り出します。
- ファイルは二値アルファ、透明部のRGBは0です。元PNGと各Atlasの切り出し、両サイズのManifestとsampleを検査します。[画素ハッシュ・靴底の座標](../assets/characters/hero-idle-generated-r001/evidence/pixels.json)も保存しました。

2セットとも `candidate`、`user_approved: false` です。既存104件に2件を追加して106件になりました。リポジトリのルートで次を実行すると、原画から21出力を再生成し、保存済みのファイルとバイト単位で照合します（制作環境はPillow 13.0.0）。

```bash
python assets/characters/hero-idle-generated-r001/build.py --check
```

実ブラウザの試験では、8枚すべてを素材管理から保存し、チップ編集画面からも書き出して元RGBAと照合します。次の10.63は、待機を開始・終了姿勢に共用する道具使用の4方向です。
