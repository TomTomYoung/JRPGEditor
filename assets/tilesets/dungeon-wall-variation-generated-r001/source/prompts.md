# ダンジョン壁差分 r001 — 原画生成記録

2026-10-07 (JST)、組込みimage_genの参照編集を2回（損傷・苔各1回）実施。参照は元32px wall_mask_15のnearest512px。出力原画は無変更で保存。

## damage — 英語（実送信）

```text
Use case: precise-object-edit
Asset type: opaque dungeon masonry wall tile for a small pixel-art RPG, reduced to 32 x 32 and 16 x 16.
Input image 1 is the edit target and exact geometry/style reference: existing 32px dungeon wall mask15 enlarged with nearest neighbor.
Keep the original stone blocks, blue-gray low-resolution pixel style, frontal/top-down RPG wall abstraction, flat light, quiet dark values. Exactly one square tile fills the frame with no padding and no text.
Editable region ONLY: original pixel coordinates x=4..27 and y=4..23, which is x=12.5%..87.5%, y=12.5%..75% of the image. Keep all pixels outside this region unchanged. Leave the outer connections, the bottom stone row, and all edge strips intact. The motif must stay comfortably inside the editable region, with no feature crossing it. Use large simple pixel clusters that will remain clear at 16px. No smooth antialiasing, fine speckle, glow, perspective, objects, holes through the wall, or transparent pixels.
Primary change: add ONE conspicuous dark jagged diagonal crack and a short branch across the central two stone courses, with a few chipped light-gray edges. The fracture is a narrow surface fissure, not a missing stone or large hole. Make its silhouette thick enough to survive reduction to16px, with roughly 1-2 original pixels of width. Preserve the existing blocks behind it. Use the reference blue-grays and a deep navy core (#161f2b); no green or moss.
```

### 日本語訳

既存32pxダンジョン壁mask15をnearest拡大した画像を編集対象にする。不透明な1セルで、石の配置・青灰色・低解像度の大きな画素表現・平面的な光を保つ。編集範囲は元のx=4..27、y=4..23（横12.5〜87.5%、縦12.5〜75%）のみ。外周接続、最下段の石、周辺を保ち、16pxでも分かる大きく単純な形にする。細かな斑点、発光、遠近、物体、壁を貫く穴、透過、文字は避ける。中央2段の石に目立つ暗い斜めの亀裂と短い分岐、少量の明るい欠け縁を足す。大穴や石の欠落にはせず、元1〜2画素程度の太さで16pxへ縮小しても残す。紺の芯と参照の青灰色を使い、苔や緑は入れない。

## moss — 英語（実送信）

```text
Use case: precise-object-edit
Asset type: opaque dungeon masonry wall tile for a small pixel-art RPG, reduced to 32 x 32 and 16 x 16.
Input image 1 is the edit target and exact geometry/style reference: existing 32px dungeon wall mask15 enlarged with nearest neighbor.
Keep the original stone blocks, blue-gray low-resolution pixel style, frontal/top-down RPG wall abstraction, flat light, quiet dark values. Exactly one square tile fills the frame with no padding and no text.
Editable region ONLY: original pixel coordinates x=4..27 and y=4..23, which is x=12.5%..87.5%, y=12.5%..75% of the image. Keep all pixels outside this region unchanged. Leave the outer connections, the bottom stone row, and all edge strips intact. The motif must stay comfortably inside the editable region, with no feature crossing it. Use large simple pixel clusters that will remain clear at 16px. No smooth antialiasing, fine speckle, glow, perspective, objects, holes through the wall, or transparent pixels.
Primary change: add ONE asymmetric patch of moss spreading from a central mortar junction over parts of the middle stone blocks. It must read as organic clustered vegetation at16px: broad irregular lobes rather than dots, with a clearly different silhouette from a diagonal crack. Retain visible masonry around it. Use muted forest/olive greens (#365448, #557458, #819166) with restrained highlights. Keep the overall dark blue-gray wall intact. No large new crack, ivy tendrils outside the safe area, flowers, glowing green, or full-surface green tint.
```

### 日本語訳

既存32pxダンジョン壁mask15をnearest拡大した画像を編集対象にする。不透明な1セルで、石の配置・青灰色・低解像度の大きな画素表現・平面的な光を保つ。編集範囲は元のx=4..27、y=4..23（横12.5〜87.5%、縦12.5〜75%）のみ。外周接続、最下段の石、周辺を保ち、16pxでも分かる大きく単純な形にする。細かな斑点、発光、遠近、物体、壁を貫く穴、透過、文字は避ける。中央の目地から石に広がる非対称の苔のまとまりを足す。斜めの亀裂とは異なる、有機的で幅のある輪郭にし、周囲に石を残す。落ち着いた森・オリーブの緑3色を使い、壁全体の色替え、大きな亀裂、はみ出すツル、花、発光を避ける。

## 変換

原画全体をBOX32へ縮小・減色し、中央だけを各既存形状へ合成する。完成32pxのmask15からBOX16へ派生し、元16px各形状の範囲外を復元する。原画が編集範囲外へ変更した部分も含めて、補正前と全補正座標・RGBAを保存。模様の描き足しは行わない。
