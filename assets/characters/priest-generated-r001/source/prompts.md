# 僧侶・治療役歩行原画のプロンプト

組込み画像生成を新規生成1回・姿勢修正1回、合計2回使用。モデル識別子は非公開です。修正後シートから全8コマを切り出します。

## 初回生成

```text
Use case: stylized-concept
Asset type: coherent eight-pose priest and healer walking sprite source sheet for a top-down fantasy RPG, destined for 32-pixel masters and 16-pixel derivatives.
Draw the same adult priest and healer character eight times on a truly transparent RGBA background. Use exactly four equal columns and two equal rows with spacious transparent gutters. Columns from left to right show south-facing front, west-facing left profile, east-facing right profile, and north-facing back. Upper row is walking phase A, left foot stepping forward; lower row is walking phase B, right foot stepping forward. Make the forward leg alternate distinctly, including in the two profile columns; visible shoe height, leg overlap, robe hem fold and counter-swinging forearm change clearly between phases. Maintain the same head height, face, body scale, clothing and foot baseline within every direction pair.
Subject: one calm middle-aged adult male healer, short neatly cropped gray hair, a small rounded ivory cloth cap showing gray hair at both temples and the nape, warm tan skin, clean-shaven face, an ivory long-sleeved robe ending at the lower calf, a broad muted violet stole draped symmetrically over both shoulders and down the front, matching violet shoulder yoke visible across the upper back, a simple ochre cord belt tied at the waist, dark brown trousers visible below the robe, and dark brown ankle boots. The robe hem has a practical central walking split so both boot shapes and alternating steps remain readable. Relaxed empty hands swing naturally beside the body. The costume stays identical across all directions, with ivory cloth as the main silhouette, violet shoulder areas and front stole as role identifiers.
Style: clean semireal simplified game asset illustration, flat two or three tone layers per material, clear dark contour, broad solid color areas, economical facial features, crisp readable shapes and even neutral illumination. Compact approximately three-head-high game sprite proportions; slightly elevated orthographic game camera showing the top of the cap and shoulders. Full-body figures centered within their own cells at identical scale, isolated over transparent alpha, with transparency in the gaps between arms and torso and between feet. Match the lower-row head, hair, cap and face shapes to their upper-row direction partners. All eight figures fit wholly within their cells. The sheet contains only the eight character figures.
```

描け。同じ成人男性の僧侶・治療役を透過の4列×2行へ配置します。左から下・左・右・上向き、上段と下段で前へ出す足を交替し、裾・靴・腕の差を明瞭にします。短く整えた灰色の髪、小さな生成りの丸帽子、生成りの長袖長衣、左右対称の紫のストールと背面の肩布、黄土色の腰紐、濃茶のズボンと革靴を全方向で一致させます。長衣はふくらはぎ下までとし、中央の歩行用スリットから両足が見える形にします。両手は空で自然に振ります。少し見下ろす平行投影、約3頭身、セミリアル寄りの簡略表現、素材ごとにフラットな2〜3層、明瞭な輪郭と大きな色面。全身を各セルへ収め、頭・顔・帽子・足元の位置と大きさを揃え、体の隙間も透明アルファにします。

## 歩行位相の修正

```text
Use case: precise-object-edit
Edit the provided priest walking source sheet. Preserve the exact four-column by two-row layout, character identity, gray hairstyle, ivory cap, ivory robe, violet stole and back yoke, belt, color treatment, camera, scale, cell centers, and transparent RGBA background. Preserve all four upper-row figures and the lower-left front-facing figure exactly.
Redraw the lower-row three remaining figures as the opposite walking phase to their upper-row partners. For the bottom-right back-facing figure, place the lifted trailing boot on the viewer left, with its sole visible, and place the planted forward boot on the viewer right. Make the left robe hem rise slightly over the lifted boot, the right robe hem hang lower, and reverse the relaxed arm swing. Keep the head and shoulders in the identical position and orientation.
For the lower-row left-facing profile and lower-row right-facing profile, exchange which anatomical leg is forward compared with the corresponding upper-row figure. Show the nearer leg bent with its shoe raised slightly, the farther leg extended and planted, and reverse the near arm swing. Use visibly different boot positions and robe hem folds to make the two phases readable at 32 pixels. The same gray hair, cap, collar, face and shoulder shape remain aligned between rows.
Draw crisp contours and flat two or three tone color areas on transparent alpha. Preserve the full-body figures entirely within their original cells.
```

元の配置・衣装・色・髪・顔・大きさ・透過を保って描け。上段4人と下段の正面を保持します。下段の背面は画面左の靴底を見せて足を上げ、右足を接地し、裾と腕も交替させます。下段の左右向きは上段とは反対の脚を前へ出し、手前の靴を少し上げ、奥の脚を伸ばして接地します。腕振りと裾のしわも変え、32pxで位相差が見えるようにします。頭部・肩の位置と衣装は同じに保ちます。
