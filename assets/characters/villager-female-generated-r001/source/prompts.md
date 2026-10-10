# 女性村人r001・実送信プロンプト

組込み image_gen.imagegen を2回実行。英語は実送信原文、日本語はその翻訳。生成サイズ・モデル・seed・qualityはツールへ指定できないため記録しない。両出力は1536×1024 RGBA。初版は足運びの修正前として保持し、2版を変換に使用。

## 01 English

Create one original game-production sprite sheet of a single adult female village resident, using the three supplied tiny sprite atlases ONLY as references for camera angle, grounded retro RPG proportions, palette restraint, and common character scale. Reference 1 is a male villager; reference 2 a blue-clad hero; reference 3 a white-robed priest. Do not copy their costume or props.

Output exactly one landscape 4-column by 2-row grid, preferably 1536 x 1024, with exactly EIGHT isolated full-body instances of the SAME woman. Columns from left to right are FRONT facing viewer / LEFT profile facing image left / RIGHT profile facing image right / BACK facing away. Top row is walking phase 0; bottom row is walking phase 1, the opposite foot forward. Keep every subject centered in its own equal cell with ample transparent padding; no dividers, no labels, no text. Maintain identical height, head size, hair, clothing, and resting body center across all eight poses. Top and bottom figures in each column have identical head and torso alignment; gait variation is concentrated in alternating arms, lower skirt hem, and clearly separated feet, so two-frame playback will read as walking without wobbling. Phase 1 must visibly exchange the forward and trailing feet, including front and back views.

Design: ordinary adult woman with dark brown hair tied into a compact visible bun, uncovered head, calm neutral face. Modest muted plum/red-purple everyday dress with elbow-length sleeves and calf-length skirt, warm ivory apron with a simple chest bib visible from the front, apron ties at the back, brown low shoes. Her silhouette is narrower than a large robe and the lower legs and both shoes remain visible beneath the hem. Back view shows brown hair and plum dress, with a small waist tie only: NO ivory chest bib on the back. No crown, hat, armor, sword, staff, bag, jewelry, or floor shadow.

Art direction: clear low-resolution pixel-art-inspired shape construction suitable for reducing each complete person to 28 pixels tall in a 32x32 sprite cell. Slight overhead top-down RPG view consistent with references, not isometric, not a perspective portrait. Adult proportions, approximately five heads tall. Readable large flat color clusters, crisp dark outline, simple one-step shading, warm earthy 12-16 color impression, consistent neutral upper-left light. No gradients, texture noise, blur, soft painterly brushwork, or tiny decorative detail. No scenery, no ground plane, no drop shadow, no checkerboard drawn into the art. True transparent RGBA background around all eight figures. Full heads, hands, skirt hems and shoes must all be complete and uncropped.

## 01 日本語訳

単一の成人女性村人について、ゲーム制作向けの独自スプライトシートを1枚制作する。添付した小さな3枚のAtlasは、視点、落ち着いたレトロRPGの体格、抑えた色数、共通の人物寸法だけを参照する。参照1は男性村人、2は青い服の主人公、3は白い服の僧侶。衣装や持ち物はコピーしない。

横長、できれば1536×1024、4列×2行の等分格子に、同じ女性の全身を正確に8体配置する。列は左から正面、画面左向きの横姿、画面右向きの横姿、後ろ姿。上段は歩行位相0、下段は反対の足が前に出る位相1。各人物はセル中央に置き、透明な余白を十分に設ける。区切り線、ラベル、文字は不要。全8体の身長、頭の大きさ、髪、衣装、体の中心を統一する。同じ方向の上下2体では頭と胴の位置を揃え、交互の腕、裾、明確に分離した足を中心に変化させる。2コマ再生で揺れずに歩行と読めること。正面・背面を含め、位相1は前後の足が明確に入れ替わる。

普通の成人女性。濃い茶色の髪を小さく見える団子にまとめ、帽子は着けず、穏やかな普通の表情。落ち着いた赤紫の普段着、肘丈の袖とふくらはぎ丈の裾、前面に簡素な胸当てのある暖かい生成り色の前掛け、背面に結び紐、茶色の短靴。大きなローブより細い外形で、裾の下に下腿と両靴が見える。後ろ姿は茶髪と赤紫の服、小さな腰紐だけとし、背中に生成りの胸当てを描かない。王冠、帽子、鎧、剣、杖、荷袋、宝飾、床への影は不要。

32×32セル内の高さ28画素へ縮小できるよう、低解像度のピクセルアートを意識して明瞭な形を組み立てる。参照と同じ少し上から見たRPG視点で、アイソメトリックや透視肖像にはしない。成人の約5頭身。大きく読みやすい平坦な色面、明瞭な暗い輪郭、簡素な1段の陰影、暖かな土系の12〜16色程度の印象、左上からの一定の光。グラデーション、ノイズ、ぼかし、柔らかい筆致、細かな装飾を避ける。背景、地面、影、描き込んだ市松模様は不要。全8体の周囲を本物のRGBA透明背景にする。頭、手、裾、靴をすべて完全に収め、切らない。

## 02 English

Edit the supplied original female villager sprite sheet. Preserve its plum everyday dress, ivory apron, brown shoes, dark brown hair bun, exact character identity, transparent background, and EXACT 4-column by 2-row layout (front / left / right / back; two walking phases). This is a game-production correction, not a new character.

Fix the two-frame gait: in the FIRST column (front), the TOP figure has the shoe on IMAGE LEFT extended downward; the BOTTOM figure must instead have the shoe on IMAGE RIGHT extended downward, with the image-left leg shortened and trailing. In the FOURTH column (back), the TOP figure has the shoe on IMAGE RIGHT extended downward; the BOTTOM figure must instead have the shoe on IMAGE LEFT extended downward, with the image-right leg shortened and trailing. Front and back feet must visibly exchange positions between rows, with two separated shoes visible in each sprite. Keep the front-view apron and the back-view waist tie, not a back chest bib.
In the LEFT and RIGHT profile columns, make the lower row a visibly different opposing step: vary the knee bend and shoe spacing so that one frame has a wide stride and the other a more gathered stride with both shoes still readable. Preserve the direction of facing.

Reduce the head and hair mass slightly, uniformly across all eight figures, to give mature adult RPG proportions closer to five heads tall. Keep the shoulders and overall sprite body height consistent. Every figure must have precisely the same ground baseline relative to its cell. The head, neck and torso position must match between the two rows of each direction, avoiding body drift or bobbing; only arms, lower hem and legs move.

Use simple broad flat pixel-art color clusters with a crisp dark outline. Preserve full uncropped bodies and ample empty transparent padding. No text, no labels, no grid lines, no scenery, no ground shadow. Output a 1536x1024 landscape RGBA sheet with actual transparency.

## 02 日本語訳

添付の女性村人原画シートを編集する。赤紫の普段着、生成りの前掛け、茶色の靴、濃茶の団子髪、人物の同一性、透明背景、正面・左・右・背面の4列と歩行2位相の2行を正確に維持する。新しい人物ではなく、ゲーム制作のための修正。

2コマの歩行を直す。第1列の正面上段は画面左の靴が下へ伸びている。下段では画面右の靴を下へ伸ばし、画面左の脚を短く引いて後ろにする。第4列の背面上段は画面右の靴が下へ伸びている。下段では画面左の靴を下へ伸ばし、画面右の脚を短く引く。正面・背面とも行が変わると足の位置が明確に交換され、各コマに分離した2つの靴が見える。前面の前掛けと背面の腰紐を維持し、背面に胸当ては描かない。
左右の横姿では下段の反対歩を明確に変え、膝の曲がりと靴の間隔を変える。一方は広い歩幅、他方はやや揃った歩幅とし、両方の靴を読めるようにする。向きは維持する。

全8体の頭と髪を同じ比率で少し小さくし、5頭身に近い成人RPG人物の比率にする。肩と全身の高さは揃える。全人物は各セル内で足元を同じ基準線に置く。同方向の2行は頭・首・胴の位置を一致させ、体のずれや上下動を避ける。腕、下の裾、脚だけが動く。

大きく簡素な平坦なピクセルアートの色面と暗い明瞭な輪郭を使う。全身を切らず、透明余白を十分に保つ。文字、ラベル、格子線、風景、地面への影は不要。本物の透過を持つ1536×1024横長RGBAシートを出力する。
