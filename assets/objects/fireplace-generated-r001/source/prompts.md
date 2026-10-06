# 暖炉4コマの生成

方式: 組込みimage_gen、precise-object-edit、透明背景、1回。
参照: reference-fireplace.png（既存室内暖炉原画の保存コピー）。

## 送信英語プロンプト

Use case: precise-object-edit. Input image is the existing fireplace design and style reference. Create a single transparent square sprite-animation source sheet with four equal cells in a precise 2x2 layout, ordered top-left, top-right, bottom-left, bottom-right. In every cell show the same complete stone fireplace from the reference, viewed identically, centered with identical scale and baseline, with transparent margins. Preserve the exact rectangular stone mantel, side columns, arch, dark brick firebox, crossed wood logs, grate and bottom hearth. Change ONLY the flame silhouette above the logs INSIDE the dark firebox. Frame 0: existing upright branching flame. Frame 1: a broad low flame leaning left. Frame 2: taller thinner flame leaning right with two distinct tips. Frame 3: medium compact split flame returning toward center. Strongly distinct flame silhouettes, golden pale yellow and warm amber in the same painted fantasy style as the reference. Do not change the fireplace or camera between cells. No flame outside the opening, no smoke, no sparks, no labels, no text, no cell borders, no ground or cast shadows, no background. True alpha transparency outside each fireplace. This will be reduced to a 64x64 sprite made from four 32x32 tiles; keep the flame shapes simple and readable.

## 日本語訳

既存暖炉を参照し、同じ大きさ・中心・足元の暖炉4コマを透明2×2シートに描く。石の棚、柱、アーチ、暗い炉内、薪、格子、下段を保持し、薪の上の炎だけを変える。既存の直立分岐、左へ傾く低い炎、右に傾く二股の高い炎、中央へ戻る中形の順。黄金色と淡い黄色を使い、64×64へ縮小しても読める形にする。枠外の炎、煙、火の粉、文字、罫線、床、影、背景を加えない。

実際の採用: 生成画像全体を差し替えず、f1〜f3の炉内領域だけを既存画像へ合成。f0は既存PNGをそのまま再利用。
