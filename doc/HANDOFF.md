# DQ1Editor 作業引継ぎ

最終更新: 2026-09-13 (JST)
対象: `master`

この文書を、別セッション・別担当・Codexへ作業を引き継ぐ際の最初の入口とします。

詳細進捗:

```text
doc/progress.md
```

素材制作正本:

```text
doc/asset-production-plan.md
```

---

## 素材制作方式の原則

特別な指示がない限り、ゲーム内で使用するvisual assetはGitHubの[AIPaint](https://github.com/TomTomYoung/AIPaint)を用いてドット絵として制作します。

対象にはmap chip、character、NPC、object、UI icon、effect、monsterの新規素材と差し替え素材を含みます。

制作時は使用したAIPaintのcommit SHAを記録し、可能な場合は再編集用projectと再生成用jobも保存します。高精細画、イラスト、写真調、他ツールなど別方式へ切り替えるのは、ユーザーが個別に指定した場合に限ります。担当者の判断だけで制作方式を変更しません。

---

## 1. 現在の状態

code上は3トラックです。

```text
Track A: unified editor
Track B: monster asset pipeline
Track C: tileset / map chip / atlas editor
```

現在はmonster素材が一区切りついたため、code trackとは別に **content-production素材制作フェーズ** を進められます。

---

## 2. Track A — unified editor

現在地:

```text
forward adapter
  ↓
unified v2
  ↓
export / preview / migration plan
  ↓
gameplay actual apply   完了
  ↓
visual actual apply     完了
  ↓
visual map/cell JSON v2 non-destructive round-trip   ← 次
```

次:

1. editor visual DTO v2
2. map v2 / cell v2 save/load
3. legacy visual v1 backward compatibility
4. CELL layer stackのtype/order/name/visible/opacity/blend/affine/filters/text metadata保持
5. current layer metadata round-trip
6. semantic round-trip tests

重要:

- gameplayとvisualを互いから推測しない
- import previewだけではstate変更しない
- Applyはatomic
- TOOL / Undo / selection等のruntime-only stateをvisual map/cell永続化へ混ぜない

---

## 3. Track B — monster asset pipeline

production roster:

```text
40体
```

正式pixel-art:

```text
approved            40 / 40
rejected             0
current revision    r001 × 40
r002+                 0
large/640            40 / 40
```

高精細rendered:

```text
rendered high-detail 40 / 40  完了
```

正本:

```text
assets/monsters/manifest.json
assets/monsters/rendered/manifest.json
doc/monster-rendered-640.md
```

asset層:

```text
generated/<batch>/<id>.png
  = working source

approved/<id>.png
  = current accepted pixel-art

revisions/rNNN/<id>.png
  = immutable accepted snapshot

large/640/<id>.png
  = approved pixel-artからの決定的640派生

rendered/640/<id>.png
  = approved spriteをidentity referenceに最初から高精細生成した別系統
```

重要:

- `large/640` と `rendered/640` を混同しない
- rendered差し替えはapproved revision昇格ではない
- r002+へ進めるのはユーザーがpixel-art新版を明示採用した時だけ
- roster未割当extrasをproduction IDへ勝手に割り当てない

extras:

```text
ember_imp_variant.png
plague_moth_shaman.png
```

最終rendered manifest更新commit:

```text
55e775af4a2255c6dac0c7b9dc2c7b6d31b23eef
```

Node tests workflow run #139 (`34226508045`) success。

---

## 4. Track C — tileset / map chip / atlas editor

C0〜C7主要機能は実装済みです。

実装済み:

```text
model / validation / legacy adapter
slicer / deterministic packing / atlas core
tileset.html UI
chip pixel editor
manifest consumer
compact / bundle
animation
explicit bitmask-4 autotile
```

hardening未完:

```text
stable ID allocator永続化 / deleted ID非再利用
blank tile add
reference state unknown時のdelete拒否
複数map横断reference safety
atlas drag move
atlas resize / row-column append / empty slot
browser smoke/E2E
```

次のcode taskは **post-PR37 spec-gap hardening** です。

C0〜C7を作り直しません。

仕様正本:

```text
doc/tileset-atlas-editor-spec.md
```

---

## 5. content-production — 現在の推奨作業

monster素材は完成したため、次のvisual bottleneckはmap chipです。

正本:

```text
doc/asset-production-plan.md
```

**次に作るべき素材:**

```text
overworld 16×16 tileset
```

最低構成:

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

次:

```text
water shoreline autotile
water animation
town tileset
interior tileset
castle tileset
dungeon tileset
hero 4方向×2歩行frame
NPC
map object / event sprite
UI / effect
battle backgrounds
```

map chipは1 chip = 1 source PNGを基本にし、Track Cでmanifest / atlasへpackします。

推奨asset構成:

```text
assets/tilesets/overworld/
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

---

## 6. gameplay側のvisual対応対象

現行terrain:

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

P0素材では、この主要semanticsをplaceholderなしで表現できることを目標にします。

---

## 7. 重要な設計境界

```text
tile_id = logical visual reference
atlas rect = physical image location
terrain/passable/event = gameplay semantics
```

これらを混同しません。

- atlas repackでtile IDを振り直さない
- visual画像からterrain/passableを推測しない
- suggested_gameplayは明示適用専用
- content制作とTrack C hardeningを混同しない

---

## 8. 検証

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster PNGを追加/差し替えた場合はIDAT zlib展開まで検証するmonster asset testsを必ず通します。

---

## 9. 次に何をするか

2026-09-13に、`doc/TODO.md`の「デフォルトマップ読込」を完了しました。`index.html`の「デフォルトマップ読込」から、repository内のoverworld Manifest、Atlas、30×20 gameplay mapをatomicに読み込めます。

2026-09-13に、5画面のGUI分類・操作対象・state・feedback・危険操作を`doc/gui-inventory.md`へ棚卸ししました。次のGUI改善では、この文書の対象境界と優先順位を基準にします。

2026-09-13に、素材管理画面でcollectionを素早く切り替えた際、先に開始した非同期読込が後の選択を上書きし得る競合を修正しました。`src/latest-request.mjs`が各操作のrequest-localな`AbortSignal`と世代を同期的に確定し、load後とfingerprint後の両方でstale requestを破棄します。browser回帰テストのclick selectorは、状態を示す`body[data-collection]`とbuttonを混同しないよう`#collections`内へ限定します。回帰テストは`python test/asset-library-browser.py`です。

ユーザーが素材制作を続ける場合:

```text
doc/asset-production-plan.md
→ overworld minimal tilesetから開始
```

code実装へ戻る場合:

```text
unified / visual map/cell → Track A
tileset editor hardening  → Track C
monster revision          → Track B
```
