# DQ1Editor 素材制作計画

最終更新: 2026-11-05 (JST)
対象: `master`

この文書は、monster 40体のpixel-art / high-detail生成完了後に、ゲームとして実際に画面を成立させるために次に作るvisual assetを整理する正本です。

[子供NPCの4方向歩行r001](./child-generated-r001.md)を制作しました。栗色の短髪、錆橙の上着、短い手足、帽子・持物なし。32px原稿8枚と完成32pxからの16px派生8枚、計16PNGのcandidateです。原画1版・英日プロンプト・変換と全補正を保存し、既存98件を保持して素材管理100件になりました。素材管理の固定100件制限は[10.57](./asset-library-capacity.md)で解消しました。セット検索・種類絞り込み・25件ずつのページ切り替えを追加し、選択したセットだけを読み込む方式と既存ID・個人メモを保持しています。王・姫と主人公の待機の両寸法を含む現行登録は106件です。[10.58の範囲確認](./static-special-npc-scope-r001.md)では王・姫を専用、残り3役を既存原稿の共用としました。[王の正面静止原稿](./king-generated-r001.md)を10.59で候補登録しました。[姫の正面静止原稿](./princess-generated-r001.md)も10.60で候補登録しました。

現在の大きな状況:

```text
monster pixel-art approved      40 / 40
monster large/640               40 / 40
monster rendered high-detail    40 / 40

overworld AIPaint r001          86枚 / 16px / candidate
method comparison r001         同じ16種類 × 2方式 × 2寸法 / candidate
overworld generated r001        不足4種 × 32px原稿/16px派生 / candidate
shoreline generated r001        静止16形状 × 32px/16px / candidate / 履歴保持
shoreline animation r001        16形状×4フレーム × 32px/16px / candidate / 追加48枠完了
road generated r001             道路16形状 × 32px/16px / candidate / 不足12形状+接続調整4形状
bridge generated r001           橋端部4方向 × 32px/16px / candidate / 静止f0・直線岸接続
swamp animation r001            沼3フレーム × 32px/16px / candidate / 追加2フレーム完了
grass dirt generated r001       境界14形状 × 32px/16px / candidate / 四隅指定・手動配置
grass desert generated r001     境界14形状 × 32px/16px / candidate / 四隅指定・手動配置
grass swamp generated r001      静止境界14形状 × 32px/16px / candidate / 水面・固定マスク
grass swamp animation r001      境界14+全面沼の15ループ × 32px/16px / candidate
entrance generated r001         町・城・洞窟3入口 × 32px/16px / candidate / 民家は別用途
town generated r001             最低18用途 / 各158枚 / candidate
interior generated r001         最低13用途 / 各72枚 / candidate
castle generated r001          最低12用途 / 各72枚 / candidate / 壁autotile1
dungeon generated r001         最低9用途 / 各52枚 / candidate / 壁・結界autotile2
hero generated r001             4方向8枠 / 各8枚 / 4ループ / candidate
villager generated r001         villager_male / 各8枚 / 4ループ / candidate
soldier generated r001          soldier_guard / 各8枚 / 4ループ / candidate
merchant generated r001         merchant / 各8枚 / 4ループ / candidate
priest generated r001           priest_healer / 各8枚 / 4ループ / candidate
最小人物40歩行枠               主人公8 + NPC4役32 / 各寸法の実ファイル検証済み
objects generated r001          新規4枚 + 再利用8用途 / 各寸法 / candidate
map object / event sprite       最小12用途candidate対応済み
minimum display maps           5地域×2寸法 / 補足10枚 / 14terrain・床・扉・全位相検証済み
torch generated r001            各4枚 / 600msループ1 / candidate
brazier generated r001          各4枚 / 600msループ1 / candidate
warp light generated r001       各4枚 / 800msループ1 / 静止マーカー別 / candidate
grass variation generated r001  各4ID / 32px4種類・16px3種類 / candidate
forest variation generated r001 各2種類 / 既存森林+疎林 / candidate
desert variation generated r001 各2種類 / 既存砂漠+弧状砂丘 / candidate
mountain variation generated r001 各3種類 / 既存山+双峰+稜線 / candidate
wood floor variation generated r001 各2種類 / 既存木床+節/木目 / candidate
dungeon floor variation generated r001 各3種類 / 既存2種+割れ目/摩耗 / candidate
dungeon wall variation r001      各50枚 / 基本16+損傷16+苔16+床2 / 壁autotile3 / candidate
castle wall variation r001       各50枚 / 基本16+損傷16+苔16+床2 / 壁autotile3 / candidate
P1 minimum/UI scope r001         最低candidate条件を制約付きで充足 / UI5用途・各13枚を方式確定
interior wall scope r001         同一床の間仕切り16状態を方式確定 / 設計履歴保持
interior wall autotile r001      木床・石床各16形状 / 各56枚 / 2rule / candidate
UI minimum r001                 5用途・各13枚 / 32px原稿・16px派生 / candidate
Battle background scope r001     640×480/320×240の配置方式を確定 / 設計履歴保持
Battle backgrounds r001         初回3+残り4=7題材 / 各寸法7枚・計14PNG / candidate
Battle effect scope r001         初回の配置・時間方式を確定 / 設計履歴保持
Battle effect basic r001         打撃・炎・回復各4コマ / 64px原稿・32px派生 / 計24PNG / candidate
Battle effect elements r001      氷・雷・毒各4コマ / 64px原稿・32px派生 / 計24PNG / candidate
Battle effect status scope r001 強化・弱化の仕様・配置・時間検証 / 原画0 / catalog86保持
Battle effect status r001       強化・弱化各4コマ / 64/32px / 計16PNG / candidate
Battle effect fullbody r001     ワープ・level_up各6コマ / 160/80px / 計24PNG / candidate
UI status icons r001            静的6用途 / 32/16px各6枚・計12PNG / candidate
female villager r001            4方向2コマ / 32/16px各8枚・計16PNG / candidate / catalog94
elder generated r001           4方向2コマ / 32/16px各8枚・計16PNG / candidate / catalog96
UI / effect                     UI最低5用途・状態6用途・戦闘最低10用途・map光candidate制作済み
```

フィールド用の旧86枚は実在し、水際・アニメーションもあります。2026-10-04の比較素材は生成版とAIPaint直接作画版を両方保持します。地域別の最低部材と主人公の歩行素材はcandidate制作済みで、村人の歩行素材もcandidate制作済みで、兵士もcandidate制作済みで、商人もcandidate制作済みで、僧侶・治療役もcandidate制作済みで、最小構成と補足配置の表示検証が完了し、松明4フレームもcandidate制作済みで、暖炉もcandidate制作済みで、篝火とワープ光4フレームもcandidate制作・表示検証済みです。現在の不足は [asset-missing-list.md](./asset-missing-list.md)、今回の比較と制作手順は [map-chip-method-comparison.md](./map-chip-method-comparison.md) に記録します。

---

## 1. 基本方針

### 1.1 標準制作ツールと表現形式

2026-10-04のユーザー指示により、このプロジェクトの今後の主な制作方式を「画像生成 → ドット化」に変更します。原画を生成し、対象チップ寸法へ縮小し、セットごとに決めたパレットへ減色して、ゲーム用の画素画像に仕上げます。

この原則はmap chip、character、NPC、object、UI icon、effect、monsterの新規素材と差し替え素材に適用します。

生成原画、英語プロンプトと日本語訳、切り出し座標、縮小・減色設定、パレット、変換スクリプト、個別PNG、Manifest、Atlas、配置見本、検証結果を保存します。ドット化後の輪郭・接続・色の修正には[AIPaint](https://github.com/TomTomYoung/AIPaint)を使えます。AIPaintを使った場合はcommit SHAと編集原稿・描画ジョブも保持します。

今回の生成版とAIPaint直接作画版は、比較記録としてどちらも残します。制作方式の選択を、各素材の正式採用や既存マップの自動差し替えとして扱いません。既存のAIPaint86枚と採用済みmonsterも保持し、新版が必要な場合は用途に対応する別版として制作します。

比較バッチは `assets/tilesets/method-comparison-r001/` です。生成は1回、AIPaintは初稿確認後に森林と岩を修正した試作なので、この比較を両方式の上限性能とはみなしません。今回の固定16色で消えた水面の模様などは、次の原画・パレット・減色設定で改善する対象です。

### 1.2 最初は16×16を基準にする

Track Cのtileset manifest仕様例に合わせ、P0のmap chipは以下を基準とします。

```text
logical tile size = 16 × 16
```

既存フィールドのlogical tile sizeは16×16です。今回の比較は32×32原稿と16×16派生の両方を保存します。制作方式の変更だけで、既存マップの寸法や既定tilesetを変更しません。新しいセットの寸法は用途ごとに明示します。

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

この最低構成・差分・水際16形状×4フレームは旧AIPaint r001に収録済みです。比較の生成版16種類に不足していた砂漠・沼静止画・縦橋中間部・結界は、生成補完r001の候補として追加しました。水際の静止16形状と追加48フレーム、道路16形状も生成候補として揃いました。橋端部4方向と道の接続も、直線岸・静止f0の候補として揃いました。沼も追加2フレームを制作し、3コマのループが揃いました。草／土の境界14形状と連続配置用の全面土派生もcandidateとして揃いました。草／砂漠の境界14形状と全面砂漠接続調整派生もcandidateとして揃いました。草／沼の静止境界14形状と全面沼接続調整派生もcandidateとして揃いました。草／沼境界の追加位相f1/f2と接続用全面沼も3コマ化しました。町・城・洞窟の入口候補も用途別に揃いました。生成版フィールドの統合candidateも各172枚で制作済みです。角の岸や橋下の水アニメーションは残っています。素材自体の未制作と、生成版への移行未完を区別して [不足台帳](./asset-missing-list.md) を参照します。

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

初期の歩行は8コマです。4つの特殊動作の共用範囲と次の待機原稿は[主人公の特殊動作の制作範囲](./hero-actions-scope-r001.md)を参照してください。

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
water shoreline       16 pattern×4 frames（旧版あり。生成版も64枠candidate制作済み）
castle wall           16 pattern（candidate制作済み）
dungeon wall          16 pattern（candidate制作済み）
interior wall         木床・石床の間仕切り各16 pattern（candidate制作済み。旧17壁部材は手動配置）
road edge             16 pattern（生成道路r001、町の土道・石道それぞれcandidate制作済み）
```

優先animation:

```text
water                  3〜4 frame
swamp                  2〜4 frame
brazier / torch        3〜4 frame
fireplace              3〜4 frame
warp                    4〜8 frame
```

上記animationの下限フレーム数は全てcandidateで充足しています。水は4コマ、沼と草／沼は3コマ、松明・暖炉・篝火・ワープは4コマです。暖炉は2×2部材×床2種の同期再生で、8定義を8種類の暖炉とは数えません。ワープ8コマや戦闘向け別演出は追加範囲です。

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

地形・床7系統の最低数はcandidateで充足しています。草原は32px4種類・16px3種類で、同寸法の同一画素を別種類に数えません。石床3種類は室内1・城内2で、全てが相互接続するという意味ではありません。壁の損傷・苔はダンジョン・城内それぞれ各16形状で制作済み。地域別展開の判断は[P1範囲確認r001](./p1-scope-r001.md)、今回の城内候補は[制作記録](./castle-wall-variation-generated-r001.md)を参照します。室内の同一床用間仕切りも木床・石床各16状態でcandidate制作済みです。既存外周の自動化・厚壁・地域別追加差分は別設計で、最低candidate条件全体は10.35で各接続・配置制約付きの充足を確認しました。正式採用・ゲーム適用は別判定です。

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

最低5用途は[UI最低5用途r001](./ui-basic-generated-r001.md)でcandidate制作・検証済みです。枠9部材＋記号4枚、32px原稿/16px派生各13枚。現行エディタのCSS/Canvas表示を保持し、9sliceはバッチ専用の配置定義とCanvas fixtureで確認しました。状態icon6用途も[追加状態アイコンr001](./ui-status-icons-generated-r001.md)で各6枚・計12PNGをcandidate制作済みです。品目icon・ゲームUI適用は別工程です。

---

## 8. P2 — battle visual / effect

monster本体40体は完成済みなので、次にbattle presentationを作る場合の候補です。

[戦闘背景の制作範囲r001](./battle-background-scope-r001.md)で、採用版pixel art40体と既存UIを使う初回方式を確定しました。初回3題材はfield / forest / cave_dungeon、640×480原稿と320×240派生です。10.38の初回3題材と10.39の残り4題材で、最低7題材をcandidate制作・検証済みです。effectの初回範囲は10.40で設計検証済みで、10.41の打撃・炎・回復はcandidate制作済みです。10.42の氷・雷・毒もcandidate制作済みです。10.43の範囲確認を経て10.44で強化・弱化を制作済み、10.45の範囲確認を経て10.46で全身ワープ・レベルアップも制作済みです。最低10用途・8collection・88PNGをcandidateで充足しています。large/640・高精細rendered/640を背景の基準寸法や同じ透明素材として扱いません。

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
1. 生成版overworldの不足地形4種・道路16形状・橋端部4方向はcandidate制作済み。入口3種と草／土・砂漠・沼境界もcandidate制作済み
2. 生成版水際16形状×4フレームと沼3フレームはcandidate制作済み。草原と土の境界14形状もcandidate制作済み。草原と砂漠の境界14形状もcandidate制作済み。草原と沼の静止境界14形状もcandidate制作済み。草／沼境界14形状と全面沼の3コマもcandidate制作済み。町の最低18用途もcandidate制作済み。城内の最低12用途もcandidate制作済み。次は5地域の最小構成マップ検証
3. town minimal tileset（candidate制作済み）
4. interior minimal tileset（candidate制作済み）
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

生成版の砂漠・沼静止画・縦橋中間部・結界は、[生成フィールド補完r001](./overworld-generated-r001.md)として制作し、素材管理へ32px/16pxの独立2コレクションを登録しました。全種の反復辺、橋の上下と水面辺、パレット、Manifest、実ブラウザでの表示・編集画面への受渡しを確認済みです。全8枚はcandidateで、既存マップへ自動採用していません。[生成水際r001](./overworld-shoreline-generated-r001.md)で静止16形状と各寸法の4近傍autotileを追加し、原画2系統からの変換・接続・実ブラウザ検証を保存しました。表示補助の草地は既存素材の再利用です。[生成水際アニメーションr001](./overworld-shoreline-animation-generated-r001.md)で48枠を追加し、各寸法の水際64枠と16ループ定義が揃いました。岸とf0を固定し、全位相の接続とブラウザ再生を検証しました。アニメーション版を独立2コレクションとして保持しています。[生成道路r001](./overworld-road-generated-r001.md)で不足12形状と比較版4形状の接続調整版を追加し、道路16形状が揃いました。新セット内の全接続辺と出口方向、全形状入り配置、実ブラウザ表示を検査しています。[生成橋端部r001](./overworld-bridge-generated-r001.md)で端部4方向と道・直線岸への接続を追加しました。原画2枚、反転派生、幅合わせ、横橋の接続調整8画素、川幅3/5/7マスの検証を保持しています。各寸法14枚は新規端部4枚・横橋調整版1枚・既存補助9枚です。橋端部の独立2コレクションを保持しています。[生成沼アニメーションr001](./overworld-swamp-animation-generated-r001.md)で既存f0に追加2フレームを制作し、300ms×3コマを登録しました。水面の固定マスク、土・草・外周の維持、全位相の反復とブラウザ再生を検証しています。沼の独立2コレクションを保持しています。[生成草／土境界r001](./overworld-grass-dirt-generated-r001.md)で境界14形状、全面土の接続調整版、既存草地A/Bを各寸法17枚へまとめました。四隅の材質を指定する16状態で、既存のN/E/S/W自動接続ブラシとは異なる手動配置用candidateです。全対応辺・対角の領域分離・全状態入り配置を検証しました。独立2コレクションを加え、この時点で素材管理は合計20コレクションでした。草／砂漠境界14形状を生成 → ドット化で制作しました。32px・16px各17枚は境界14枚、全面砂漠の接続調整1枚、既存草地A/Bの2枚です。四隅指定の手動配置用candidateとして独立2コレクションを追加し、この時点で素材管理は22コレクションでした。詳細は [生成草／砂漠境界r001](./overworld-grass-desert-generated-r001.md) を参照します。草／沼の静止境界14形状を生成 → ドット化で制作しました。各寸法17枚は境界14枚、全面沼の接続調整1枚、既存草地A/Bの2枚です。32px原稿・16px派生を独立2コレクションへ登録し、この時点で素材管理は24コレクションでした。詳細は [生成草／沼静止境界r001](./overworld-grass-swamp-generated-r001.md) を参照します。草／沼の境界14形状と接続用全面沼を300ms×3コマへ展開しました。各寸法47枚は、境界の追加28枚、既存沼位相の接続調整2枚、静止f0・草地の再利用17枚です。32px原稿・16px派生の独立2コレクションを追加し、この時点で素材管理は26コレクションでした。詳細は [生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md) を参照します。町・城・洞窟の入口候補を整理しました。町は3棟の新規生成、城は比較版の草地外周だけ調整、洞窟は比較版を再利用しています。32px・16px各6枚は入口3枚・草地A/B・比較用の民家です。独立2コレクションを加え、この時点で素材管理は28コレクションでした。詳細は [生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md) を参照します。[生成フィールド統合r001](./overworld-integrated-generated-r001.md) で統合し、その時点で30コレクションでした。町・室内・城内の独立各2セットを追加し、その時点で36コレクションでした。ダンジョンと主人公を追加し、主人公追加時点で40コレクションとなり、村人追加時点で42コレクションとなり、兵士追加時点で44コレクションとなり、商人追加時点で46コレクションとなり、僧侶追加時点で48コレクションとなり、物体追加時点で50コレクションでした。松明・暖炉・篝火・ワープ光を追加した時点で58コレクションでした。草原・森林・砂漠・山の差分を追加した時点で66コレクションでした。木床差分の追加時点で68コレクション、ダンジョン床差分を追加し現在は70コレクションです。町の最低18用途と室内の最低13用途はcandidate制作済み。城内の最低12用途もcandidate制作済み。最小構成と補足配置の表示検証が完了し、松明4フレームもcandidate制作済みで、暖炉もcandidate制作済みで、篝火とワープ光4フレームもcandidate制作・表示検証済みです。旧86枚を制作済みとして扱い、新方式の不足と完全な未制作を [asset-missing-list.md](./asset-missing-list.md) に分けて記録します。4地域の最低構成・主人公・最小NPC4役・物体12用途を保持し、5地域の最小構成マップ検証へ進みます。

---

### 10.1 草原と砂漠の境界: 制作済みcandidate

草／砂漠境界14形状を生成 → ドット化で制作しました。32px・16px各17枚は境界14枚、全面砂漠の接続調整1枚、既存草地A/Bの2枚です。四隅指定の手動配置用candidateとして独立2コレクションを追加し、この時点で素材管理は22コレクションでした。詳細は [生成草／砂漠境界r001](./overworld-grass-desert-generated-r001.md) を参照します。4生成原画の外角・直線・内角・対角から回転展開し、対角は砂地を分離、中央の草地を接続しました。既存の砂漠32px外周16画素を補正した別候補を用い、16pxは既存砂漠と画素一致します。土との16px比較、全対応辺・全形状入り配置、原画からの再現を確認しました。原画・英日プロンプト・変換設定・全変更画素・個別PNG・Manifest/Atlas・配置見本・検証記録を保存しています。

### 10.2 草原と沼の静止境界: 制作済みcandidate

草／沼の静止境界14形状を生成 → ドット化で制作しました。各寸法17枚は境界14枚、全面沼の接続調整1枚、既存草地A/Bの2枚です。32px原稿・16px派生を独立2コレクションへ登録し、この時点で素材管理は24コレクションでした。詳細は [生成草／沼静止境界r001](./overworld-grass-swamp-generated-r001.md) を参照します。4生成原画の外角・直線・内角・対角から回転展開し、対角では沼を分離して中央の草地を接続しました。全面沼f0の外周2pxを接続用に揃え、32pxで162画素、16pxで36画素を変更した別候補です。既存沼・沼本体アニメーションは保持しています。全対応辺と24×18配置の46,368画素、四隅の連結性、16pxでの草・土・水面との判別を確認しました。

草・泥・葦・外周を固定するマスクと、後続の生成位相を受け入れる水面マスクを保存しました。原画・英日プロンプト・全変更画素・変換設定・PNG・Manifest/Atlas・配置見本・検証記録を保持しています。静止f0だけであり、animationsとautotilesは0件です。四隅指定の手動配置用candidateです。

### 10.3 草／沼境界の水面アニメーション: 制作済みcandidate

草／沼の境界14形状と接続用全面沼を300ms×3コマへ展開しました。各寸法47枚は、境界の追加28枚、既存沼位相の接続調整2枚、静止f0・草地の再利用17枚です。32px原稿・16px派生の独立2コレクションを追加し、この時点で素材管理は26コレクションでした。詳細は [生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md) を参照します。生成11回から8原画を選び、位相差や片側の水たまりの動きが縮小で消えた初稿3枚も記録しました。静止f0と保存済み水面・固定マスクを保持し、草・泥・葦・外周の変化は0画素です。全9位相組合せの辺と24×18配置の412,704画素を照合しました。16pxでも全15ループが3種類の画素内容を持ち、内角・対角の両水たまりに変化が残ります。素材管理で全90コマ表示と配置全体の連続再生、編集画面の15定義と対角再生を確認しました。autotilesは0件、四隅指定の手動配置用です。

<a id="104-次バッチ-町城洞窟の入口用途の整理"></a>

### 10.4 町・城・洞窟の入口: 制作済みcandidate

町・城・洞窟の入口候補を整理しました。町は3棟の新規生成、城は比較版の草地外周だけ調整、洞窟は比較版を再利用しています。32px・16px各6枚は入口3枚・草地A/B・比較用の民家です。独立2コレクションを加え、この時点で素材管理は28コレクションでした。 単独民家cottageは町の記号に割り当てず、比較用として保持します。入口ID8・9・10と旧用途の対応はusage-map.jsonへ記録し、数値IDだけで既存マップを置換しません。城の外周変更は32pxで7画素・16pxで1画素、洞窟・民家・草地A/Bの8PNGは元ファイルと同一です。

全12PNG、16pxでの見分け、草地との28,416画素の接続、素材管理の全選択・配置、編集画面への受け渡しを確認しました。原画・英日プロンプト・変換・比較・検証記録は [生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md) を参照します。町・城・洞窟の内部tileset、通行・接触・遷移先は別工程です。

<a id="105-次バッチ-生成版フィールドの統合"></a>
### 10.5 生成版フィールドの統合（candidate制作済み）

生成版フィールドを32px原稿・16px派生の独立candidateへ統合しました。各172枚、代表94枚、31アニメーション、2種類の4近傍autotileを持ちます。344PNG中341枚は元ファイルと同一で、森と山の外周調整だけを別派生として記録しました。出典とID対応、全位相の接続、素材管理と編集画面を検証し、この時点で素材管理は30コレクションでした。選択元12バッチの出典を保存し、55の同一画素対応と13の旧候補を区別しました。元のcollection・ID・比較素材・既存マップは保持しています。詳細は [生成フィールド統合r001](./overworld-integrated-generated-r001.md) を参照します。

水際と道路はN/E/S/W 4近傍、土・砂漠・沼は四隅指定の手動配置です。静止橋と直線岸の隣接水全4位相、沼の全9位相組合せ、48×36配置の全12同時状態を含め、両寸法計2,112,384画素が保証対象で一致しました。橋下の水の静止、異なる角文脈の水際、角の岸・1マス両岸橋、3種交点、結界の草地遷移は残課題です。

全344画像の選択・反復表示、31ループの全コマ、配置全体の連続再生、編集画面への各172枚・31アニメーション・2自動接続定義を確認しました。統合candidateの制作と既定マップ切替・正式採用は別です。

<a id="106-次バッチ-townの最低部材"></a>

### 10.6 townの最低部材: 制作済みcandidate

町の最低18用途を、32px原稿・16px派生の独立candidateとして制作しました。各158枚、代表110枚、水16アニメーション、4種類の4近傍autotileを持ちます。各89枚を生成フィールド統合から再利用し、残り69枠は新規生成からの展開65枠と既存原画の木の再処理4枠です。この町バッチ完了時点の素材管理は32コレクションでした。 壁・屋根の辺・角・中央と窓差分、開閉扉、石道、柵、花、井戸、案内・店・宿・治療の看板、2×2マスの木を揃えました。完成建物の入口アイコンを建築部材へ割り当てていません。

建物の幅3・5・7マスと屋根・壁2〜3行の組み立て、5棟を含む町内配置を確認しました。両寸法で全道路・柵・土／石4方向・扉状態・水位相を含む1,492,560画素の接続検査と実画面検証を通しています。原画14枚、英日プロンプト、マスク、変換、出典IDを保存しました。詳細は [町の最低部材r001](./town-generated-r001.md) を参照します。

壁・屋根は矩形の南向き建物を手動で組む部材で、自動ブラシではありません。追加装飾6項目、通行・入場・サービス処理、正式採用・既存マップ切替は別工程です。

<a id="107-次バッチ-interiorの最低部材"></a>
### 10.7 interiorの最低部材: 制作済みcandidate

室内13用途を32px・16px各72枚として登録しました。生成原画12枚から、床2種、壁面、壁8形状×床2種、北壁の開閉扉×床2種、家具24部材×床2種、外側表示1枚を制作しました。素材管理は34コレクションです。詳細は [室内の最低部材r001](./interior-generated-r001.md) にあります。

5室の配置と扉2状態の接続222,624画素を検査し、複数マス家具は原画像への再組立てで確認しました。16pxでの判読のため、床の切出し範囲・材質別の階調調整と家具のアルファ閾値を記録しています。全144PNGの素材管理・編集画面への受渡しと32PNG取得を確認しました。

矩形・北壁扉の手動配置です。暖炉は静止画で、animations/autotilesは0です。多方向扉、壁の自動ブラシ、家具の回転、追加装飾、人物歩行素材との実寸比較、通行・接触・遷移設定と正式採用は別工程です。

<a id="108-次バッチ-castleの最低部材"></a>
### 10.8 castleの最低部材: 制作済みcandidate

城内12用途を32px・16px各72枚として登録しました。新規生成5原画・室内原画5枚の再利用から、床2、壁16、扉2、物体26部材×床2種を制作しました。壁の4近傍autotileは1定義、animationsは0です。素材管理は36コレクションです。詳細は [城内の最低部材r001](./castle-generated-r001.md) を参照します。

広間・階段室・小広間の38×28配置、扉両状態、手すりと絨毯の延長、両寸法206,688画素の接続を検査しました。実際の壁ブラシで16mask、配置全体の正順・逆順を確認しました。全144PNGの画面表示・各72枚とautotile1定義の受渡し・32PNG取得を確認しました。

扉は東西壁を手動差替えし、自動接続後に配置します。壁角の床色目地、床別の不透明物体、横方向だけの手すり、人物との実寸比較、追加装飾、通行・階段遷移・正式採用は後続です。

<a id="109-次バッチ-dungeonの最低部材"></a>
### 10.9 dungeonの最低部材: 制作済みcandidate

最低9用途を32px・16px各52枚として登録しました。新規原画2枚と再利用原画5枚から、床2、壁16、扉2、結界16、階段16部材を制作しました。壁と結界は独立したbitmask-4の2定義、animationsは0です。素材管理は38コレクションです。[制作記録](./dungeon-generated-r001.md) に原画・プロンプト・変換・検証を保存しています。

38×30配置、扉両状態、4組の階段再組立て、245,760画素の接続、2ブラシの全32mask・正順逆順・混在を検証しました。扉は東西壁用の手動差替え、階段は床別の2×2部品です。結界の通行・ダメージ、階段遷移、正式採用は後続です。

<a id="1010-次バッチ-主人公の歩行8フレーム"></a>
### 10.10 主人公の歩行8フレーム: 制作済みcandidate

4方向×2歩行フレームを32px原稿・16px派生の各8枚、各180ms×2コマの4ループとして登録しました。原画シート初回と修正版、英日プロンプト、透過マスク、切出し・減色・頭部固定の補正記録を保存しています。足元基準は32pxで(16,30)、16pxで(8,15)です。素材管理は40コレクションです。[制作記録](./hero-generated-r001.md) を参照します。

5地域の床・扉・階段との実寸比較、全16PNGの画素と透過、4方向の手動・時間再生、編集画面への受渡しを確認しました。透過人物の配置見本に前フレームが残る問題を修正し、回帰テストを追加しました。操作・移動速度・衝突・地形の重ね順・正式採用は後続です。

<a id="1011-次バッチ-村人の歩行8フレーム"></a>
### 10.11 村人の歩行8フレーム: 制作済みcandidate

最小NPC枠villagerにvillager_maleを割り当て、4方向×2コマ、32px原稿・16px派生各8枚を登録しました。各方向180ms×2コマの4ループです。緑のベスト・生成りの袖・丸い帽子で主人公と区別し、同じ足元基準に揃えました。原画初回と修正版、英日プロンプト、マスク、変換、主人公と5地域の比較を保存しています。素材管理は42コレクションです。[制作記録](./villager-generated-r001.md) を参照します。

全PNGの透過・足元・頭部固定、4ループと切替境界80件、画面表示・PNG保存・編集画面での全方向再生を確認しました。NPC移動AI・会話・サービス処理・正式採用は後続です。最小NPC4系統中1系統の候補制作が完了し、残る兵士・商人・僧侶は24歩行枠です。

<a id="1012-次バッチ-兵士の歩行8フレーム"></a>
### 10.12 兵士の歩行8フレーム: 制作済みcandidate

soldier_guardの4方向×2コマ、32px原稿・16px派生各8枚を登録しました。各方向180ms×2コマの4ループです。兜・胸当て・赤い服で既存人物と区別し、装備を含め1セル内へ収めました。原画1枚、英日プロンプト、マスク、変換、主人公・村人と5地域の比較を保存しています。素材管理は44コレクションです。[制作記録](./soldier-generated-r001.md) を参照します。

全PNGの透過・足元・頭部固定、4ループと切替境界80件、画面表示・PNG保存・編集画面での全方向再生を確認しました。巡回AI・通行制御・会話・戦闘・正式採用は後続です。最小NPC4系統中2系統が候補制作済みで、残る商人・僧侶は16歩行枠です。

<a id="1013-次バッチ-商人の歩行8フレーム"></a>
### 10.13 商人の歩行8フレーム: 制作済みcandidate

merchantの4方向×2コマ、32px原稿・16px派生各8枚を登録しました。各方向180ms×2コマの4ループです。黄土色の帽子・深緑の上着・左腰の革袋で既存人物と区別し、所持品を含め1セル内へ収めました。原画1枚、英日プロンプト、マスク、変換、主人公・村人・兵士と5地域の比較を保存しています。素材管理は46コレクションです。[制作記録](./merchant-generated-r001.md) を参照します。

全PNGの透過・足元・頭部固定、革袋の左右、4ループと切替境界80件、画面表示・PNG保存・編集画面での全方向再生を確認しました。移動AI・会話・売買サービス・正式採用は後続です。最小NPC4系統中3系統が候補制作済みで、残る僧侶・治療役は8歩行枠です。

<a id="1014-次バッチ-僧侶治療役の歩行8フレーム"></a>
### 10.14 僧侶・治療役の歩行8フレーム: 制作済みcandidate

priest_healerの4方向×2コマ、32px原稿・16px派生各8枚を登録しました。各方向180ms×2コマの4ループです。生成りの長衣と紫の肩布で既存人物と区別し、裾から靴の動きが見える形にしました。初回原画と姿勢修正後の原画、英日プロンプト、マスク、変換、既存4人物と5地域の比較を保存しています。素材管理は48コレクションです。[制作記録](./priest-generated-r001.md) を参照します。

全PNGの透過・足元・頭部固定・裾と足の位相差、4ループと切替境界80件、画面表示・PNG保存・編集画面での全方向再生を確認しました。最小NPC4役32枠と主人公8枠の各寸法40歩行枠を実ファイルで確認しました。移動AI・会話・治療サービス・正式採用は後続です。

<a id="1015-次バッチ-物体12用途の参照整理と不足4枠"></a>
### 10.15 物体12用途の参照整理と不足4枠: 制作済みcandidate

宝箱閉・開、転移マーカー、汎用イベント物体の新規4枠を32px原稿・16px派生へ登録しました。宝箱下部を共通化し、閉・開は静的な状態差分として扱います。原画3枚、英日プロンプト、24色の減色・透過・配置設定、再現手順、5地域比較を保存しました。素材管理は50コレクションです。[制作記録](./objects-generated-r001.md) を参照します。

既存の町看板4用途、地域別扉2用途、城内・ダンジョンの階段2用途は参照として保持しました。各寸法20バリエーションを、元Manifest・ID・PNG・1セルまたは2×2組立・背景の有無で検証しました。独立した新作atlasは4枚だけです。報酬・開封済み状態・接触・転移先・イベント発火・正式採用は別工程です。

<a id="1016-次バッチ-5地域の最小構成マップ検証"></a>
### 10.16 5地域の最小構成マップ検証: 表示candidate作成済み

フィールド・町・室内・城内・ダンジョンの各1枚を32px/16pxで作りました。18×14セルに既存地形・5人物・4物体を配置し、素材参照と重ね順を残す配置JSON、0 msを焼き込む現行エディターv1互換JSON、4位相PNGとブラウザー検証を保存しました。新規素材はなく50コレクションを維持します。[検証記録](./minimum-region-maps-r001.md) を参照します。

全40位相の画素一致、背景込み部材と透過重ね、扉・階段の組立、water/wall接続、全2,520セルのエディター往復を確認しました。現行v1は素材参照・レイヤー順・アニメーションを保持しないため、配置JSONを正本として残します。主要terrainすべての複合配置は未検証で、素材P0全体の完了判定は保留です。移動・衝突・イベント・正式採用は別工程です。

<a id="1017-次バッチ-地形と状態の補足配置検証"></a>
### 10.17 地形と状態の補足配置検証: 表示candidate検証済み

砂漠・沼・縦横橋、町の柵・水辺、室内・城内・ダンジョンの床2種と開閉扉を配置しました。5地域×2寸法の10枚、扉状態別の静止export18件、合成64PNGを保存しています。主要terrain 14種の実配置対応、水4×沼3の12組、全外部隣接辺136万3,200画素、実ブラウザー表示、エディター往復8,160セルを検証しました。[記録](./terrain-state-maps-r001.md) を参照します。前回の町建物も、壁上段を加えて最小2段の正面へ補正しました。

最小構成の素材P0はcandidateの表示範囲で充足と判定します。移動・衝突・イベント、元の参照を保持するエディター往復、正式採用は別工程です。斜め内角・角の岸・1マス橋・橋下水アニメーション・corner自動ブラシの未対応は維持します。

<a id="1018-次バッチ-松明4フレーム"></a>
### 10.18 松明4フレーム: 制作済みcandidate

組込み画像生成1回の透明シートから、32px原稿・16px派生の各4枚を制作しました。支持部をf0へ固定し、炎が異なる4コマを150 msずつの600 msループとして登録しました。原画・英日プロンプト・切り出し・減色・透過・支持部の変更座標と再現手順を保存しています。素材管理は52コレクションです。[制作記録](./torch-generated-r001.md) を参照します。

再生成46ファイル、支持部固定、透過・余白、全8PNG保存、全コマCanvas、時間再生、5地域×4位相×2寸法の背景合成と編集画面再生を確認しました。立て松明の表示候補で、照明・ダメージ・接触・ゲームへの適用・正式採用は別工程です。

<a id="1019-次バッチ-暖炉4フレーム"></a>
### 10.19 暖炉4フレーム: 制作済みcandidate

木床・石床の2×2暖炉を4コマ化し、32px/16px各32部材・8ループを登録しました。既存f0を画素一致で保持し、生成原画の炉内部分だけを合成しました。炉内矩形外と床接続3,072画素を固定しています。原画・英日プロンプト・処理設定・変更画素・129ファイルの再現一致を保存しました。[制作記録](./fireplace-generated-r001.md) を参照します。素材管理は54コレクションです。

全64PNG保存、選択・反復Canvas各64件、2×2部材の同期再生、編集画面の各8ループを確認しました。元の静止暖炉とManifestは変更していません。

<a id="1020-次バッチ-篝火4フレーム"></a>
### 10.20 篝火4フレーム: 制作済みcandidate

器付き篝火の透過原画を組込み画像生成1回で制作し、32px原稿・16px派生の各4枚へ変換しました。器と支持部をf0共通化し、炎が異なる4コマを150ms×4の600msループへ登録しています。16pxは縮小時の炎と器の混色も補正し、器の画素を共通化しました。原画・英日プロンプト・設定・変更画素・再現手順は [制作記録](./brazier-generated-r001.md) を参照します。素材管理は56コレクションです。

再生成47ファイル、全8PNG保存、選択・反復Canvas、5地域×4位相×2寸法の合成、時間再生と編集画面を検証しました。独立した透過1セルの表示候補で、照明・ダメージ・接触・正式採用は別工程です。

<a id="1021-次バッチ-ワープ4フレーム"></a>
### 10.21 ワープ4フレーム: 制作済みcandidate

既存の静止転移マーカーを変更せず、重ねるワープ光だけを画像生成→ドット化で32px原稿・16px派生の各4枚に制作しました。透過1セル、中心基準(16,16)/(8,8)、200ms×4の800msループで独立2コレクションに登録し、素材管理は58コレクションです。[制作記録](./warp-generated-r001.md) を参照します。

原画・英日プロンプト・切り出し・縮小・減色・透過設定・パレット・Manifest/Atlas・再現スクリプトを保存しました。53ファイル再現、余白と中心位置、静止マーカーのハッシュ保持、全8PNG保存、全コマ表示・時間再生、5地域×4位相×2寸法の光のみ／マーカーのみ／重ね表示の合成、編集画面再生を検証しました。転移先・発火条件・当たり判定・ゲームへの適用・正式採用は別工程です。

<a id="1022-次バッチ-草原差分の最低3種類"></a>
### 10.22 草原差分の最低3種類: 制作済みcandidate

既存grass_a/bを保持し、新規草むらC・若草斑Dを画像生成→ドット化で制作しました。既存A/Bは16pxで同一画素だったため、新規2種を追加し、32px4種類・16px3種類の見た目を揃えました。各4IDの独立candidateを追加し、素材管理は60コレクションです。[制作記録](./grass-variation-generated-r001.md) を参照します。

原画2枚・英日プロンプト・RGB中央値移動と色差拡大・減色・外周固定設定・全変更画素・個別PNG・Manifest/Atlas・再現スクリプトを保存しました。既存4PNGのバイト保持、39ファイル再現、全組合せと混在配置の辺40,992画素、3×3反復、全8PNG保存・表示、編集画面受渡しとPNG出力を検証しました。terrain/passableの推測・ゲーム適用・正式採用は別工程です。

<a id="1023-次バッチ-森林差分の最低2種類"></a>
### 10.23 森林差分の最低2種類（candidate制作・表示検証済み）

既存森林1種をバイト保持し、新規疎林1種を画像生成→ドット化で32px原稿・16px派生へ追加しました。両寸法で2種類の異なる画素内容を持つ静止candidateです。既存森林6色へ減色し、外周32px2画素・16px1画素を既存森林へ固定。既存草原A/Bと森林全組合せの接続を検証しました。

原画・英日プロンプト・変換設定・外周補正全画素・PNG・Manifest/Atlas・30ファイル再現を保存。3×3反復・24×18混在配置・全4PNG保存・素材管理・編集画面の受渡しとPNG書出しを実Chromiumで検証しました。素材管理62コレクション。[制作記録](./forest-variation-generated-r001.md) を参照します。通行・遭遇率・ゲーム適用・正式採用は別工程です。

### 10.24 砂漠差分の最低2種類（candidate制作・表示検証済み）

既存砂漠1種をバイト保持し、新規弧状砂丘1種を画像生成→ドット化で32px原稿・16px派生へ追加しました。両寸法で2種類の異なる画素内容を持つ静止candidateです。既存砂漠2色へ減色し、外周32px2画素・16px1画素を既存砂漠へ固定。全組合せと混在配置の接続を検証しました。

原画・英日プロンプト・変換設定・外周固定記録・PNG・Manifest/Atlas・30ファイル再現を保存。3×3反復・24×18混在配置、全4PNG保存、素材管理・編集画面の受渡しとPNG書出しを実Chromiumで検証しました。素材管理64コレクション。[制作記録](./desert-variation-generated-r001.md) を参照します。通行・遭遇率・ゲーム適用・正式採用は別工程です。

### 10.25 山差分の最低3種類（candidate制作・表示検証済み）

既存山1種をバイト保持し、新規双峰・幅広い稜線の2種を画像生成→ドット化で32px原稿・16px派生へ追加しました。両寸法で3種類の異なる画素内容を持つ静止candidateです。既存山9色へ減色し、外周32px2画素・16px1画素を既存山へ固定。草原A/Bへの接続と全9組合せ、混在配置を検証しました。

原画（稜線の初回と改版を含む）・英日プロンプト・変換設定・外周固定記録・PNG・Manifest/Atlas・35ファイル再現を保存。3×3反復・24×18混在配置、全6PNG保存、素材管理・編集画面の受渡しとPNG書出しを実Chromiumで検証しました。素材管理66コレクション。[制作記録](./mountain-variation-generated-r001.md) を参照します。通行・遭遇率・ゲーム適用・正式採用は別工程です。

### 10.26 床差分の棚卸しと不足分の確定（検証済み）

室内・城内・ダンジョンの6Manifest・392枠から、基本床12PNGを集計しました。壁・家具・階段等380枠は除外。両寸法とも石床3種類、木床1種類、ダンジョン床2種類で、同一画素の重複はありません。城内石床2種類とダンジョン床2種類はそれぞれ相互接続します。室内石床と城内石床は境界画素が一致しないため、別の接続系統として扱います。

目標の最低数に対して石床は達成、木床・ダンジョン床は各1種類不足です。[棚卸し記録](./floor-inventory-r001.md) に出典・SHA・全組合せの接続差分・反復/混在画像・ブラウザ検証を保存しました。既存素材・マップ・66コレクションを保持しています。

### 10.27 木床差分の最低2種類（candidate制作・表示検証済み）

室内の既存wood_floorをバイト保持し、節と木目の新規1種を画像生成→ドット化で32px原稿・16px派生へ追加しました。両寸法で2種類の異なる画素内容を持つ静止candidateです。既存板目に合わせ、外周・中央の横継ぎ目・既存の最暗色の板端を固定。32pxでは節と木目、16pxでは簡略化された木目の筋で区別でき、単なる色置換ではないことを画素検査しました。

原画・英日プロンプト・変換設定・固定マスク・補正全画素・PNG・Manifest/Atlas・31ファイル再現を保存。全組合せの辺、3×3反復・24×18混在配置、全4PNG保存・編集画面の受渡しと書出しを検証しました。素材管理68コレクション。[制作記録](./wood-floor-variation-generated-r001.md) を参照します。家具の合成チップ・既存マップ適用・通行・正式採用は別工程です。

### 10.28 ダンジョン床差分の最低3種類（candidate制作・表示検証済み）

既存dungeon_floorとdungeon_floor_variantの2種類をバイト保持し、割れ目と摩耗が異なる新規1種を画像生成→ドット化で32px原稿・16px派生へ追加しました。両寸法で3種類の異なる画素内容を持つ静止candidateです。既存床の外周32px2画素・16px1画素と色集合を維持し、縮小後も内側の模様で区別できます。単なる一括色置換ではないことを画素検査しました。

原画・英日プロンプト・変換設定・外周固定マスク・補正記録（両寸法0画素）・PNG・Manifest/Atlas・35ファイル再現を保存。全9組合せの辺、3×3反復・24×18混在配置、全6PNG保存・素材管理・編集画面の受渡しと書出しを検証しました。素材管理70コレクション。[制作記録](./dungeon-floor-variation-generated-r001.md) を参照します。階段等との合成・既存マップ適用・通行・正式採用は別工程です。

### 10.29 壁の損傷・苔差分に向けた棚卸しと方式整理（検証済み）

町・室内・城内・ダンジョンの8Manifest・708枠を調べ、基本壁116PNG、窓付き壁6PNG、その他586枠を区別しました。1寸法あたり町9部材、室内17部材（壁面1+周囲8×床2種）、城内16形状、ダンジョン16形状です。町・室内の壁autotileは0、城内・ダンジョンは各1定義です。形状や床合成の違いを損傷・苔の別系統に数えません。専用の損傷・苔セットは未登録です。

原画3系統の出典とGit blob・変換記録を整理しました。大きな原画は取得経路の制約で今回再デコードせず、実画素確認は完成PNG・Atlasで行いました。167依存ファイルを固定し、166ファイルの棚卸し証跡を再現。全対応辺71,904画素、基本壁と窓の全122PNG保存・書出し、8コレクションの実ブラウザ表示を検証しました。[棚卸し記録](./wall-inventory-r001.md) を参照します。

室内は壁面位置が方角で変わり、全形状共通の安全な重ね領域は0画素です。城内・ダンジョンは中央32pxで480画素、16pxで120画素が全16形状で共通。共通中央だけを変更して16形状へ合成する方式を次バッチに採用します。検証用マゼンタ表示は保護範囲の図で、制作素材ではありません。

### 10.30 ダンジョン壁の損傷・苔差分（candidate制作・表示検証済み）

既存ダンジョン壁16形状と床2種をバイト保持し、画像生成→ドット化で損傷・苔の原画を各1系統制作しました。編集可能範囲は32pxでx=4..27、y=4..23、16pxでx=2..13、y=2..11。各形状の範囲外は元PNGと完全一致し、外周・接続口・壁面の縁・床を保持します。32pxでは亀裂の縁、16pxでは簡略化した斜めの亀裂と緑の苔が残ります。

各寸法は基本16+損傷16+苔16+床2の50枚、うち新規32枚・再利用18枚。既存ID0/1の床、ID10..25の基本壁を引き継ぎ、損傷ID100..115・苔ID200..215を独立candidate内へ割り当てました。各系統16形状のautotileを3定義とし、混在は対応maskの手動配置で検証。現行ブラシは選択ruleのmemberのみを接続相手とするため、異なるrule間の自動接続は完了範囲に含めません。

原画・英日プロンプト・変換設定・補正全画素・PNG・Manifest/Atlas・146ファイル再現を保存。全系統組合せの対応辺と床接続、反復・混在配置、全100PNG保存・編集画面書出し・各ruleの壁ブラシ本体を検証しました。素材管理72コレクション。[制作記録](./dungeon-wall-variation-generated-r001.md)を参照します。素材編集画面の確認は定義と素材選択で、ブラシ描画UIの検証ではありません。城内・町・室内への流用、壁面の大欠損、窓/扉との合成、既存マップ切替・通行・正式採用は別工程です。

### 10.31 壁差分の他地域展開とP1残項目の範囲確認（検証済み）

72コレクションのManifest、664PNGとAtlas、931依存ファイルを基準commitへ照合しました。地形・床7系統の最低種類数、主要6動作の下限フレーム、城内・ダンジョンの基本壁と町の土道・石道16状態はcandidateで充足しています。室内壁は壁面1+周囲8×床2種の17部材で、16状態autotileは未制作です。窓/扉合成・異ruleの自動接続・他地域の損傷/苔を今回の完了へ含めません。

壁差分は、共通中央480/120画素と既存接続辺27,648画素を確認できた城内へ次に展開します。町は窓と正面部材、室内は方角別の壁面と床合成に合わせた別設計が必要なため、このバッチへ一括投入しません。他地域全てへの展開をP1の必須総数へ自動加算もしません。[範囲・根拠・再現記録](./p1-scope-r001.md)に判定を保存しました。新規生成・素材追加・catalog変更はなく、72コレクションを保持します。

### 10.32 城内壁の損傷・苔差分（candidate制作・表示検証済み）

既存castle-generated-r001の基本壁16形状（ID10..25）と石床2種（ID0/1）を各寸法でバイト保持しました。元32px壁を参照し、画像生成→ドット化で損傷・苔を新規制作。損傷は初稿の細い亀裂が16pxで弱くなるため、太い暗色の芯へ再生成し、初稿も原画・設定・比較画像付きで保持しました。

編集範囲は32pxのx=4..27、y=4..23、16pxのx=2..13、y=2..11。範囲外は各形状の元PNGと一致し、壁面の縁・接続口・床目地を保持しています。城内7色を基本に苔色3色を追加。16pxは完成32pxからBOX縮小・減色し、元16pxの保護範囲を復元しました。基本・損傷・苔を両寸法で区別できます。

各寸法50枚は基本16+損傷16+苔16+床2（新規32・再利用18）。ID0/1、10..25、損傷100..115、苔200..215を独立candidateへ登録。bitmask-4は3定義、animationsは0。異rule間は対応maskの手動配置です。

原画3枚（採用2・初稿1）・英日プロンプト・変換設定・全補正座標・PNG・Atlas/Manifest・149ファイル再現を保存。対応辺と混在配置328,416画素、全100PNG保存・編集画面書出し、各ruleのブラシ本体、回帰・実ブラウザを検証しました。素材管理74コレクション。[制作記録](./castle-wall-variation-generated-r001.md)を参照します。町/室内、窓/扉合成、大欠損、異rule自動接続・ゲーム適用・正式採用は別工程です。

### 10.33 室内壁16状態の配置方式と制作範囲（方式確定時の記録・素材制作は10.34）

既存の北辺と南辺は同じmask10、東西辺は同じmask5になっても画像が異なるため、周囲8部材をそのままbitmask-4へ読み替えません。既存17壁部材・床・外側・北壁扉を保持し、同一床の両側に置く幅1セルの間仕切りを木床・石床各16形状として独立制作します。

32pxの中央[8,8,24,24)と幅16pxの接続腕、16pxの中央[4,4,12,12)と幅8pxの腕を採用。孤立・端・縦横・角・T字・十字を扱います。床は壁領域外の全画素を保持。旧外周と扉・別床へは1セル以上の床を空け、異ruleを自動接続しません。内外判定・厚壁・斜め内角・間仕切り用扉は別工程です。

基準PR #82の64依存ファイル、既存48PNG、矩形部屋と扉55,488辺画素、設計区分49,152境界位置、実ブラシ64maskケース・320異種隣接ケース・1,300セル正逆配置を検証しました。検査図は新規素材ではなく、今回はcatalog74件と元PNG/Manifestを保持しています。[方式確定記録](./interior-wall-scope-r001.md)を参照します。

### 10.34 室内間仕切り16状態（candidate制作・表示検証済み）

[次バッチ定義](../assets/production/interior-wall-scope-r001/next-batch.json)に従い、interior-wall-autotile-generated-r001を制作しました。組込み画像生成で石積み材質1系統を新規生成し、木床・石床各16形状へ合成。元ID0..3・10..17・30..37・50..53の24部材/寸法をバイト保持し、新規間仕切り100..115/200..215と合わせ各56枚（計112PNG）です。独立candidate2コレクション、bitmask-4各2定義、animations0、user_approved=false。素材管理は76コレクションです。

原画・実送信英日プロンプト・切出し/縮小/減色条件・形状マスク・全補正座標/RGBA・PNG・Atlas/Manifest・配置見本・259ファイル再現を保存しました。16pxは完成32pxからBOX縮小・共通16色減色し、床の保護領域を元16pxへ復元。材質接続の35画素、32px形状整形の2,216画素を記録し、保護床は不一致0でした。

全対応口・全mask配置・閉開扉を含む接続辺427,584画素、実ブラシ128maskケース・640異種隣接ケース・1,300セル正逆配置を検証。全112PNGの保存・編集画面書出し、閉開の実読込/描画、関連Node111件・静的検査が成功しました。開扉は検証時だけcatalog応答を別の保存済みsampleへ向けるfixtureです。標準見本は閉扉、開閉切替UIは追加していません。[制作記録](./interior-wall-autotile-generated-r001.md)を参照します。

既存外周・扉・別床と1セル以上の床間隔を空け、同ruleだけで接続します。対象セルの上書きガードはなく、2×2塗り潰しは中央に床が残る線状の間仕切りです。外周壁の自動化、厚壁、別床間接続、多方向扉、損傷・苔、ゲーム適用・正式採用は別工程です。

### 10.35 P1最低条件の再確認とP2 UI初回制作範囲（検証・範囲確定済み）

PR #84反映後の76Manifest、対象860PNG/Atlas、1,068依存ファイルを基準へ照合しました。75 tilesetの定義・意味往復、28 autotileと86 animation、地形・床7系統の実RGBA種類数を確認し、P1最低candidate条件を各接続・配置制約の範囲で充足と判定しました。室内は同一床内の間仕切り16状態で、旧外周17壁部材は手動のままです。

外周自動化・厚壁・異rule接続・町/室内の損傷/苔・新窓/扉・上限種類数までの拡張は別設計。最低候補の充足と、正式採用・ゲーム適用は別判定です。現行36 HTML/srcではUIはCSS/Canvasであり、ゲーム用画像9sliceローダーやUI collectionはありません。素材管理は固定寸法tilesetと1セル1 tile_idの平面sampleを扱います。

UI最低5用途を原画4題材、枠9部材＋右cursor/上矢印/下矢印/選択マーカーの4枚、各寸法13枚として確定しました。下矢印は上矢印の反転派生。9sliceは角を固定し辺/中央をセル単位で反復、最小3×3セル。13枚のメモリ内Manifestとsampleを現行validatorで確認し、形状12配置・213,760座標の設計検査、関連Node27件・静的検査が成功しました。画像生成・素材追加・catalog変更は0件です。[調査・次バッチ・再現記録](./p1-minimum-ui-scope-r001.md)を参照します。

### 10.36 UI最低5用途のcandidate制作（制作・検証済み）

[確定済み仕様](../assets/production/p1-minimum-ui-scope-r001/next-batch.json)に従い、`assets/ui/ui-basic-generated-r001/` を制作しました。組込みimage_genで枠・右cursor・上矢印・中空の四隅マーカーの原画4点を生成。枠9部材＋記号4枚を32px原稿/BOX16px派生の各13枚、計26PNGへ変換しました。下矢印は完成上矢印の反転。独立candidate2コレクション、共通8色、alpha0/255、透明RGB0、animations/autotiles0、user_approved=false、素材管理78件です。

ID0..8はNW/N/NE/W/C/E/SW/S/SE、ID9..12は4記号。Atlasは4×4セル、枠全体は96×96/48×48。余白2/1px、枠帯4/2px、記号範囲・透明中央を保持。9sliceは角固定・辺/中央の整数セル反復、最小3×3セルです。平面sampleは8×6セルで全13部材を表示し、会話/メニュー/勇者との重ね表示は専用Canvas fixtureで確認しました。文字はfixtureで描画し、素材PNGへ焼き込みません。

実送信英日プロンプト・原画全4版・変換設定・8色パレット・全補正座標/RGBA・PNG・Manifest/Atlas・sidecar・見本・再現スクリプトを保存。121出力のバイト再現、12配置213,760座標と接続13,056画素、記号の形状・透明性を検証。Chromiumで全26PNG保存・全26編集画面書出し、12枠＋24合成の画素一致、原寸/3倍・3背景の12表示条件を確認しました。関連Node111件・静的検査成功。全体CIはPR本文へ記録します。[制作・検証記録](./ui-basic-generated-r001.md)を参照します。

`ui-layout.json` はバッチ専用定義で、現行アプリにゲームUIの画像9sliceローダーを追加していません。任意px幅・小数倍、点滅、状態/品目icon、エディタ装飾置換、正式採用・ゲーム適用は別工程です。

### 10.37 P2戦闘背景の制作範囲確認（検証・範囲確定済み）

PR #86反映後の基準で115依存ファイルを照合し、採用版40PNGを実測しました。48×48が38体、64×64が2体で、6体には半透明alphaがあります。large/640は採用版からの整数拡大、rendered/640は高精細の別系統です。large/rendered各40登録はManifest・Git treeを照合したもので、今回の全画像実測対象ではありません。現行36 HTML/srcとcatalogには戦闘背景の専用consumerがなく、battle_idはイベントmetadataです。

背景は4:3の640×480原稿/320×240派生、人物は採用版を2倍/原寸、UIは32px/16pxで配置します。320座標で地平線相当y72、中央の静かな範囲[96,80,224,160)、接地基準y152（飛行/浮遊タグはy132）、下部UI[16,168,304,232)を定義。人物下端は可視alphaの下端で、ゲーム当たり判定ではありません。初回3題材は草原・森林・洞窟、残る砂漠・山・沼・城内は後続とします。

長方形の全景PNGを固定サイズtilesetとして保管し、各3枚のAtlas/Manifest/sampleを2寸法へ分ける方式です。専用のbattle-layout sidecarはバッチ合成用で、戦闘runtimeが解釈する新形式ではありません。素材管理のgallery/detailは縦横比を保持しますが、tileset編集画面の一覧サムネイルと反復表示は正方形に変形します。正本確認はPNG・Atlas・編集canvas・専用fixtureで行い、長方形回転は既存の拒否動作を維持します。

色帯fixtureで人物80配置・7題材共通560境界ケース、240合成を確認。Chromium/Pillow間では210合成が画素完全一致、30合成は既存半透明画素だけRGB最大1の丸め差で、alpha・UI・範囲外は一致。fixture全6PNG保存・全6編集画面書出し、82出力の再現、関連Node75件・静的検査が成功しました。今回の色帯は完成背景ではなく、生成後の構図・配色・視認性は次工程で判定します。[調査・計画・検証記録](./battle-background-scope-r001.md)を参照します。

### 10.38 戦闘背景初回3題材のcandidate制作（制作・検証済み）

[確定済み仕様](../assets/production/battle-background-scope-r001/next-batch.json)に従い、`assets/battle/backgrounds/battle-background-basic-generated-r001/` を制作しました。field / forest / cave_dungeonを組込みimage_genで各1原画生成し、4:3の切出し→BOX640×480→共通32色減色→完成原稿からBOX320×240→同パレット減色で計6PNGを作成。全面alpha255、animations/autotiles0、独立candidate/user_approved=false、2 collection追加後80件です。

ID0/1/2は草原/森林/洞窟。各背景全体を1つの長方形tileとし、Atlasは1列×3行（640×1440/320×720）、平面sampleは1×3セルです。既存人物・UI・文字を背景PNGへ焼き込まず、バッチ専用のbattle-layout sidecarとプレビューで別合成します。採用版40体・UI・既存アプリの118依存ファイルを基準Git blob/SHA256へ照合しました。

無変更原画3版・実送信英語プロンプトと日本語訳・切出し/縮小/減色条件・32色パレット・全6段階1,021,421変更画素の座標/前後RGBA・PNG・Manifest/Atlas/production/sample・配置定義・見本を保存。141出力のバイト再現、80人物位置×3題材の240境界ケース、240合成×UIあり/なしの480描画を検証しました。412描画は完全一致、68描画は既存半透明画素だけRGB/channel最大1の丸め差で、alpha・UI・範囲外は一致。全6PNG保存・全6編集画面書出し、原寸/整数2倍、UI/人物切替18条件、関連Node73件・静的検査が成功しました。全体CIはPR本文へ記録します。[制作記録](./battle-background-basic-generated-r001.md)を参照します。

320px全40体の3題材一覧、640pxの小型・横長・浮遊・大型、実ブラウザ画面を目視確認。中央は平坦な地面、幹/柱は左右、敵・UIの非重複を保持します。地平線/床壁の水平基準はy72/144、原画の草・岩の輪郭には自然な起伏があります。緑系の細い敵は草原で色相差が小さく、既存輪郭線を含めて確認しました。視認性確認は今回の単体配置・固定背景で、任意の戦闘演出の保証ではありません。

素材管理gallery/detailは縦横比を保持します。tileset編集の一覧/反復は正方形に変形し、90度回転は拒否される既存制約を記録。PNG・Atlas・編集canvas・専用プレビューが正本です。640pxを一般画像変換の512px上限へ通しません。遭遇地域・当たり判定・戦闘ロジック・正式採用は別工程です。

### 10.39 戦闘背景の残り4題材（candidate制作・検証済み）

`assets/battle/backgrounds/battle-background-remaining-generated-r001/` にdesert / mountain / swamp / castle_interiorを制作しました。組込みimage_genの原画4点→4:3切出し→BOX640×480→今回4題材共通32色減色→完成原稿からBOX320×240→同パレット減色。各寸法4枚・計8PNG、全面alpha255、独立candidate2コレクション、catalog82件、animations/autotiles0、user_approved=falseです。

新バッチ内ID0/1/2/3、1列×4行Atlas（640×1920/320×960）、平面1×4 sample。初回3題材の183ファイルと配置条件をバイト保持しました。301依存ファイルを基準Git blob/SHA256へ照合し、既存採用版40体・UI・36 HTML/src等も保持。新パレットは今回4題材にだけ適用し、7背景の原寸比較画像を保存しました。

砂丘・山の大岩・沼の水/葦・城内の柱は遠景または左右へ寄せ、中央の静かな人物領域と足元・UI余白を継承。沼の中央は乾いた平地です。地平線/床壁の水平基準y72/144付近には自然な輪郭の起伏があります。背景に文字・人物・UI・新しい人物影を焼き込まず、独立レイヤーのプレビューで確認します。

無変更原画全4版・実送信英語プロンプトと日本語訳・変換設定・32色パレット・全8段階1,371,812変更画素の座標/前後RGBA・Manifest/Atlas/production/sample・配置定義・全40体見本・185出力再現を保存。40体×4題材×2寸法の320配置とUIあり/なし640描画を検証しました。552描画は完全一致、88描画は既存半透明画素だけRGB/channel最大1、alpha/UI/範囲外差分0。全8PNG保存・全8編集書出し、24表示切替、原寸/整数2倍、関連Node73件・静的検査成功。全体CIはPR本文へ記録します。[制作記録](./battle-background-remaining-generated-r001.md)を参照します。

長方形の一覧サムネイル/反復表示が正方形へ変形する既存制約、90度回転拒否、一般画像変換512px上限は保持。PNG・Atlas・編集canvas・専用プレビューを正本とします。最低7背景のcandidate充足であり、複数敵・遭遇地域・戦闘処理・正式採用を完了した判定ではありません。

### 10.40 戦闘effectの初回制作範囲（棚卸し・設計検証済み）

[制作範囲r001](./battle-effect-scope-r001.md)と `assets/production/battle-effect-scope-r001/` に10用途の棚卸し、配置/再生条件、次バッチ定義、検証fixtureを保存しました。基準はPR #89反映後のmaster。新規エフェクト原画・production素材・collection追加は0で、catalog82件を保持しています。

初回はphysical_hit / fire / healの3用途、各4コマ、64px原稿/32px派生。打撃・炎は可視alpha矩形の中心、回復は可視下端を基準とし、固定セル内基準点は32pxで(16,16)/(16,24)、64pxは2倍。四辺の透過余白2/4px、全セルと下部UIの間隔8/16px以上。人物・UIを変更せず、全コマのセル・基準点を固定します。

既存warp4コマは32/16px原寸、200ms×4の800msループを保持し、背景→warp光→人物→UIで小さな足元の光として検証。全身転移や単発消去の完成品には数えません。静止マーカーも両寸法保持。松明・暖炉・篝火・結界を戦闘炎や強化素材へ読み替えません。

現行resolverのloop=falseは最終コマ保持で、素材管理・編集画面に自動消去はありません。初回3用途はManifestで非ループとし、バッチ専用previewで合計時間以降を非表示、反復確認時は200ms非表示後に先頭へ戻す責務を分離します。ゲームruntimeは変更していません。

675依存（背景415/warp73ファイルを含む）をGit blob/SHA256照合。40体×7背景×2寸法×4対象=2,240幾何ケース、代表4体の全4コマ896ブラウザ描画が参照合成と完全一致、セル外/UI差分0。時間境界Node114件・ブラウザ228件、3用途の終了/反復/停止/再開、非ループ6定義の既存画面での最終保持、fixture全24PNG保存/編集書出しを確認。40出力再現、関連Node73件・静的検査、ページ例外/HTTP失敗0。検査図形を生成素材の品質確認には代用しません。全体CIはPR本文へ記録します。

### 10.41 戦闘effect初回3用途（candidate制作・検証済み）

[戦闘effect初回3用途r001](./battle-effect-basic-generated-r001.md)と `assets/battle/effects/battle-effect-basic-generated-r001/` にphysical_hit / fire / healを制作しました。組込み画像生成4回（3用途新規＋回復の配置修正1回）、原画全4版と参照・実送信英語/日本語訳・固定格子切出し・共通変換・パレット・alphaマスクを保存。初版の回復も保持しています。

各4コマ、64×64原稿→BOX32×32派生、各寸法12枚・計24PNG、3用途共通15色・二値透過・透明RGB0・ディザなし。四辺の透過余白4/2px、打撃/炎の基準点(32,32)/(16,16)、回復(32,48)/(16,24)を固定し、コマごとの再中心合わせは行いません。全4コマが別画像かつ非空。36補正段階・全886,147変更画素を座標/前後RGBAで記録しました。

ID0〜3=打撃、4〜7=炎、8〜11=回復。4列×3行Atlas（256×192/128×96）、全コマsample4×3、各寸法3 animation/autotile0、独立2candidate追加後catalog84件、user_approved=false。時間は80/80/120/120ms=400ms、100/120/140/120ms=480ms、160ms×4=640ms、loop=false。既存素材管理/編集画面は最終コマ保持、専用previewは合計時間で非表示、反復は200ms非表示区間付きです。

754依存ファイルを照合し、前工程78・背景415・warp73ファイル、採用版40体・UI・36 HTML/src等を保持。149出力をバイト再現。1,680配置・6,720全コマ描画で5,784完全一致、936は既存人物の半透明部分のみRGB最大1、alpha/範囲外差分0。Pillow参照パッチ反映後の全画面hash一致で領域外も保証。全24PNG保存/全24編集書出し、6定義×全4コマの編集時間再生、Node90/ブラウザ180時間境界、84 UI条件、全コマstrip6件、関連Node73・静的検査成功。ページ例外/HTTP失敗0。全体CIはPR本文へ記録します。

7背景×全40体×3用途の原寸ピーク比較と全コマ・640全景を目視。炎は局所的な小さな炎、回復は可視下端の開いた弧です。温色/緑系の人物との色差が小さい組合せも含め、芯・縁・位相変化を確認。既存warp・静止マーカーは無変更です。戦闘計算・発火条件・正式採用・ゲーム適用は別工程です。

### 10.42 戦闘effectの氷・雷・毒（candidate制作・検証済み）

[属性3用途r001](./battle-effect-elements-generated-r001.md)としてice / lightning / poisonを各4コマ、64px原稿/32px派生・計24PNGへ制作しました。透過原画3版→共通627px格子切出し→56px BOX→64セル(4,4)配置→共通16色・二値透過→完成64からBOX32。同一中心基準(32,32)/(16,16)、余白4/2px、コマ別再中心合わせなし。最初の減色で消えた毒の黄緑を保持するため、原画由来の色配分を氷5・雷4・紫5・緑2へ調整し、初期パレットも残しています。

ID0〜3氷、4〜7雷、8〜11毒。各寸法12枚、4列×3行Atlas（256×192/128×96）、全コマsample、各3 animation/autotile0。氷480ms、雷400ms、毒640ms、loop=false。専用previewは終了後非表示・200ms空白付き反復、既存素材管理/編集画面は最終コマ保持。独立2candidate追加後86件、user_approved=falseです。

959依存・既存84collectionを保持。149出力再現、36段階940,943変更画素を保存。6,720描画で5,784完全一致、936は既存人物の半透明内だけRGB最大1、alpha/領域外差分0・全画面hash一致。全24PNG保存/編集書出し/時間再生、Node90/ブラウザ180時間境界、UI最小余白12/24px、関連Node73・静的検査・実Chromium成功。全体CIのhead/runはPR本文へ保存します。正式採用・戦闘処理・ゲーム適用は別工程です。

### 10.43 強化・弱化の制作範囲（仕様・設計検証済み）

[制作範囲r001](./battle-effect-status-scope-r001.md)にbuff / debuffを定義しました。強化は可視下端から上昇する金色の開いた光条、160ms×4=640ms。弱化は身体中央から下降する藍・青灰の途切れた線、120ms×4=480ms。回復のミント色の弧、毒の紫/緑の滴と区別します。色は生成指示の系統で、最終パレットと絵の視認性は制作後に検証します。

各4コマ、64px原稿/32px派生、基準点は強化(32,48)/(16,24)、弱化(32,32)/(16,16)。余白4/2px、320で整数化して640を2倍、全コマ共通セル・基準点。loop=false、専用previewは終了後消去・反復200ms空白。既存画面の最終コマ保持を記録しました。

1,153依存・catalog86件を保持し、160配置×7背景=1,120条件、全40体×7背景×2寸法×2用途×4コマ=4,480ブラウザ描画を検査。独立Canvas参照一致、セル外/UI差分0。最小UI余白は強化8/16px、弱化12/24px。Node60/ブラウザ120時間境界、検査16PNG保存/編集書出し/時間再生、34出力再現、関連Node73・静的検査成功。原画制作0・production素材追加0です。検査図形の合格を原画品質の合格にしません。全体CIはPR本文へ保存します。

### 10.44 強化・弱化candidate（制作・検証済み）

[強化・弱化r001](./battle-effect-status-generated-r001.md)を各4コマ・64px原稿/32px派生、計16PNGへ制作しました。組込み生成3回（弱化の位置修正1回含む）、原画全3版と実送信英日プロンプト・参照・固定切出し・alpha・パレット・全変更画素を保存。共通16色を用途別8色へ割り当て、弱化の中間色を明るく調整し、初期パレットと比較も保持しました。

強化は可視下端基準・上昇・640ms、弱化は中心基準・下降・480ms。固定627px格子→共通56px BOX→64セル(4,4)配置→完成64からBOX32。余白4/2px・二値透過・透明RGB0・ディザなし・コマ別再中心合わせなし。ID0〜3強化・4〜7弱化、Atlas4列×2行、sample4×2、各2非ループ定義・autotile0。独立candidate2追加後88件、user_approved=falseです。

1,223依存照合、125出力再現、29段階403,787変更画素。全4,480合成の3,856件完全一致、624件は既存人物の半透明RGB最大1のみ。全16PNG保存/編集書出し、素材管理16/編集16時間コマ、Node60/ブラウザ120時間境界、56 UI条件、関連Node73・静的検査成功。素材管理の経過時間共通・終端保持を記録し、専用previewの消去/反復と区別しました。全体CIはPR本文へ記録します。

### 10.45 全身ワープ・レベルアップの範囲（検証済み）

[範囲確認r001](./battle-effect-fullbody-scope-r001.md)で全40体のalpha画素を測定。最大53×59pxに対し、80pxセル・基準点(40,68)、640表示では160pxセル・(80,136)へ正確に2倍と決定しました。身体用範囲[10,5,71,72]内に全体が収まり、矩形余裕4px以上、下部UI間隔4px。64セルの有効高56pxでは最大体59pxが収まらないため拡大します。

全身ワープは紫／藍の門と楕円、120ms×6＝720ms。レベルアップは象牙／黄・珊瑚色の四芒星、140ms×6＝840ms。人物を保持した前面効果です。既存map光4コマ・800msループは独立した背面の足元光として保持します。被覆は周囲の演出外形を意味し、人物を塗りつぶしたり消したりしません。

原画0・production追加0・既存88collectionを保持。1,398依存照合、43出力再現、6,720合成全RGBA一致、検査PNG24枚の全保存/編集書出し、素材管理24/編集24時間コマ、Node76/ブラウザ152時間境界、mapループ22件、関連Node73件・静的検査成功。検査図形は原画の品質保証ではありません。

### 10.46 全身ワープ・レベルアップcandidate（制作・検証済み）

[全身ワープ・レベルアップr001](./battle-effect-fullbody-generated-r001.md)を各6コマ・160px原稿/80px派生、計24PNGへ制作しました。組込み生成3回、全原画3版と英日プロンプトを保持。レベルアップはピークの縦範囲と残光を編集し、他コマも再生成された差分を記録しました。

可視下端基準(80,136)/(40,68)、ワープ720ms・レベルアップ840ms、共通16色・二値alpha・透明RGB0・余白8/4px。512px格子はワープ(0,0)、level_up(0,-24)を全6コマ共通に適用し、共通152/148 BOX→160セル(4,8)/(6,6)→完成160からBOX80。コマ別再中心合わせなし、全alpha128以上を保持しました。

ピーク外形は全40体を囲み80pxで最小5pxの余裕、中央20×30pxは透明、UI間隔4/8px。ID0〜5ワープ・6〜11level_up、Atlas6×2、sample6×2、各2非ループ・autotile0。candidate2追加で90collection、user_approved=false。

1,478依存照合、152出力再現、37段階4,449,720変更画素。全6,720合成は5,802件完全一致、918件は元人物の半透明RGB最大1だけ。全24保存/編集書出し・素材管理24/編集24時間コマ、Node76/ブラウザ152時間境界、関連Node73・静的検査成功。全体CIはPR本文へ記録します。戦闘effectの最低10用途・8collection・計88PNGがcandidateで揃いました。

### 10.47 完了: 追加状態アイコン6用途の制作範囲

[範囲・寸法・検証記録](./ui-status-icon-scope-r001.md)で、毒・睡眠・沈黙・呪い・強化・弱化の静的UI表示を定義しました。形はしずく＋泡、三日月、口＋斜線、割れた菱形、軸と台座のある上／下矢印です。既存メニュー用の三角矢印、一時的な毒／強化／弱化エフェクトと用途を区別します。

32px原稿/16px派生、各1枚・計12PNG、6原画題材・独立2collectionを予定。共通基準点(16,16)/(8,8)、余白4/2px、二値alpha・透明RGB0、共通16色以内。既存UIの濃紺・象牙・金・クリーム4色を保持した配色開始案を保存しました。

212依存照合、既存72PNGのデコードとUI26枚/Atlas一致、既存89 tilesetの意味往復、次バッチのメモリ内6枚×2定義を検査。横一列/2段×2寸法の24セル・312領域対は交差0、寸法図の既存枠参照109部材・9画像をChromiumで確認しました。6出力再現、関連Node27件・静的検査成功。原画0・production PNG追加0、catalog90件を保持。図形検査を完成アイコンの識別性判定とはしません。

### 10.48 完了: 追加状態アイコン6用途の原画制作

[制作・検証記録](./ui-status-icons-generated-r001.md)で毒・睡眠・沈黙・呪い・強化・弱化の原画6点を組込み画像生成し、32px原稿/完成32pxからBOX16px派生、計12PNGを制作しました。全原画・実送信英日プロンプト・参照・固定正方形切出し・減色・30段階2,851変更画素を保持しました。呪いの亀裂、沈黙の斜線、弱化の明度を補正し、16pxの輪郭を原稿の2×2画素に基づき保持しました。

共通16色・二値alpha・透明RGB0・余白4/2px。ID0〜5、Atlas/sample3×2、animation/autotile0、独立candidate2追加でcatalog92件、user_approved=false。既存90件保持、全91 tilesetの意味往復を確認しました。

223依存照合、190出力再現、12保存/編集書出し全画素一致。横一列/2段・明暗/市松・全6/各1/0の96合成がPillow参照とRGBA一致、実描画144ラベル、原寸/3倍24 UI条件、モバイル2画面の横溢れ0。16px原寸・4倍・グレースケールと既存三角矢印/effect比較を確認。関連Node27件・静的検査成功。全体CIは今回のPR本文へ記録します。

### 10.49 完了: 残課題の再棚卸しと次バッチ選定

[再棚卸しr001](./content-inventory-r001.md)で416基準入力を照合し、catalog92件（91 tileset＋monster40体）と2,441画像参照を確認しました。登録2,310タイル枠・animation257・autotile41は寸法違い・再利用・履歴を含む数で、独立した新作数ではありません。全91 tilesetの意味往復、既存人物80PNG/10 Atlasの画素と足元、40方向ペアの下半身差を確認しました。

最小P0/P1、UI最低5用途＋状態6用途、背景7・戦闘effect10用途はcandidate制作済みとして保持。地域の追加候補25項目は設計枠で、城内篝火は既存透過brazierで充足。他の追加部材は共用・形状展開を決めてから枚数を確定します。アプリ/ビルド41コードファイルにはitem_id・magic_key・shop_idの参照があり、全品目表とicon対応は未確定でした。

既存優先順の最初の未制作移動NPC、女性村人を次に選定しました。メモリ内の次バッチ2定義・各8枠・4ループ・80時間境界を検査。catalog上限100件、現在92・次回94を確認し、100受理/101拒否も実コードで検査。原画0・production PNG追加0、既存92件を保持、9出力を再現しました。

### 10.50 完了: 女性村人の歩行8フレーム制作

PR #99反映後のmaster `9a3f123ecd89f9a47a460d5983593fab4358dd2c` を基準に、[女性村人4方向歩行r001](./villager-female-generated-r001.md)を制作しました。villager_femaleの4方向×2コマ、32px原稿8枚・完成32pxから16px派生8枚、計16PNGのcandidateです。組込み生成の全2版・英日プロンプト・共通縮尺・全266補正画素を保存。既存92件を保持し素材管理94件、次は制作計画10.51の老人elderの制作範囲確認です。

原画2版から共通縮尺28/440、足元(16,30)/(8,15)、共通16色・二値alpha・透明RGB0で変換しました。頭と胴中央の位相位置を揃え、全266変更画素を保存。完成32pxからBOX16px派生、ID0/1 down・2/3 left・4/5 right・6/7 up、Atlas/sample4×2、180ms×2の4ループ、autotile0です。

179基準入力照合・182再現依存、103出力バイト再現。既存5人と5地域比較、全16PNG保存/編集書出し、全方向再生、Node/ブラウザ各80時間境界、比較40条件を確認。既存92件保持、全93 tileset意味往復、関連Node30件・静的検査成功。最新headの全体CIは今回のPR本文へ記録します。

### 10.51 完了: 老人elderの歩行制作範囲確認

PR #100反映後のmaster `c6fcb4388334d68ddd780f53759e74ac4669d769` を基準に、[老人elderの歩行制作範囲r001](./elder-walk-scope-r001.md)を確定しました。白髪・短い白ひげ、青緑の腰丈上着、こげ茶のズボン、杖なし。4方向×2コマ・32px/16px計16PNG、共通足元と高さ26/13pxを定義。今回は原画0・production PNG追加0、catalog94件を保持し、次は制作計画10.52の原画制作です。

既存6人物96PNG/12 Atlas・48方向ペアと、5地域42参照を確認しました。442基準入力照合、全93 tilesetの意味往復・全sample、計画中の2定義・各8枚4ループ、Node/ブラウザ各80時間境界を検査。catalog96/100受理・101拒否、40表示条件、14出力再現、関連Node30件・静的検査成功。原画は未生成、設計枠は完成外形を示すものではありません。

### 10.52 完了: 老人elderの歩行8フレーム制作

PR #101反映後のmaster `10d5e1f836cd8528e91cdbd9fb4f67f3e73643d5` を基準に、[老人elderの4方向歩行r001](./elder-generated-r001.md)を制作しました。白髪・短い白ひげ、青緑の腰丈上着、こげ茶のズボン、杖なし。32px原稿8枚・完成32pxから16px派生8枚、計16PNGのcandidateです。組込み生成の全2版と全324画素の補正を保存。既存94件を保持し素材管理96件、次は制作計画10.53の魔術師mageの制作範囲確認です。

[次バッチ定義](../assets/production/elder-walk-scope-r001/next-batch.json)に従い、足元(16,30)/(8,15)、可視下端y29/y14、範囲[4,4,28,30)/[2,2,14,15)、共通16色・二値alpha・透明RGB0で制作。原画の最大高さ347pxから共通縮尺26/347、整数寸法floorで全8体を変換しました。全324変更画素を記録し、完成32pxからBOX16pxを派生。Atlas/sample4×2、ID0/1 down・2/3 left・4/5 right・6/7 up、180ms×2の4ループ、autotile0です。

439基準入力照合・451再現依存、103出力のバイト一致を確認。既存6人と5地域の比較、全16PNG保存/編集書き出し、両画面の全方向再生、Node/ブラウザ各80時間境界、比較40条件を検査。全95 tilesetの意味往復と全sample、関連Node30件・静的検査成功。最新headの全体CIは今回のPR本文に記録します。

### 10.53 完了: 魔術師mageの歩行制作範囲確認

PR #102反映後のmaster `124f931541af7d8503d124e790d2a4ebaf193ace` を基準に、[魔術師mageの歩行制作範囲r001](./mage-walk-scope-r001.md)を確定しました。青紫の尖り帽子と膝丈の短いローブ、ひげ・持物なし。4方向×2コマ・32px/16px計16PNG、帽子込み高さ28/14pxと共通足元を定義。今回は原画0・production PNG追加0、catalog96件を保持し、次は制作計画10.54の原画制作です。

473基準入力を照合し、既存7人物112PNG/14 Atlas・56方向ペアと5地域42参照を検査。全95 tilesetの意味往復・全sample、メモリ内2定義・Node/ブラウザ各80時間境界、catalog98/100受理・101拒否、40表示条件、14出力再現、関連Node30件・静的検査を確認しました。最新headの全体CIは今回のPR本文へ記録します。

現在96件から魔術師制作後98件、後続の子供2件で上限100件に達します。それ以降のcollection追加は登録方式の検討が必要です。原画未生成のため、今回は魔術師の見た目や歩行を完成判定しません。

### 10.54 完了: 魔術師mageの歩行8フレーム制作

[魔術師mageの4方向歩行r001](./mage-generated-r001.md)を制作しました。青紫のつば付き尖り帽子と膝丈ローブ、ひげ・持物なし。32px原稿8枚と完成32pxからの16px派生8枚、計16PNGのcandidateです。原画全2版・英日プロンプト・変換と全補正を保存し、既存96件を保持して素材管理98件になりました。次は制作計画10.55の子供NPCの制作範囲確認です。

以下は同バッチの制作・検証条件です。

[次バッチ定義](../assets/production/mage-walk-scope-r001/next-batch.json)に従い、`assets/characters/mage-generated-r001/` を組込み画像生成→ドット化で制作します。成人男性、短い暗色の髪・ひげなし、濃い青紫のつば付き尖り帽子と膝丈ローブ、淡い黄土の縁取りと腰帯、こげ茶のズボンと短靴、持物なし。32px原稿8枚と完成32pxからBOX16px派生8枚、計16PNGの独立candidateです。

ID0/1 down・2/3 left・4/5 right・6/7 up、Atlas/sample4×2、180ms×2の4ループ、autotile0。足元(16,30)/(8,15)、可視下端y29/y14、帽子を含む範囲[4,2,28,30)/[2,1,14,15)、高さ上限28/14px。全8体共通等方縮尺 `min(28/最大高さ,24/最大幅)`、整数寸法floor。帽子・頭・胴中央を揃え、腕・裾・脚の位相差、正面/背面の接地足交代を残します。

共通16色以内・二値alpha・透明RGB0、全原画版・実送信英日プロンプト・参照・切出し/縮小/減色・全補正before/afterを保存。既存7人と5地域の原寸/整数倍比較、全16PNG保存/編集書き出し・全方向再生・再現・最新head CIを確認します。独立candidate2件でcatalog98、user_approved=false。AI・会話・サービス・杖/魔法書・詠唱・正式採用・ゲーム適用は別工程です。

### 10.55 完了: 子供NPCの歩行制作範囲確認

[制作範囲r001](./child-walk-scope-r001.md)で、村の少年・短髪・錆橙の短い上着・短い手足・持物なしを定義しました。最大22/11px高、足元(16,30)/(8,15)、4方向2コマ・32px/16px計16PNG。大人の単純縮小にせず、原画から子供体格にしました。

### 10.56 完了: 子供NPCの歩行8フレーム制作

[子供NPCの4方向歩行r001](./child-generated-r001.md)を制作しました。栗色の短髪、錆橙の上着、短い手足、帽子・持物なし。32px原稿8枚と完成32pxからの16px派生8枚、計16PNGのcandidateです。原画1版・英日プロンプト・変換と全補正を保存し、既存98件を保持して素材管理100件になりました。次は制作計画10.57の登録上限・一覧操作・読込方式の設計です。

共通等方縮尺22/344、floor、共通16色以内（実使用14色）、二値alpha・透明RGB0。全393補正画素を保存。487基準入力をGit blob照合、499依存・103出力のバイト一致再現を確認。既存8人より低い体格と共通足元、16PNG/Atlas、全99 tileset意味往復、100件受理・101件拒否、80時間境界、関連Node30件と静的検査を確認しました。完全checkoutのNode149件・ブラウザ18件・mage/子供専用検証も成功。全16PNG保存/書出し、実画面再生、比較40条件を確認し、確定結果を[制作記録](./child-generated-r001.md)とPR #105へ保存しました。

### 10.57 完了: 固定100件制限の解除と一覧操作の改善

[実装・検証記録](./asset-library-capacity.md)。100件という固定上限を外し、セット名/ID検索・種類絞り込み・25件ずつのページ切り替え・選択中ページへの復帰を追加しました。既存のJSON読込上限8MiBと選択セットだけの読込を維持。登録形式・既存ID・個人メモを保持するため、カタログ分割は今回は導入していません。

101/10,001件の検証、1,001件のページ走査、100/1,000/10,000件のメタデータ測定を実施。関連Node34件・静的検査、子供/魔術師の各103出力再現が成功。実ブラウザでは末尾セットの選択と編集、未保存メモ、再読込失敗時、モバイル幅、未選択素材を読まないことを確認する試験を追加しました。完全checkoutの全体Node153件・ブラウザ23件と子供/魔術師専用検証が成功しました。最終headの結果を[実装記録](./asset-library-capacity.md)と[PR #106](https://github.com/TomTomYoung/DQ1Editor/pull/106)へ保存し、master `5f7302012699e4f51f505520f52aa70ccc774173` へ反映済みです。全体の到達点・残課題は[全体進捗](./project-status.md)を参照します。

### 10.58 完了: 静止・特殊NPCの制作範囲確認

[5役の制作範囲](./static-special-npc-scope-r001.md)を確定しました。王・姫は専用、宿屋主人は村人・店主は商人・汎用依頼人は老人の正面f0を共用します。人数と画像枚数を分けて管理し、共用する3役は追加PNG 0枚です。6参照画像を各Atlasの切出しと照合しました。この工程は新規制作・登録・正式採用を伴いません。

### 10.59 王の正面静止原稿（制作済み）

[王](./king-generated-r001.md)を正面1コマ、32px・16px各1枚の候補として登録しました。足元を既存人物に合わせ、玉座前の石床と絨毯上で兵士・老人と比較しました。

### 10.60 姫の正面静止原稿（制作済み）

[姫の32px原稿・16px派生](./princess-generated-r001.md)を候補登録しました。城内で王・女性村人と隣り合わせ、ティアラと裾の形を両寸法で比較しました。静止NPCの5役は専用2役と共用3役で表示候補が揃いました。

### 10.61 主人公の特殊動作の範囲確認（完了）

[4動作の範囲と既存コマの照合](./hero-actions-scope-r001.md)を記録しました。短い停止には歩行の各方向の位相0を共用できます。専用待機は各動作の戻り先、道具使用は別途4方向の身振り、敵を描く戦闘構図の命中と回復は既存の対象側エフェクト、マップ被弾は人物の一時的な表示変化として扱います。

### 10.62 主人公の待機4方向（制作済み）

[主人公の待機4方向](./hero-idle-generated-r001.md)を32px原稿4枚・16px派生4枚として候補登録しました。歩行と同じ顔・足元を保ち、立ち姿の靴底と左右の向きを比較しました。

### 10.63 次工程：主人公の道具使用4方向

[10.61の制作範囲](./hero-actions-scope-r001.md)に従い、同じ向きの待機から手を胸元へ寄せる1コマを下・左・右・上の各方向で制作します。完成後は同じ待機へ戻します。32px原稿4枚と16px派生4枚を予定します。

---

## 11. P0完了条件

以下を満たしたら、素材面で「DQ1風の最小playable map」が成立したとみなします。

2026-10-06の10.17完了時点で、以下は最小構成のcandidate表示素材として確認済みです。ここでの判定は素材面だけで、実ゲームのplayable完了・正式採用の判定ではありません。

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
