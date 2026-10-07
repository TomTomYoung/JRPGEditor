# 木床差分 原画プロンプト

組込みimage_genで既存木床を参照する編集を1回使用。不透明背景。
参照: `source/reference-wood-floor-32.png`（既存32px木床をnearestで512pxへ拡大）。

## English (exact)

Use case: precise-object-edit. Edit this wood floor map tile into a new variation while preserving its plank layout. Reference/edit target: the supplied existing coarse 32x32 pixel-art wooden floor enlarged to 512px. Keep the broad horizontal plank seam at the middle, the upper plank end near the right edge, and lower plank end near the left edge. Keep the same muted brown/tan palette (#6b604e, #947b53, #c6a16a) and dark blue-gray joints (#202d36). Within the upper broad plank add ONE clearly readable dark brown oval wood knot, left of center, surrounded by simple curved grain; within the lower broad plank add TWO long irregular horizontal grain strokes, away from the margins. Make these features large enough to survive reduction to 16x16 pixels: the knot should occupy roughly 20 percent of tile width. Flat top-down opaque floor, no perspective, very coarse pixel clusters and restrained contrast. Preserve all outer edge colors and existing main joints as closely as possible. No objects, nails, text, labels, decorative border, transparency or fine noise.

## 日本語訳

既存の32×32ドット木床を512pxへ拡大した参照を編集し、板の配置を保った差分にする。中央の太い横継ぎ目、上段右端・下段左端の板端を保持。同じ茶・黄褐色と暗い灰青色の目地を使う。上段左寄りに読み取りやすい楕円の節1つと曲がる木目、下段には長く不規則な木目の筋2本を加える。16px縮小でも残る大きさにし、節は幅約20%。真上視点・不透明・大きなドットの色面。外周と主要継ぎ目を保ち、物体・釘・文字・枠・透過・細かいノイズなし。

## Conversion

全原画をBOX縮小して32pxへ、既存32px木床4色へ減色。外周2px、既存の最暗色画素、中央の15〜16行目を固定する。完成32pxをBOX縮小して16pxへ、既存16px木床6色へ減色。32px固定マスクの各2×2内に固定画素があれば対応する16pxを既存画素へ戻す。16pxの外周1pxも固定。模様の描き足しは行わない。
