# 村人歩行原画のプロンプト

組込み画像生成を使用。初回シートと側面・後ろ姿の位相修正版を保存しました。モデル識別子は非公開です。

## villager-sheet

```text
Draw a production sprite source sheet for a top-down fantasy RPG villager. This is one coherent eight-frame animation asset with a genuinely transparent background. Arrange exactly eight full-body figures in four equal columns and two equal rows with ample transparent separation. All eight show the SAME adult male village resident, approximately forty years old, broad shoulders, a rounded brown cloth cap, short dark brown hair, a small dark moustache, moss-green sleeveless waistcoat over a cream long-sleeved shirt, a tan belt, rust-brown trousers, and dark brown ankle shoes. Bare relaxed hands. Simple compact proportions compatible with a one-tile RPG sprite, head about one third of total height. Flat opaque shapes with two or three tonal levels, a crisp dark contour, simple semi-realistic game illustration for subsequent reduction to 32 pixels.
Columns from left to right: facing screen bottom straight front; facing screen left in true side profile; facing screen right in true side profile; facing screen top straight back. The upper row is walking phase A, lower row is walking phase B.
In the FRONT column, upper figure has the boot on image RIGHT forward and lower, and the hand on image LEFT forward. Lower figure has the boot on image LEFT forward and lower, and the hand on image RIGHT forward. The opposite boot trails and is raised. Make these two frontal silhouettes clearly different.
In the BACK column the two rows also alternate which boot extends lower and which arm extends forward. In each SIDE column exchange the anatomical supporting legs and opposing arms between the two rows, with visibly different knee bends, shoe positions, waistcoat hem and arm silhouettes. Use a restrained two-pose walk.
Keep the head, hat, moustache, costume, figure height, scale and upright torso consistent in every cell. Fixed slightly elevated orthographic RPG camera, visible top of hat. Center each full figure in its cell with the same local boot baseline. The canvas contains only eight separated opaque villager figures surrounded by complete transparency.
```

俯瞰型ファンタジーRPGの村人歩行原画を描け。完全透過の背景に、4列×2行で同じ成人男性を8体配置する。40歳ほど、広い肩、丸い茶色の布帽子、短い焦茶色の髪、小さな口ひげ、苔色の袖なしベスト、生成りの長袖シャツ、黄褐色のベルト、赤茶色のズボン、濃茶色の短靴、素手。頭が全高の約3分の1のコンパクトなゲーム用体格、フラットな2〜3階調、明瞭な暗い輪郭、セミリアル寄り。左から正面下向き・真横の左向き・真横の右向き・後ろ姿上向き。上段と下段は逆の歩行位相。正面上段は画面右の靴を前へ低く、左手を前へ。正面下段は画面左の靴を前へ低く、右手を前へ。反対の足は後ろへ高くする。後ろ姿も左右の足と腕を交互にし、側面も支持脚と腕を入れ替え、膝・靴・裾・腕の輪郭に明瞭な差をつける。全コマで頭・帽子・ひげ・衣装・身長・倍率・足元基準を統一する。少し見下ろす固定正投影で全身を収め、人物は不透明、周囲は完全透過にする。

## villager-sheet-correction

```text
Edit this villager animation source sheet while preserving its four-column two-row layout, character identity, hat, moustache, colors, costume, scale, fixed camera and genuine transparent background. Preserve all four upper-row figures and the bottom-left frontal figure. Correct the other three lower-row figures.
Lower row column 2, left-facing profile: draw a distinct passing-step pose. Place the supporting shoe flat directly below the hips, and lift the other knee forward toward screen left with its shoe raised. Swing the visible near arm backward toward screen right, placing the near hand beside the rear hip. Keep the torso centered and the supporting sole on the same local baseline.
Lower row column 3, right-facing profile: draw the matching passing-step pose. Supporting shoe flat below the hips, other knee forward toward screen right with its shoe raised. Visible near arm swings backward toward screen left with its hand beside the rear hip.
Lower row column 4, rear view: extend the boot on the LEFT side of the image forward and downward to the baseline, lift the boot on the RIGHT side as the trailing foot, and reverse the arm swing relative to the upper-row rear view.
Keep all eight figures fully visible and separated. Preserve the same head and hat shapes in each direction. Only the figures are opaque; their surrounding canvas is completely transparent.
```

村人歩行シートを修正せよ。配置・同一人物・帽子・口ひげ・衣装・色・倍率・固定カメラ・透過を保持する。上段4体と左下の正面を保持する。下段の左向きは支持脚の靴を腰の真下へ接地し、反対の膝と靴を画面左へ高く上げる中間の歩行姿勢にする。手前の腕は画面右へ後ろに振り、手を後ろ腰の横へ置く。下段の右向きは同様に支持脚を腰の下へ接地し、反対の膝と靴を画面右へ高く上げ、手前の腕を画面左の後ろ腰へ振る。下段の後ろ姿は画面左の靴を前へ低く基準線へ置き、右足は後ろへ高くし、上段と腕の振りも逆にする。頭・帽子と全コマの足元基準を揃え、人物を不透明、周囲を完全透過にする。
