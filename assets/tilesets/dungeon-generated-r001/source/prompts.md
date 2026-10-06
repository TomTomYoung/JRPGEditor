# ダンジョン素材の生成プロンプト

組込み画像生成による新規原画は床と壁の2枚です。壁の応答は中断されましたが、保存済みの生成画像を回収し、内容を目視確認して使用しました。生成日: 2026-10-06 (JST)。

## dungeon-floor

```text
Use case: stylized-concept. Asset type: a square terrain source for a classic top-down dungeon RPG, later reduced to 32 by 32 and 16 by 16 pixels. Draw a full-bleed orthographic overhead view of a worn underground stone floor. Arrange four broad irregular slate flagstones in a loose two-by-two pattern, with slightly chipped straight edges, dark narrow joints and one large readable fracture in a stone. Keep the stone surfaces broad and quiet, with flat two-to-three-level shading and solid slightly realistic material shapes. Use dark blue-gray, muted slate gray and restrained cool gray highlights. The floor fills all four edges at a consistent scale. Light comes from the upper left. Keep the image axes parallel to the tile grid and make adjacent edges suitable for repeated placement.
```

古典的な見下ろし型ダンジョンRPG用の正方形の床原画を描け。後で32px・16pxへ縮小する。真上から見た正投影で、地下の古い石床を画面いっぱいに配置。大きな不揃いの板石4枚をおおむね2×2に組み、軽く欠けた直線的な縁、細く暗い目地、1枚に大きく読みやすい亀裂を入れる。石の面は広く静かに保ち、フラットな2〜3段階の陰影と、やや実物寄りの堅い材質感にする。暗い青灰色・落ち着いた石板色・控えめな冷灰色の明部。四辺まで同じ縮尺で床を満たし、光は左上から。画像の軸をタイル格子に揃え、反復配置に適した端にする。

## dungeon-wall

```text
Use case: stylized-concept. Asset type: a square masonry texture source for classic top-down dungeon wall tiles, later reduced to a 32-pixel grid. Draw the entire canvas as a close orthographic front view of old subterranean masonry. Three staggered rows of broad roughly cut blue-gray stone blocks fill the square edge to edge. Give each block a large flat upper face, one restrained lower shadow band and a clearly defined dark mortar joint. A few broad chips soften the stone corners. Use flat two-to-three-level shading, slightly realistic weight and large quiet shapes that remain legible at 16 pixels. The palette is cool slate gray, desaturated steel blue, deep charcoal mortar and pale gray edge highlights. Lighting comes from the upper left; all horizontal courses remain level.
```

古典的な見下ろし型ダンジョンの壁チップ用に、正方形の石積み原画を描け。後で32px格子へ縮小する。地下の古い石壁を正面から正投影で大きく見せ、幅のある粗い青灰色の切石を3段、目地をずらして四辺まで敷き詰める。各石には広く平らな明部、控えめな下部の影、明瞭で暗い目地を設ける。石の角には大きな欠けを少数入れる。フラットな2〜3段階の陰影、やや実物寄りの重量感、16pxでも判読できる大きく静かな形。冷たい石板灰色・くすんだ青灰色・深い墨色の目地・淡灰色の縁。光は左上から、横の石段は水平に揃える。

## 再利用原画

扉2枚は[室内r001](../../interior-generated-r001/source/prompts.md)、階段2枚は[城内r001](../../castle-generated-r001/source/prompts.md)、結界は[英語](../../overworld-generated-r001/source/prompts/barrier.en.txt)と[日本語訳](../../overworld-generated-r001/source/prompts/barrier.ja.txt)を参照します。全原画のパスとSHA256を[conversion.json](conversion.json)に保存しています。
