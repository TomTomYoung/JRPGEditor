# 森林差分 原画プロンプト

組込みimage_genを1回使用。参照画像なし、不透明背景。

## English (exact)

Use case: stylized-concept. Asset type: one opaque forest terrain square for a retro top-down RPG map, intended to reduce to 32x32 and 16x16 pixels. Primary request: a sparse woodland variant with three separated broad rounded tree crowns, visible grassy clearings between trees, distinctly less dense than a continuous forest canopy. Flat top-down view; coarse pixel art, broad readable clusters, no tiny details. Muted palette: deep blue-green #202d36, dark green #33433f, shadow green #3e5945, grassy ground #568447, canopy highlight #7ca35b, restrained brown #6b604e. Full square image, trees confined inside central 80 percent, uninterrupted flat #568447 ground along every outer edge. Asymmetric organic distribution, coherent overhead light. No border, grid, text, labels, watermarks, perspective or transparency.

## 日本語訳

レトロな見下ろしRPGの森林地形を、不透明な正方形で制作。32px原稿・16px派生へ縮小する。広く丸い樹冠3つを分離し、樹間に草地を見せる疎林。粗いドット表現と大きな色面、真上視点。深い青緑、暗緑、草緑、葉の明色、控えめな茶色を使用。外周は草色#568447で連続させ、樹冠は中央80%内に置く。文字・枠・透視・透過なし。

## Conversion

全原画をBOX縮小して32pxへ。既存森林6色へのRGB最近色減色後、外周2pxを既存森林から固定。完成32pxをBOX縮小して16pxへ、同じ減色後外周1pxを既存森林から固定。形状描き足しなし。
