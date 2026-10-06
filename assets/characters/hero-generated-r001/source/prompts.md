# 主人公歩行原画のプロンプト

組込み画像生成を使用。初回シートと正面位相の修正版を保存しました。モデル識別子は非公開です。

## hero-sheet

```text
Use case: stylized-concept.
Draw a production sprite source sheet for a top-down fantasy RPG hero, on a genuinely transparent background. The entire sheet is one coherent animation asset. Arrange exactly eight full-body figures in a regular four-column, two-row grid of equal square cells, with generous transparent space separating each figure.
The SAME young adult adventurer appears in every cell: short chestnut brown hair with a simple side part, cobalt blue long-sleeved tunic reaching the upper thighs, a small brick-red neck scarf, tan belt with a small brass buckle, dark navy trousers, brown mid-calf boots, bare hands. Keep the costume symmetric and the hands relaxed. Compact game proportions, head about one third of the full height, clearly adult face, flat opaque color shapes with two or three tonal levels and a dark crisp outer contour. Simple semi-realistic game illustration prepared for later reduction to tiny 32-pixel sprites.
Column 1 faces directly toward the viewer and screen bottom. Column 2 faces directly toward screen left in true side profile. Column 3 faces directly toward screen right in true side profile. Column 4 faces directly away toward screen top, showing the back of the hair and tunic.
Top row is walk phase A: anatomical left leg advances, right leg trails, right arm swings forward and left arm back. Bottom row is phase B: anatomical right leg advances, left leg trails, left arm swings forward and right arm back. Make the two poses visibly different in every column, especially the boot shapes and arm positions. The upper body remains upright and centered. Use a restrained alternating walk, with the same head shape, hair silhouette, costume, figure height and scale in all eight cells.
Camera is a fixed slightly elevated orthographic RPG view with visible tops of heads, keeping full bodies from hair to boot soles inside each cell. Each figure is centered horizontally on its cell and both rows share the same local boot baseline. Transparent surroundings throughout the sheet; only the eight separated character figures occupy the canvas.
```

透過背景に、俯瞰型ファンタジーRPG主人公の歩行原画シートを描け。正方形セルの4列×2行に、同じ若い成人冒険者を8体、十分な透明余白を保って配置する。短い栗色の横分け髪、コバルトブルーの長袖チュニック、小さな赤茶色の首巻き、真鍮留め具の黄褐色ベルト、濃紺のズボン、茶色のブーツ、素手で統一する。頭は全高の約3分の1、成人の顔、輪郭が明瞭なセミリアル寄りのゲーム用イラスト。色面は不透明でフラットな2〜3段階。左から下向き、真横の左向き、真横の右向き、後ろ姿の上向き。上段は左脚と右腕が前、下段は右脚と左腕が前の歩行位相。全方向でブーツと腕の差を明瞭にし、頭・髪・衣装・身長・倍率と足元基準を揃える。固定の少し見下ろす正投影で、各セル内に全身を収める。

## hero-sheet-correction

```text
Edit this RPG character animation source sheet. Preserve the same eight figures, transparent background, four-column two-row layout, costume, faces, hair, scale and camera. Make a precise correction to the figure in the bottom-left cell only: its boot on the LEFT side of the image is now the forward, lower boot touching the shared bottom baseline; its boot on the RIGHT side of the image is now the trailing, raised boot. Its arm on the RIGHT side of the image swings forward and its arm on the LEFT side swings back. This is the opposite walking phase of the figure directly above. Preserve the other seven figures and all their placement. Keep the character fully opaque and the space surrounding all figures fully transparent.
```

主人公歩行シートを修正せよ。8体、透明背景、4列2行、衣装・顔・髪・倍率・カメラを保つ。左下セルの人物だけ、画面左側のブーツを前へ低く出して共通の足元基準へ置き、画面右側のブーツを後ろへ高くする。画面右側の腕を前、左側の腕を後ろへ振り、真上の人物と逆の歩行位相にする。他7体と配置を維持する。人物は不透明、周囲は完全透過にする。

