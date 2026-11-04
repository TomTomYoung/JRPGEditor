# 姫の正面静止原稿（10.60）

姫の正面1コマを、32px原稿と16px派生の2件で候補登録しました。素材管理で「姫」を検索すると両サイズが開きます。

![城内の32px配置](../assets/characters/princess-generated-r001/evidence/castle-32.png) ![城内の16px配置](../assets/characters/princess-generated-r001/evidence/castle-16.png)

左から王・姫・女性村人です。隣り合う3セルで、王の広い肩と赤いマント、姫の小さなティアラと青緑の裾、村人の茶色い服を見比べられます。[絨毯上の32px見本](../assets/characters/princess-generated-r001/evidence/carpet-32.png)と[16px見本](../assets/characters/princess-generated-r001/evidence/carpet-16.png)もあります。

[透過原画と英日プロンプト](../assets/characters/princess-generated-r001/source/prompts.md)を保存しました。原画を縦横同じ比率で縮小し、32px側でティアラ、両目、袖、裾、靴の146画素を補正しました。完成した32pxを2×2の面積平均で縮小して16pxを派生させました。[変換設定と補正前後の画素](../assets/characters/princess-generated-r001/source/conversion.json)で再現できます。

不透明色は32px版が16色、16px版が15色です。透明度は2値で、足元の基準はそれぞれ (16,30)、(8,15)、可視範囲は [8,2,23,30)、[4,1,12,15) です。両方ともID 0の静止タイルで、登録状態は `candidate`、`user_approved: false` です。

リポジトリのルートで以下を実行すると、保持した原画からPNG・Atlas・Manifest・配置見本など15出力を再生成し、保存ファイルと比較できます。王にも同じ変換・梱包処理を使い、既存の王の15出力をバイト単位で照合できます。制作時のPillowは13.0.0です。

```bash
python assets/characters/princess-generated-r001/build.py --check
python assets/characters/king-generated-r001/build.py --check
```

[画素ハッシュ](../assets/characters/princess-generated-r001/evidence/pixels.json)は、素材管理から保存したPNGと編集画面から書き出したPNGの比較にも使います。カタログは102件から104件に増えました。静止NPC5役は専用2役・共用3役の候補が揃い、素材の次工程は主人公の特殊動作の範囲確認です。
