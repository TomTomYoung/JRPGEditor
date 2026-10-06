# 砂漠差分 原画プロンプト

組込みimage_genを1回使用。参照画像なし、不透明背景。

## English (exact)

Use case: stylized-concept. Asset type: one opaque square sand terrain tile for a retro top-down RPG, to reduce to 32x32 and 16x16 pixels. Primary request: broad low crescent dunes, two clearly separated softly curving shadow bands with generous calm sand between them, different from dense diagonal ripples. Coarse pixel art with large simple readable clusters. Strict two-color palette: light sand #e0c48b and dune shadow #c6a16a. Flat overhead view, no perspective. Full square composition. Outer ten percent on all four edges must be uninterrupted flat light sand #e0c48b; shadow shapes stay inside. No rocks, vegetation, buildings, creatures, text, labels, grid, border, watermarks or transparency.

## 日本語訳

レトロな見下ろしRPG用の不透明正方形の砂地。32px原稿・16px派生へ縮小する。幅広い低い弧状砂丘を2本、間には穏やかな砂地。細かい斜めの筋とは異なる、大きく読み取れる色面の粗いドット表現。明るい砂#e0c48bと砂丘影#c6a16aの2色。真上から見て、全辺の外側10%を明るい砂で連続させる。岩・植物・建物・生物・文字・枠・透過なし。

## Conversion

原画全体をBOX縮小して32pxへ。既存砂漠2色へのRGB最近色減色後、外周2pxを既存砂漠から固定。完成32pxをBOX縮小して16pxへ、同じ減色後に外周1pxを既存砂漠から固定。形状描き足しなし。
