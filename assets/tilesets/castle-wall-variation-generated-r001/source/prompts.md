# 城内壁差分 r001 — 原画生成記録

2026-10-07 (JST)、組込みimage_genの参照編集を3回（損傷の初稿と改版、苔1回）実施。参照は城内の元32px wall_mask_15をnearestで512pxへ拡大したものです。ダンジョンの差分を流用せず、採用原画2枚と損傷の初稿1枚を無変更で保存しました。

## damage v1 — 英語（実送信、16pxで亀裂が弱く不採用）

```text
Use case: precise-object-edit
Asset type: opaque single-cell castle masonry wall for a small pixel-art RPG, to be reduced to 32x32 and 16x16.
Input image 1 is the exact edit target and style/geometry reference: existing castle wall_mask_15 enlarged with nearest-neighbor. Keep its broad pale warm-gray stone slabs, muted blue-gray mortar/shadow, restrained sandy highlights, simple low-resolution pixel clusters, flat RPG lighting, and exact square framing. One wall tile fills the whole image, without padding, text, marks, objects, perspective, transparency, or scene context.
Editable region ONLY: original 32px coordinates x=4..27 and y=4..23 (x12.5%-87.5%, y12.5%-75%). Preserve all outside pixels and all outer wall connections unchanged. Keep the stone-block layout and main mortar junction. Make a single broad readable motif comfortably inside this region, designed to survive reduction to16px. No smooth anti-aliasing, noisy fine texture, extra stone courses, full-surface color shift, missing wall silhouette, or holes through the wall.
Primary change: create one dark jagged diagonal surface fracture across the broad central LEFT stone, with a short fork near its middle and a few chipped sandy-light edges. Concentrate it within original coordinates x=8..20,y=7..21; keep it visibly separate from the original vertical mortar line. A readable 1-2-original-pixel-width dark core, roughly 10-12 original pixels long. Retain the stone surfaces around it. Use only the reference family: #202d36 #455a66 #66818a #92a0a0 #b9bab0 #cfcaa9 #e7d9ac. No moss or green.
```

### 日本語訳

既存城内wall_mask_15をnearest拡大した画像を編集対象・形状と様式の参照にする。大きな淡い暖灰色の石、青灰色の目地と影、控えめな砂色の縁、低解像度の大きな画素塊、平面的な光、正方形の構図を維持する。1セルで全面を埋め、余白・文字・記号・物体・遠近・透過・背景情景を入れない。編集範囲は元32pxのx=4..27、y=4..23（横12.5〜87.5%、縦12.5〜75%）だけ。範囲外と外周接続を保ち、石の配置と主要な目地を維持する。16pxにも残る大きく読みやすい模様を1つ置く。滑らかな補間、細かいノイズ、石の段の追加、全面の色替え、輪郭欠損、貫通穴は避ける。 中央左の大きな石に暗い斜めの表面亀裂を1本、中央付近に短い分岐と少量の明るい欠け縁を加える。元x=8..20、y=7..21へ集中し、既存の縦目地と区別する。元1〜2画素の太さ、10〜12画素程度の長さの暗い芯にする。周囲の石を残し、指定された参照7色だけを使う。苔や緑は入れない。

## moss — 英語（実送信）

```text
Use case: precise-object-edit
Asset type: opaque single-cell castle masonry wall for a small pixel-art RPG, to be reduced to 32x32 and 16x16.
Input image 1 is the exact edit target and style/geometry reference: existing castle wall_mask_15 enlarged with nearest-neighbor. Keep its broad pale warm-gray stone slabs, muted blue-gray mortar/shadow, restrained sandy highlights, simple low-resolution pixel clusters, flat RPG lighting, and exact square framing. One wall tile fills the whole image, without padding, text, marks, objects, perspective, transparency, or scene context.
Editable region ONLY: original 32px coordinates x=4..27 and y=4..23 (x12.5%-87.5%, y12.5%-75%). Preserve all outside pixels and all outer wall connections unchanged. Keep the stone-block layout and main mortar junction. Make a single broad readable motif comfortably inside this region, designed to survive reduction to16px. No smooth anti-aliasing, noisy fine texture, extra stone courses, full-surface color shift, missing wall silhouette, or holes through the wall.
Primary change: create one asymmetric organic moss patch over part of the CENTRAL mortar junction and adjacent stone surfaces, roughly within original coordinates x=11..25,y=10..22. Use broad clustered lobes and a short spreading branch, with substantial visible stone around them. The patch must read as moss, not a straight crack, leaf icon, vines, or scattered dots, at16px. Muted moss greens #425d42 #668052 #94a474 plus the existing reference stone colors; restrained highlights. No large new crack, flowers, glowing green, or full-wall green tint.
```

### 日本語訳

既存城内wall_mask_15をnearest拡大した画像を編集対象・形状と様式の参照にする。大きな淡い暖灰色の石、青灰色の目地と影、控えめな砂色の縁、低解像度の大きな画素塊、平面的な光、正方形の構図を維持する。1セルで全面を埋め、余白・文字・記号・物体・遠近・透過・背景情景を入れない。編集範囲は元32pxのx=4..27、y=4..23（横12.5〜87.5%、縦12.5〜75%）だけ。範囲外と外周接続を保ち、石の配置と主要な目地を維持する。16pxにも残る大きく読みやすい模様を1つ置く。滑らかな補間、細かいノイズ、石の段の追加、全面の色替え、輪郭欠損、貫通穴は避ける。 中央の目地と隣接石の一部へ非対称な苔の塊を1つ加える。元x=11..25、y=10..22程度の範囲に、大きな不規則なまとまりと短い広がりを作り、周囲に十分な石を残す。16pxで苔と分かる形にし、直線亀裂・葉の記号・つる・散った点にはしない。落ち着いた苔色#425d42、#668052、#94a474と参照の石色を使い、ハイライトは控えめにする。大きな新しい亀裂、花、発光、全面緑化は避ける。

## 変換

原画全体をBOXで32pxへ縮小・減色し、中央だけを各既存形状へ合成します。完成32pxのmask15からBOXで16pxへ派生し、元16px各形状の範囲外を復元します。原画による保護範囲の変化は、補正前画像と全補正座標・RGBAへ記録します。模様の手描き追加は行いません。

## damage v2 — 英語（実送信、採用）

```text
Use case: precise-object-edit
Asset type: opaque single-cell castle masonry wall for a small pixel-art RPG, to be reduced to 32x32 and 16x16.
Input image 1 is the exact edit target and style/geometry reference: existing castle wall_mask_15 enlarged with nearest-neighbor. Keep its broad pale warm-gray stone slabs, muted blue-gray mortar/shadow, restrained sandy highlights, simple low-resolution pixel clusters, flat RPG lighting, and exact square framing. One wall tile fills the whole image, without padding, text, marks, objects, perspective, transparency, or scene context.
Editable region ONLY: original 32px coordinates x=4..27 and y=4..23 (x12.5%-87.5%, y12.5%-75%). Preserve all outside pixels and all outer wall connections unchanged. Keep the stone-block layout and main mortar junction. Make a single broad readable motif comfortably inside this region, designed to survive reduction to16px. No smooth anti-aliasing, noisy fine texture, extra stone courses, full-surface color shift, missing wall silhouette, or holes through the wall.
Primary change: create one dark jagged diagonal surface fracture across the broad central LEFT stone, with a short fork near its middle and a few chipped sandy-light edges. Concentrate it within original coordinates x=8..20,y=7..21; keep it visibly separate from the original vertical mortar line. The previous attempt became too faint after reduction. Make the main crack a BOLD CONTINUOUS core of the darkest #202d36, about 3 original pixels wide along most of its length (roughly 94 pixels wide at a1024px render), and about 11 original pixels long. The short fork is about2 original pixels wide. Preserve a pure dark center; do not substitute mid-gray shading or a narrow hairline. At16px the main diagonal must still be a solid roughly1-2pixel-wide dark jagged streak, clearly separate from the existing vertical mortar. Use only a few small highlight chips along one side; avoid a broad pale halo. Retain the stone surfaces around it. Use only the reference family: #202d36 #455a66 #66818a #92a0a0 #b9bab0 #cfcaa9 #e7d9ac. No moss or green.
```

### 日本語訳

既存城内壁を参照する構図・色・保護範囲の条件は初稿と同じです。初稿の亀裂が縮小で弱くなったため、最暗色#202d36の連続した太い芯を、元の約3画素幅・約11画素長へ変更します。1024px画像なら約94px幅に相当します。短い分岐は元約2画素幅にします。芯は中間の灰色や細線にせず、純粋な暗色を保ちます。16pxでは約1〜2画素幅の暗いギザギザの斜線を残し、既存の縦目地と区別します。明るい欠けは片側へ少量だけ添え、広い明色の縁取りにはしません。編集対象は初稿ではなく、同じ元の城内壁参照です。
