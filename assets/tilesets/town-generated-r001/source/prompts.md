# Town r001 原画プロンプト

組込みimage_gen.imagegenを14回使用し、13原画を完成部材に使いました。店看板の初稿1枚も保持しています。モデル個別名はツール非表示です。入力画像とハッシュはconversion.jsonにあります。木は比較版原画からの再切り出しです。

## door-closed

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw a single closed wooden cottage door in a straight-on view, centered on a flat pale cream plaster background. The rectangular timber frame spans the middle three fifths of the square width and almost the full height, leaving a slim pale wall margin above and at both sides. The dark ochre vertical-plank door has two clearly readable dark metal hinges on the left and one pale brass round handle on the right. A broad timber lintel and two strong jambs enclose the door, with a small gray stone threshold along the bottom. Flat three-tone shapes make the closed panel unmistakable.
```

閉じた民家の木製扉を正面から描け。淡いクリーム色の漆喰を背景に、中央の幅5分の3、高さの大部分を扉と太い木枠にする。上と左右に細い壁の余白を残す。黄褐色の縦板の扉、左の暗い蝶番2個、右の明るい丸い取っ手、太いまぐさと左右の枠、下の灰色の敷居を、3層のフラットな明暗で描く。

## door-open

入力: source/generated/door-closed.png

```text
Use case: precise-object-edit.
Draw the open state of the attached wooden cottage door as a matching game asset. Keep the square canvas, cream plaster, timber lintel, two jambs, stone threshold, perspective, lighting, palette, and every exterior contour at their existing positions. Open the wooden leaf inward toward the left so it occupies a narrow strip inside the left side of the existing opening. Fill the remaining doorway with a broad dark blue-gray interior opening. Preserve the three flat tone layers and the readable broad shapes. This is the second state of the same doorway, used at 32 by 32 pixels and at 16 by 16 pixels.
```

添付の木製扉について、同じゲーム素材の開いた状態を描け。正方形の画面、クリーム色の漆喰、まぐさ、左右の木枠、石の敷居、視点、光、配色、外側の輪郭を同じ位置に保つ。扉板を左の内側へ開き、開口左側の細い帯へ収める。残りの開口は暗い青灰色の室内として大きく描く。3層のフラットな明暗と読みやすい大きな形を保ち、32pxと16pxで使う同じ出入口の第2状態にする。

## fence-horizontal

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw one wooden fence module on an evenly colored muted grass green background matching hex 568447. Show a single thick upright post exactly at the center, from one fifth to four fifths of the square height. Two broad horizontal wooden rails cross behind it at one third and two thirds of the square height and extend all the way to both side edges. Use the elevated orthographic RPG view of the reference. The upper and lower margins remain clear flat grass green. Warm ochre wood, pale upper rail edges and dark lower rail edges give a strong three-tone silhouette.
```

木柵の1区画を描け。背景は共通草色568447の均一な平面にする。中央に太い支柱1本を置き、高さは画面の5分の1から5分の4までにする。上下2本の太い横桟を高さ3分の1と3分の2で通し、左右の画面端まで延ばす。参照の見下ろし正投影に合わせ、上と下の余白は草色にする。黄褐色の木、明るい上辺、暗い下辺の3層で構成する。

## flower

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw a compact clump of five broad pale cream and golden flowers with dark green leaves, centered in an even grass green square matching hex 568447. The clump occupies the central two thirds of the square and has a clear grass margin on every side. View it from high above with the same camera as the reference tree. Make each flower a simple bright five-petal shape with a large golden center, and give the leaves broad two-tone masses. Keep the flowers large and clearly separated so their five bright heads remain legible at sixteen pixels.
```

淡いクリーム色と金色の大きな花5輪を、濃い緑の葉とともに描け。背景は共通草色568447の均一な平面にし、中央3分の2に花株を収め、四辺に草の余白を残す。参照の木と同じ高い見下ろし角度にする。花は明るい5枚の花弁と大きな金色の中心、葉は大きな2段階の色面で構成し、16pxでも明るい花頭を区別できる形にする。

## healer-sign

入力: source/generated/sign.png

```text
Use case: precise-object-edit.
Draw a matching service-sign variant of the attached wooden sign. Preserve its full canvas, timber rim, four bolts, post, grass background, camera, lighting, and every exterior contour. Replace the arrow on the board face with a large pale cream equal-armed plus pictogram centered on the board, using five broad square blocks of equal size. Keep the symbol wholly inside the dark central board face with a generous dark margin. The symbol is the sole mark on the face. Use two or three flat tone layers and bold simple shapes that remain distinguishable when the entire square is reduced to 16 by 16 pixels.
```

添付の木看板と対になるサービス看板を描け。画面全体、木の縁、四隅の鋲、支柱、草地、視点、光、外側の輪郭を保つ。板面の矢印を次の図形へ差し替える。大きな淡いクリーム色の等しい長さの十字の図形。同じ大きさの太い正方形5個で板面中央に構成。暗い板面の内側へ完全に収め、周囲に広い暗色の余白を残す。板面に描く印はこの図形1個とする。2〜3層のフラットな明暗と太い単純な形を使い、全体を16pxへ縮小しても用途が区別できるようにする。

## house-roof

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw a close overhead view of a warm ochre clay-tile cottage roof plane filling the entire square. Four broad horizontal rows of overlapping rounded rectangular roof tiles cover the square edge to edge. Each row is offset by half a tile. Broad golden brown faces, dark umber lower edges, and warm pale highlights form three flat layers. Make the repeated tile rhythm large enough to survive reduction to sixteen pixels. The entire composition is a flat continuous roof material.
```

民家の黄褐色の瓦屋根面を真上から描け。正方形全体に大きな瓦を横4段程度並べ、段ごとに半個ずらす。丸みのある長方形の瓦を、黄褐色の表面、焦げ茶の下辺、淡い明部の3層で表す。16pxへ縮小しても段のリズムが読める大きさにする。全面を連続した屋根材で満たす。

## house-wall

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw one straight-on modular cottage wall surface filling the entire square. Warm pale cream plaster is crossed by a single substantial dark ochre timber upright centered in the square and two broad horizontal timber rails near the upper and lower quarter. Broad simple plaster panels and three strong timber tones make the construction clear. All four sides are flat rectangular cut faces intended to continue into neighboring panels. Plaster and timber are the sole subjects, at close scale.
```

民家の壁材を正面から描け。正方形全体を暖かなクリーム色の漆喰壁にし、中央の太い黄褐色の柱、上側と下側の太い横梁で構成する。大きな漆喰面と3段階の木材の明暗を使い、四辺は隣の壁材につながる平らな切断面にする。壁と木材だけを大きく描き、32px・16pxへ縮小しても構造が読めるようにする。

## inn-sign

入力: source/generated/sign.png

```text
Use case: precise-object-edit.
Draw a matching service-sign variant of the attached wooden sign. Preserve its full canvas, timber rim, four bolts, post, grass background, camera, lighting, and every exterior contour. Replace the arrow on the board face with a large pale cream side-view bed pictogram, with a high headboard on the left, one pillow and a broad horizontal mattress. Keep the symbol wholly inside the dark central board face with a generous dark margin. The symbol is the sole mark on the face. Use two or three flat tone layers and bold simple shapes that remain distinguishable when the entire square is reduced to 16 by 16 pixels.
```

添付の木看板と対になるサービス看板を描け。画面全体、木の縁、四隅の鋲、支柱、草地、視点、光、外側の輪郭を保つ。板面の矢印を次の図形へ差し替える。大きな淡いクリーム色の横向きベッドの図形。左の高い頭板、枕1個、幅広の横長マットレス。暗い板面の内側へ完全に収め、周囲に広い暗色の余白を残す。板面に描く印はこの図形1個とする。2〜3層のフラットな明暗と太い単純な形を使い、全体を16pxへ縮小しても用途が区別できるようにする。

## shop-sign

入力: source/generated/sign.png

```text
Use case: precise-object-edit.
Draw the shop-sign version of the attached wooden sign. Keep the timber frame, four bolts, post, grass, canvas and camera in exactly the same arrangement. Center one pale cream pictogram on the dark board: a simple symmetrical cloth money pouch with a short gathered neck at the upper center and a broad rounded body below. Make the body squat and bulbous, about as wide as it is tall, with both sides curving evenly into a rounded bottom. The neck and small tied top are directly above the body center. Fill the entire pouch silhouette with one flat pale cream color. The pictogram occupies a square central area, with a generous dark margin around it. Its silhouette remains unmistakable on a five by five pixel grid. Use broad flat shapes matching the attached sign.
```

添付の木看板を店の看板として描け。木枠、四隅の鋲、支柱、草地、画面、視点を同じ配置に保つ。暗い板面中央に、淡いクリーム色の単純な左右対称の金袋を1個描く。上中央に短く絞った口と小さな結び目、下に幅広く丸く膨らんだ胴を置く。胴は幅と高さが同じ程度のずんぐりした形にし、左右から丸い底へ均等にすぼめる。口と結び目は胴の中心の真上に置く。金袋のシルエット全体を単一の淡いクリーム色で満たし、中央の正方形領域へ収め、周囲に広い暗色の余白を残す。5×5ドットでも金袋と読める輪郭にし、看板に合った大きなフラットな形を使う。

## sign

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw one freestanding wooden town sign viewed from the reference high RPG camera. A broad dark wooden rectangular signboard fills the middle three quarters of the width and the upper half of the square, with a thick golden-brown rim. A single stout central post extends down toward the bottom quarter. A large simple pale cream arrow pointing right fills the center of the board as a pictogram. Use a flat grass green background matching hex 568447 and an even grass margin around the complete sign. Give the board a front-facing readable face with two or three flat tones and broad simple details.
```

町の自立式木看板を参照と同じ高いRPG視点で描け。画面中央の幅4分の3と上半分を暗い長方形の板面にし、太い黄褐色の縁を付ける。中央の太い支柱を下4分の1付近まで延ばす。板面中央に淡いクリーム色の大きな右向き矢印を図形として描く。背景は共通草色568447、全体の四辺に均一な草の余白を残す。板面は読める正面向きにし、2〜3層のフラットな明暗を使う。

## stone-paving

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw a close overhead view of worn blue-gray paving stones. The paving surface fills the whole square from edge to edge. About four broad irregular rectangular stones span the width, laid in staggered rows, with clear dark narrow mortar joints and a few pale upper edges. Use slate gray, muted blue gray, and light cool gray with dark gray joints. Every edge continues the paving texture. This is the full material from which narrow road shapes will be cut.
```

青灰色の敷石材を真上から描け。画面全体を石畳で満たし、横幅に大きな石4個程度、交互にずらした段、暗く細い目地、上辺の明るい面で構成する。参照アトラスの落ち着いた配色とセミリアルな形を、2〜3層のフラットな明暗で表す。32px・16pxでも残る大きな模様を使う。道形状へ切り出すための全面材とする。

## well

入力: source/reference/style-atlas.png

```text
Use case: stylized-concept.
Asset type: one source image for a modular top-down fantasy RPG town tile, to be reduced to 32 by 32 pixels and then 16 by 16.
Draw the requested single material as one square image. Use the attached atlas as a style reference for the muted palette, semi-real forms, and two or three flat tone layers. Broad crisp shapes and large readable detail suit very small pixels. Lighting comes from the upper left. Keep the image entirely pictorial.
Draw a single small circular stone well viewed from the same high elevated RPG camera as the reference tree. A thick ring of six large blue-gray stone blocks surrounds a clearly visible dark blue water opening. A simple stout wooden winch beam supported by two short uprights crosses the top rear of the ring. One small rope and bucket belong to the well. The complete compact object occupies the central three quarters of the square, on even grass green matching hex 568447 with a grass margin on every side. Emphasize the large pale stone ring and dark opening using three flat tone layers.
```

小さな丸い石井戸を、参照の木と同じ高い見下ろし角度で描け。青灰色の大きな石6個の厚い輪で、暗い青の水面を囲む。輪の奥側に短い支柱2本と太い巻き上げ梁を置き、小さな縄と桶を添える。中央4分の3へ全体を収め、背景は共通草色568447、四辺に草の余白を残す。明るい石の輪と暗い開口を3層のフラットな明暗で強調する。

## house-window

入力: source/generated/house-wall.png

```text
Use case: stylized-concept.
Draw a single cottage window module as a square game source image. Use the attached wall as the material and style reference. Center a broad dark timber rectangular window frame on pale cream plaster, occupying the central three quarters of the square. Inside it, a thick cross-shaped wooden mullion divides four large muted blue-gray glass panes. A broad dark wooden sill lies below. Preserve warm ochre wood, cream plaster, the upper-left lighting, and two or three flat tone layers. The window reads as a simple dark frame around four large cool-colored panes at very small pixel size. Keep a clear plaster margin on every side.
```

民家の窓を正方形のゲーム用原画として描け。添付の壁を材質と絵柄の参照にする。淡いクリーム色の漆喰の中央4分の3に、太い暗色の長方形の木枠を置く。内側を太い十字の桟で区切り、落ち着いた青灰色の大きなガラス4枚にする。下に幅広い暗い木の窓台を付ける。黄褐色の木、クリーム色の壁、左上からの光、2〜3層のフラットな明暗を保つ。小さなドットでも暗い枠と寒色のガラス4枚が読める形にし、四辺に漆喰の余白を残す。

## shop-sign-initial

入力: source/generated/sign.png

```text
Use case: precise-object-edit.
Draw a matching service-sign variant of the attached wooden sign. Preserve its full canvas, timber rim, four bolts, post, grass background, camera, lighting, and every exterior contour. Replace the arrow on the board face with a large pale cream coin pouch pictogram, with a tied neck and one broad round coin mark. Keep the symbol wholly inside the dark central board face with a generous dark margin. The symbol is the sole mark on the face. Use two or three flat tone layers and bold simple shapes that remain distinguishable when the entire square is reduced to 16 by 16 pixels.
```

添付の木看板と対になるサービス看板を描け。画面全体、木の縁、四隅の鋲、支柱、草地、視点、光、外側の輪郭を保つ。板面の矢印を次の図形へ差し替える。大きな淡いクリーム色の巾着袋の図形。口を結び、中央に大きな丸い硬貨の印を1個。暗い板面の内側へ完全に収め、周囲に広い暗色の余白を残す。板面に描く印はこの図形1個とする。2〜3層のフラットな明暗と太い単純な形を使い、全体を16pxへ縮小しても用途が区別できるようにする。
