# 王の正面静止原稿（10.59）

城の玉座前で南を向いて立つ王を、人物素材の候補に追加しました。素材管理で「王・正面静止」を検索すると、32px原稿と16px派生を選べます。どちらもタイルID 0、1コマです。

![32pxの石床配置](../assets/characters/king-generated-r001/evidence/castle-32.png) ![16pxの石床配置](../assets/characters/king-generated-r001/evidence/castle-16.png)

左に兵士、中央に王、右に老人を置きました。王のすぐ北に2×2の玉座、南に空いた1セルがあります。[32pxでの絨毯上の比較](../assets/characters/king-generated-r001/evidence/carpet-32.png)と[16pxでの比較](../assets/characters/king-generated-r001/evidence/carpet-16.png)も用意しています。

生成原画は1点です。透過を使って人物を切り出し、縦横比を保って32pxセルに配置しました。最初の縮小で王冠の谷と目が潰れたため、32px側の233画素を補正しました。完成原稿から面積平均で16pxを作り、同じパレットに量子化しました。両サイズで3つの冠先と赤い肩が残ります。足元のアンカーは (16,30) と (8,15)、実際の可視範囲は [8,2,24,30) と [4,1,12,15) です。使用色はそれぞれ16色と14色で、アルファは透明・不透明の2値です。

[生成原画と英日プロンプト](../assets/characters/king-generated-r001/source/prompts.md)・[パレット、変換条件、233画素の補正前後](../assets/characters/king-generated-r001/source/conversion.json)・[画素ハッシュ](../assets/characters/king-generated-r001/evidence/pixels.json)を保存しました。リポジトリのルートで次を実行すると、原画から2サイズのPNG・Atlas・Manifest・sample・配置見本を再生成し、15出力を保存ファイルとバイト単位で照合します。制作環境はPillow 13.0.0です。

```bash
python assets/characters/king-generated-r001/build.py --check
```

カタログは既存100件に `king-generated-r001-32` と `king-generated-r001-16` を加えた102件です。どちらも `candidate`、`user_approved: false` です。実画面の試験では、それぞれ素材管理の保存PNGとチップ編集画面から再出力したPNGを復号し、元原稿とRGBAが一致するかを確認します。次は10.60の姫です。
