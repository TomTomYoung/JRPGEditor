# DQ1Editor 素材制作計画

最終更新: 2026-09-13 (JST)
対象: `master`

この文書は、monster 40体のpixel-art / high-detail生成完了後に、ゲームとして実際に画面を成立させるために次に作るvisual assetを整理する正本です。

現在の大きな状況:

```text
monster pixel-art approved      40 / 40
monster large/640               40 / 40
monster rendered high-detail    40 / 40

map chip / tileset asset        ほぼ未着手
character sprite                未着手
map object / event sprite       未着手
UI / effect                     未着手
```

現状 `assets/` 配下は実質monster中心です。次のcontent bottleneckはmap chip / tilesetです。

---

## 1. 基本方針

### 1.1 標準制作ツールと表現形式

特別な指示がない限り、visual assetはGitHubの[AIPaint](https://github.com/TomTomYoung/AIPaint)を用いてドット絵として制作します。

この原則はmap chip、character、NPC、object、UI icon、effect、monsterの新規素材と差し替え素材に適用します。

制作時は使用したAIPaintのcommit SHAを記録します。可能な場合は再編集用projectと再生成用jobをsource PNGとともに保存し、同じ入力から制作経路を追跡できるようにします。

高精細画、イラスト、写真調、他ツールなど別方式を使用するのは、ユーザーがその素材について個別に指定した場合に限ります。明示指示がない状態で、制作担当者の判断だけにより別方式へ切り替えません。

### 1.2 最初は16×16を基準にする

Track Cのtileset manifest仕様例に合わせ、P0のmap chipは以下を基準とします。

```text
logical tile size = 16 × 16
```

将来32×32等の別tilesetを作ることは妨げませんが、最初のplayable setは16×16で統一します。

### 1.3 tile IDとatlas位置を分離する

Track Cの既存原則を維持します。

```text
map cell.tile_id
  → tileset manifest tiles[].id
  → atlas rect
  → atlas.png
```

atlasの並べ替え・repackでtile IDを変更しません。

### 1.4 visualとgameplay semanticsを混同しない

画像からterrain / passableを推測しません。

manifestへ `suggested_gameplay` を持たせる場合も、map cellへは明示適用だけを許可します。

### 1.5 sourceとcompiled atlasを分ける

推奨構成:

```text
assets/tilesets/overworld/
  source/
    grass.png
    forest.png
    ...
  atlas.png
  manifest.json

assets/tilesets/town/
assets/tilesets/castle/
assets/tilesets/dungeon/
assets/tilesets/interior/

assets/characters/
assets/objects/
assets/ui/
assets/effects/
assets/battle/backgrounds/
```

1 chip = 1 source imageを基本にし、atlasはTrack Cでpackする派生物とします。

---

## 2. P0 — 最優先で作るmap chip

P0の目標は、placeholderなしで「フィールドを歩く → 町/城/洞窟へ入る → 室内/ダンジョンを歩く」までを成立させることです。

### 2.1 Overworld tileset

最低限必要:

```text
grass
forest
desert
mountain
water
swamp
bridge_horizontal
bridge_vertical
town_entrance
castle_entrance
cave_entrance
barrier
```

推奨variation:

```text
grass_variant_01
grass_variant_02
forest_variant_01
forest_variant_02
desert_variant_01
desert_variant_02
mountain_variant_01
mountain_variant_02
mountain_variant_03
```

animation候補:

```text
water  3〜4 frame
swamp  2〜4 frame
```

autotile優先:

```text
water / shoreline  bitmask-4 16 pattern
```

最初に1セットだけ作るなら、**overworldが最優先**です。

### 2.2 Town tileset

最低限必要:

```text
grass
dirt_road
stone_road
water
bridge
house_wall
house_roof
house_roof_edge
house_door_closed
house_door_open
fence
tree
flower
well
sign
shop_sign
inn_sign
healer_sign
```

追加候補:

```text
barrel
crate
lamp
bench
small_garden
stone_border
```

waterを使う町ではoverworldと同じくshoreline autotileを用意します。

### 2.3 Castle tileset

最低限必要:

```text
stone_floor
stone_floor_variant
wall
wall_edge
pillar
door_closed
door_open
stairs_up
stairs_down
throne
carpet
railing
```

追加候補:

```text
brazier
banner
statue
window
bookshelf
```

wall系はbitmask-4 autotile 16 patternを優先します。

### 2.4 Dungeon tileset

最低限必要:

```text
dungeon_floor
dungeon_floor_variant
wall
wall_edge
door_closed
door_open
stairs_up
stairs_down
barrier
```

追加候補:

```text
pit
crack
rubble
pillar
water_pool
moss_floor
bones
```

wallはautotile化を優先します。

### 2.5 Interior tileset

最低限必要:

```text
wood_floor
stone_floor
wall
wall_edge
counter
shelf
table
chair
bed
fireplace
door_closed
door_open
rug
```

追加候補:

```text
cupboard
pot
barrel
crate
bookshelf
window
plant
```

---

## 3. P0 — player / NPC sprite

map chipの次に必要です。

### 3.1 Hero

最低構成:

```text
4方向 × 2歩行frame = 8 frame
```

```text
hero_down_0
hero_down_1
hero_left_0
hero_left_1
hero_right_0
hero_right_1
hero_up_0
hero_up_1
```

将来候補:

```text
idle
attack
item/use
hurt
```

map editor/runtimeの最初の目的には歩行8frameで十分です。

### 3.2 mobile NPC archetype

優先順:

```text
villager_male
villager_female
soldier_guard
elder
merchant
priest_healer
mage
child
```

原則:

```text
1 archetype = 4方向 × 2歩行frame
```

P0では全員を作らず、まず以下4種でもplayableです。

```text
villager
soldier_guard
merchant
priest_healer
```

### 3.3 static / special NPC

```text
king
princess
innkeeper
shopkeeper
quest_npc
```

static NPCは1〜4方向の少数frameでも開始可能です。

---

## 4. P0 — map object / event sprite

現行gameplay event typeをvisualに対応させます。

現行event:

```text
npc
chest
sign
door
stairs / warp
boss
inn
shop
healer
quest_flag
```

最低限作る素材:

```text
chest_closed
chest_open
sign_generic
door_closed
door_open
stairs_up
stairs_down
warp_marker / warp_effect
shop_sign
inn_sign
healer_sign
quest_object_generic
```

`boss` はmonster spriteをそのままmap上に置く運用と、専用map tokenを置く運用の両方を許容します。

---

## 5. P1 — autotile / animationを充実させる

Track Cではanimationとexplicit bitmask-4 autotileが実装済みなので、素材側でも活用します。

優先autotile:

```text
water shoreline       16 pattern
castle wall           16 pattern
dungeon wall          16 pattern
interior wall         16 pattern
road edge             16 pattern  optional
```

優先animation:

```text
water                  3〜4 frame
swamp                  2〜4 frame
brazier / torch        3〜4 frame
fireplace              3〜4 frame
warp                    4〜8 frame
```

seam確認では3×3 repeat / neighboring previewを使い、単体chipだけで判断しません。

---

## 6. P1 — mapを単調にしないvariation

基本terrainと同じsemanticsのまま見た目だけ変えるvariationを作ります。

```text
grass 3〜5種
forest 2〜4種
desert 2〜3種
mountain 3〜5種
stone floor 2〜4種
wood floor 2〜3種
dungeon floor 3〜5種
wall damage / moss variation
```

variationは同一terrainでも別tile IDを与えます。

ランダム配置機能を将来追加しても、保存されるmap cellは最終的なtile IDを保持する方針が安全です。

---

## 7. P2 — UI素材

runtimeをゲームらしく見せるための素材です。

最低限:

```text
window_frame_9slice
cursor
menu_arrow_up
menu_arrow_down
selection_marker
```

状態icon候補:

```text
poison
sleep
silence
curse
buff
debuff
```

item/equipment iconはテキスト主体なら後回しで構いません。

---

## 8. P2 — battle visual / effect

monster本体40体は完成済みなので、次にbattle presentationを作る場合の候補です。

### battle backgrounds

```text
field
forest
desert
mountain
swamp
cave_dungeon
castle_interior
```

### effect

```text
physical_hit / slash
fire
ice
lightning
heal
poison
buff
debuff
warp
level_up
```

各effectは最初から大量frameにせず、3〜6frame程度の小セットから開始します。

---

## 9. P3 — polish / optional asset

```text
weather overlay: rain / snow / fog
screen vignette
water reflection
animated flag
animated torch
special quest object
boss arena decoration
opening / ending key visual
portrait / dialogue face
```

これらはP0/P1 completion後です。

---

## 10. 制作順

次の順で作ると、途中段階からeditor上で実用確認できます。

```text
1. overworld minimal tileset
2. overworld shoreline autotile + water animation
3. town minimal tileset
4. interior minimal tileset
5. castle minimal tileset
6. dungeon minimal tileset
7. hero 8 walk frames
8. NPC minimum 4 archetype
9. chest / sign / door / stairs / service signs
10. terrain/floor/wall variation
11. UI minimum set
12. battle backgrounds / effects
13. polish asset
```

**次に実際に作るべき素材は `overworld` map chip setです。**

---

## 11. P0完了条件

以下を満たしたら、素材面で「DQ1風の最小playable map」が成立したとみなします。

```text
overworld / town / castle / dungeon / interior の5 tilesetがある
各tilesetにmanifest.jsonとatlas.pngがある
現行terrainの主要種にvisual tileがある
hero 4方向歩行がある
npc / chest / sign / door / stairs / shop / inn / healerを画面上で表現できる
waterとwallの最低1系統でautotileを実用できる
water animationを実用できる
各map typeをplaceholderなしで1枚ずつ作れる
```

現行gameplay terrainとの対応確認対象:

```text
grass
forest
desert
mountain
water
swamp
bridge
town
castle
cave
barrier
stairs
floor
wall
```

---

## 12. 実装側との境界

素材制作とeditor実装を混同しません。

Track C hardeningとして別途残っているもの:

```text
stable ID allocator永続化
blank tile add
unknown-reference delete拒否
atlas drag / resize / row-column append
browser smoke/E2E
```

素材が先に増えても、これらのcode taskは未完のままです。

逆に、Track C hardening完了を待たずともsource chip PNGとmanifest作成は開始できます。

関連文書:

```text
doc/tileset-atlas-editor-spec.md
doc/progress.md
doc/monster-rendered-640.md
```
