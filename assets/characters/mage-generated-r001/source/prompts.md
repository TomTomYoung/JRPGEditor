# 魔術師歩行・生成記録

組込み image_gen.imagegen を2回使用しました。初版と修正版を両方保存しています。参照は商人・僧侶・老人の32px Atlasで、画風と人物寸法の参考です。

- 初版：[英語](prompt-01-en.txt)・[日本語訳](prompt-01-ja.txt)・[原画](generated/mage-sheet-initial.png)
- 修正版：[英語](prompt-02-en.txt)・[日本語訳](prompt-02-ja.txt)・[変換に使用した原画](generated/mage-sheet.png)

初版では下段左向きが右を向き、背面の接地足が同じでした。修正生成で背面は改善しましたが、左向きと帽子の一致は解決しませんでした。そのため変換時に左向きf1を左右反転し、全方向の帽子・頭・胴中央をf0に揃えました。正面の原画2コマはIDと歩行位相の順に入れ替えています。縮小後の正面・背面の足が中央で混ざる箇所は32px側で補正し、16pxは完成32pxからのみ派生します。全画素補正は evidence/pixel-corrections.json に記録します。

生成条件・寸法・SHA256は [generation.json](generation.json)、切出し・共通等方縮尺・パレット・補正指示は [conversion.json](conversion.json) を参照してください。seedや出力寸法の指定機能は使用していません。
