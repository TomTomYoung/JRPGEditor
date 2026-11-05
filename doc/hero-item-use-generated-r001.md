# 主人公の道具使用4方向（10.63）

素材管理で「主人公4方向道具使用」を検索すると、32px原稿と16px派生の2セットが開きます。ID 0・1・2・3がそれぞれ下・左・右・上に対応します。どの向きも1コマで、同じ向きの待機に挟んで使います。2セットとも `candidate` です。

![32pxの待機・道具使用・待機](../assets/characters/hero-item-use-generated-r001/evidence/idle-use-32.png)
![16pxの待機・道具使用・待機](../assets/characters/hero-item-use-generated-r001/evidence/idle-use-16.png)

上段と下段が既存の待機、中段が道具使用、最下段が道具使用の原寸です。正面は胸元の左右に手が見えます。横向きは顔と同じ側に手が出ます。背面では手が胴の向こうに隠れ、曲げた両肘が左右に張り出します。[32pxの切り替え](../assets/characters/hero-item-use-generated-r001/evidence/transition-32.gif)・[16pxの切り替え](../assets/characters/hero-item-use-generated-r001/evidence/transition-16.gif)の800ms待機・450ms使用は比較見本の表示時間です。

[生成原画と英日プロンプト](../assets/characters/hero-item-use-generated-r001/source/prompts.md)に、参照した待機原画もリンクしました。原画を歩行と同じ16色に減色し、32px待機の上から数えて12～20行目だけを差し替えました。腰に残る布の色と指先を32px上で補正してから、完成32pxを2×2の面積平均で縮小し、再度減色して16pxにしました。[変換設定](../assets/characters/hero-item-use-generated-r001/source/conversion.json)には参照元のハッシュ、各方向の切り出し座標、補正した各画素の変更前後を保存しています。

両寸法で同じ向きの待機とRGBAを比較し、頭と足の位置、胸元の手の位置、背面の肘を検査しています。足元アンカーは32pxで (16,30)、16pxで (8,15) です。16pxでも正面の両手は胸元の別々の画素 (6,6) と (9,6) に残ります。座標は左上原点の0始まりです。[各方向の差分範囲と原稿ハッシュ](../assets/characters/hero-item-use-generated-r001/evidence/pixels.json)を保存しました。

Pillow 13.0.0で以下を実行すると、両寸法のPNG・Atlas・Manifest・配置見本・比較画像・切り替えGIFなど21出力が保存内容と一致するか検証できます。ブラウザ試験は素材管理のPNG保存とチップ編集画面からの書き出しの両方について、8枚すべてを原稿RGBAと照合します。

```bash
python assets/characters/hero-item-use-generated-r001/build.py --check
```

ゲーム側へ接続するときは、使用確定後だけ身振りを表示し、キャンセル時は待機に戻します。品目別アイコンは品目が確定した場合に別素材として重ねます。道具の消費、回復と効果表示の条件は[動作の範囲定義](./hero-actions-scope-r001.md)に従う後続のゲーム実装です。
