# 物体素材の英日プロンプト

組込み画像生成を3回使用。宝箱状態シート1枚、転移マーカー1枚、汎用イベント物体1枚。モデル識別子は非公開です。

## chest

```text
Use case: stylized-concept
Asset type: two-state treasure chest source sheet for a top-down fantasy RPG, later reduced to 32 and 16 pixels.
Draw the same compact wooden treasure chest in two equal side-by-side cells on a truly transparent RGBA background. Left cell: lid closed. Right cell: lid fully open, dark empty interior visible. Both states have an exactly matching lower box, identical width, front face, feet, metal bands and lock plate, identical ground baseline and camera. Chest body occupies the same lower region in each cell; the open lid rises into the upper region. Center each object within generous transparent margins.
The chest is warm reddish brown wood with two broad aged brass bands, a simple centered brass lock plate and sturdy short feet. Frontal view from a moderately elevated orthographic camera, showing the top and front with balanced left and right sides. The lid hinge lies along the rear edge. The open state preserves the complete front box silhouette.
Draw clean semireal simplified game art with flat two or three tone layers per material, crisp dark contours, large readable shapes and even neutral light. Preserve transparent alpha around every silhouette and between feet. The sheet contains exactly the two isolated chest states.
```

描け。透過の左右2セルに同じ木製宝箱の閉状態と全開状態を並べます。箱の下部・幅・正面・足・金具・錠前・接地位置を共通にし、右の開いた蓋は上側へ伸びます。赤茶の木材、太い真鍮帯2本、中央の錠前、短い足。少し見下ろす正面の平行投影、均一照明、セミリアル寄りの簡略表現、素材ごとにフラットな2〜3層、明瞭な輪郭と大きな色面。余白と足の間を透明にし、各セルへ全体を収めます。

## warp

```text
Use case: stylized-concept
Asset type: single static floor warp marker source for a top-down fantasy RPG, later reduced to a 32-pixel cell and a 16-pixel derivative.
Draw one compact circular stone teleportation marker on a truly transparent RGBA background. A low blue-gray stone ring surrounds a flat inset turquoise disc with a simple pale cyan four-point compass motif. Show the whole circle as a broad oval under a moderately elevated orthographic game camera. The stone rim is low and the marker lies flat on the ground. Center the entire object inside generous transparent margins. Keep its design legible when reduced to 16 pixels through broad color zones and one simple central motif.
Draw clean semireal simplified game art with flat two or three tone layers per material, crisp dark contours and even neutral lighting. Color remains bounded by the physical stone and inset disc silhouette. The image contains the single isolated marker on transparent alpha.
```

描け。透過背景に静止した円形の転移マーカーを1個配置します。低い青灰色の石の輪と平坦な青緑の円盤、中央に淡い水色の四方向の簡単な模様。少し見下ろす平行投影で楕円状に見せ、地面に平たく置きます。色は石と円盤の輪郭の内側へ収め、16pxでも大きな色面と中央の印で読み取れる形にします。フラットな2〜3層、セミリアル寄り、明瞭な輪郭、均一照明、周囲に透明余白。

## quest

```text
Use case: stylized-concept
Asset type: single generic quest object source for a top-down fantasy RPG, later reduced to a 32-pixel cell and a 16-pixel derivative.
Draw one compact sealed parchment scroll resting diagonally on a low square blue-gray stone plinth, on a truly transparent RGBA background. The ivory scroll is rolled at both ends and held by one broad dark red ribbon with a round red seal at its center. The plinth has a simple broad top and short solid sides. Use a moderately elevated orthographic game camera showing the top and front. Center the complete object with generous transparent margins, keeping a stable horizontal ground baseline. The scroll, red seal and square stone base remain clearly readable as large shapes at 16 pixels.
Draw clean semireal simplified game art, flat two or three tone layers per material, crisp dark contours and even neutral light. The image contains the single isolated scroll-and-plinth object on transparent alpha.
```

描け。透過背景に、低い青灰色の四角い石台と封印された巻物を1組配置します。生成りの巻物は両端を巻き、太い暗赤色の帯と中央の丸い赤い封蝋で留め、石台の上に斜めに置きます。少し見下ろす平行投影で上面と正面を見せ、水平な足元を揃えます。16pxでも巻物・赤い印・四角い台が識別できる大きな形。セミリアル寄りの簡略表現、フラットな2〜3層、明瞭な輪郭、均一照明、全体の周囲に透明余白。
