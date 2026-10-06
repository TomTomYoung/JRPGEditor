# 山差分 原画プロンプト

組込みimage_genを新規生成2回と稜線の編集1回、合計3回使用。新規生成は参照画像なし、編集は稜線初回原画を参照。すべて不透明背景。

## mountain_twin — English (exact)

Use case: stylized-concept. Asset type: one opaque square mountain terrain tile for a retro overhead RPG world map, intended for reduction to 32x32 and 16x16 pixels. Primary request: a compact pair of rocky peaks of unequal height, separated by a deep visible saddle, two clearly readable summits. One taller narrow peak left of center and a shorter peak on the right. Broad pixel clusters with light upper-left rock faces and dark lower-right faces; low-detail map-symbol view consistent with classic RPG mountain tiles, no horizon. Muted existing palette: grassy backdrop #568447, rock light #92a0a0, mid stone #66818a, shadow #455a66, deep rock #33433f, earth #6b604e, restrained ochre #947b53. Ground shadows #3e5945. Entire silhouette fits within central 80 percent of square, uninterrupted flat #568447 grass along every edge. No snow, trees, buildings, paths, text, labels, grid, frame or transparency. Coarse pixel art, no fine noise, no gradients, clearly different peak silhouettes.

### 日本語訳

レトロ見下ろしRPGの山地形。32px原稿・16px派生へ縮小する。高さの異なる2つの岩峰を、深い鞍部で分ける。左寄りの高い峰と右の低い峰。左上を明面、右下を暗面とし、大きなドットの色面で描く。背景は草#568447、既存の灰青・岩影・土色を使用。中央80%以内に収め、全辺は一様な草地。雪・木・建物・道・文字・枠・透過・微細なノイズなし。

## mountain_ridge initial — English (exact)

Use case: stylized-concept. Asset type: one opaque square mountain terrain tile for a retro overhead RPG world map, intended for reduction to 32x32 and 16x16 pixels. Primary request: a LOW, WIDE rocky mountain ridge with one broad blunt central crest and stepped shoulders extending to both sides, a squat horizontal silhouette, clearly distinct from tall pointed mountain peaks. The rock body is about twice as wide as it is tall. Broad readable pixel clusters, light upper-left face and dark lower-right face; classic RPG mountain map-symbol view without a horizon. Muted palette: grassy background #568447, rock light #92a0a0, mid stone #66818a, shadow #455a66, deep rock #33433f, earth #6b604e, restrained ochre #947b53, ground shadows #3e5945. Center the ridge within the middle of the square with generous grass above and below; silhouette fully inside central 80 percent. Every outer edge is flat uninterrupted #568447 grass. Coarse pixel art, simple facets, no gradients, no tiny noise. No snow, trees, buildings, paths, letters, labels, grid, frame or transparency.

### 日本語訳

レトロ見下ろしRPGの山地形。32px原稿・16px派生へ縮小する。低く横に広い岩の稜線、幅広く平らな中央峰と両側の段状の肩。幅は高さのおよそ2倍。既存と同じ草色、灰青の岩、暗い影、控えめな土色。中央80%以内に置き、上下に草の余白、全辺は一様な草地。大きく単純な色面、左上に光。雪・木・建物・道・文字・枠・透過なし。

## Conversion

原画全体をBOX縮小して32pxへ、既存山9色へのRGB最近色減色。外周2pxを既存山32pxから固定。完成32pxからBOX縮小して16px派生へ、同じ減色後外周1pxを既存山16pxから固定。形状描き足しなし。

## mountain_ridge final edit — English (exact)

Reference/edit target: `source/mountain_ridge-initial.png`

Edit this mountain map tile. Keep the same muted gray-blue rock palette, brown foothills, flat #568447 grass background and coarse pixel-art technique. Change only the ridge proportions and silhouette: make the central broad blunt mountain crest substantially taller, so the entire rocky mass occupies approximately 50 percent of the square's height and 78 percent of its width. Place top of mountain near y=25 percent and its base near y=75 percent. Keep one broad central crest and two lower shoulders, a compact low mountain rather than a thin horizontal row of rocks. Big simple faces should remain readable at 16x16 pixels. Keep at least 10 percent uninterrupted grass border on all sides. No snow, trees, buildings, text, grid or transparency.

### 日本語訳

同じ灰青の岩色、茶色の裾、草背景、粗いドット表現を保持して稜線の比率と輪郭だけを変更。中央の広く平らな峰を高くし、岩塊が正方形の高さ約50%、幅78%を占める。頂部は高さ25%、裾は75%付近。中央峰と低い肩を残し、薄い岩の列ではなく小山として16pxでも読める大きな面にする。全周10%以上の草地を保持。雪・木・建物・文字・枠・透過なし。
