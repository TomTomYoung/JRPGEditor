# 篝火 r001 原画プロンプト

方式: 組込み image_gen / 透明背景 / 新規原画1回 / 参照画像なし

## English (submitted verbatim)

Use case: stylized-concept. Asset type: four-frame looping RPG brazier sprite sheet for a top-down tile editor. Create ONE square RGBA image on a genuinely transparent background, showing exactly four frames of the SAME compact freestanding iron bowl brazier in a perfectly even 2 by 2 grid, reading left-to-right then top-to-bottom. Each frame occupies an identical square cell with generous transparent margin. The brazier has a wide dark iron bowl, warm glowing coals inside, a short sturdy central pedestal and two short feet. View from slightly above, nearly frontal, suitable for classic top-down Japanese RPG maps. It is a small ground prop, not a tall torch. Flat crisp simplified pixel-art-inspired forms, dark outline, few solid color clusters; designed to downsample to a 28 by 28 silhouette inside a 32 by 32 tile and remain legible at 16 by 16. Four clearly different flame silhouettes in a smooth 600ms loop: left curl, taller central fork, right curl, lower double fork. Bowl rim is at about 57 percent down each cell; flame stays above it. Keep the exact same bowl, pedestal, feet, horizontal center, scale, baseline and view in all four frames; only fire above the rim changes. Use orange/red/gold flames with pale yellow cores (#852a16 #c34812 #ef7115 #ffa72b #ffd54d #fff0ac), dark cool gray iron (#17191c #303238 #50545b #777979 #a3a39a), limited brown coal accents. No smoke, no detached sparks, no halo or floor shadow, no ground, no labels, no grid lines, no border, no text or watermark. Background must be transparent, not a checkerboard drawing. Keep the entire object within each cell, and all four frames equally spaced.

## 日本語訳

上から少し見下ろすRPG用の器付き篝火。同じ器・台座・脚を持つ4コマを正方形の2×2に配置し、炎だけを左巻き・中央の高い二股・右巻き・低い二股へ変える。32px内の28pxへ縮小し、16pxでも形が読める、輪郭と少数の色面で構成する。暗い灰色の鉄器と赤・橙・金・淡黄色の炎。器の縁はセル高さ約57%。全コマの位置・縮尺・基線・視点を一致させる。透過余白を確保し、煙・飛び火・光輪・地面・影・文字・罫線・透かしは描かない。

## 後処理

原画を4区画で切り出し、32pxへ縮小・16色へ減色。器と支持部はf0から共通化し、変更座標を保存。16pxは完成した32px原稿から派生する。再生成に画像生成APIは不要。
