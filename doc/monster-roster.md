# DQ1Editor モンスター40体ロスター

最終更新: 2026-09-04 (JST)
対象: `assets/monsters/roster.json`

引継ぎ時は `doc/HANDOFF.md` を先に読む。

## 1. 役割

この文書と `assets/monsters/roster.json` は**40体production plan / generated statusの正本**。

一次レビューの採否判断正本は別:

```text
assets/monsters/reviews/review-2026-09-04.json
```

したがって:

- roster `generated` = ファイル生成済み
- review `candidate` = 一次レビュー通過
- manifest `approved` = ユーザー最終採用

を混同しない。

## 2. 全体状況

```text
batch-001  8 generated
batch-002  8 generated
batch-003  8 generated
batch-004  8 generated
batch-005  8 generated
----------------------
total     40 generated
```

一次レビュー:

```text
candidate   34
needs-edit   5
hold         1
unreviewed   0
```

## 3. batch-001

1. `moss_blob` — Moss Blob — candidate
2. `ember_moth` — Ember Moth — candidate
3. `thorn_pod` — Thorn Pod — candidate
4. `cave_gnawer` — Cave Gnawer — candidate
5. `rust_squire` — Rust Squire — **needs-edit**
6. `bone_crow` — Bone Crow — **needs-edit**
7. `mud_lizard` — Mud Lizard — candidate
8. `crystal_imp` — Crystal Imp — candidate

path:

```text
assets/monsters/generated/batch-001/
```

## 4. batch-002

1. `lantern_slug` — Lantern Slug — candidate
2. `storm_gnat` — Storm Gnat — candidate
3. `root_jackal` — Root Jackal — candidate
4. `quarry_beetle` — Quarry Beetle — candidate
5. `ash_monk` — Ash Monk — candidate
6. `grave_mushroom` — Grave Mushroom — candidate
7. `reed_serpent` — Reed Serpent — candidate
8. `brass_wisp` — Brass Wisp — candidate

path:

```text
assets/monsters/generated/batch-002/
```

全8体48×48。

`ash_monk` は一次レビュー時にPNG IDAT破損を検出し、有効な48×48 PNGへ差替え済み。

## 5. batch-003

1. `dusk_bandit` — Dusk Bandit — candidate
2. `horned_mole` — Horned Mole — candidate
3. `mire_crab` — Mire Crab — candidate
4. `glass_bat` — Glass Bat — candidate
5. `root_witch` — Root Witch — candidate
6. `grave_hound` — Grave Hound — **needs-edit**
7. `kiln_golem` — Kiln Golem — candidate
8. `frost_spore` — Frost Spore — candidate

path:

```text
assets/monsters/generated/batch-003/
```

## 6. batch-004

1. `iron_toad` — Iron Toad — candidate
2. `gale_harpy` — Gale Harpy — candidate
3. `mask_raider` — Mask Raider — **needs-edit**
4. `crypt_warden` — Crypt Warden — candidate
5. `salt_drake` — Salt Drake — candidate
6. `mirror_ooze` — Mirror Ooze — candidate
7. `ember_knight` — Ember Knight — candidate
8. `thorn_wyrm` — Thorn Wyrm — **needs-edit**

path:

```text
assets/monsters/generated/batch-004/
```

## 7. batch-005

1. `moon_horn_beast` — Moon Horn Beast — candidate
2. `storm_idol` — Storm Idol — candidate
3. `void_mantis` — Void Mantis — candidate
4. `grave_oracle` — Grave Oracle — candidate
5. `lava_boar` — Lava Boar — candidate
6. `crystal_wing` — Crystal Wing — candidate
7. `marsh_colossus` — Marsh Colossus — candidate
8. `eclipse_titan` — Eclipse Titan — **hold**

path:

```text
assets/monsters/generated/batch-005/
```

通常6体は48×48 / 32色目安。

`marsh_colossus` / `eclipse_titan` は64×64 / 32色目安。

## 8. needs-edit一覧

### `rust_squire`

- armor/squire silhouette強化
- 兜/腕/武器
- 瓶/柱に見える胴を修正

### `bone_crow`

- beak/bird body/wings強化
- 人型脚を弱める

### `grave_hound`

- snout/front legs/back/tailを強化
- 犬型を明確化

### `mask_raider`

- weapon/raid postureを強化
- `dusk_bandit` と差別化

### `thorn_wyrm`

- 頭→長い胴→尾
- plant/crustacean blob感を弱める

## 9. hold

### `eclipse_titan`

bossとしては読めるが、他39体より機械/SF寄り。

全体美術方向確認までhold。

勝手にapproved化しない。

## 10. 状態遷移

```text
planned
 ↓
generated
 ↓
review
 ├─ candidate
 ├─ needs-edit → 修正 → review
 └─ hold
 ↓
user final approval
 ↓
approved
```

review statusはroster JSON自体へ必須ではない。レビュー正本JSONを参照する。

## 11. 次作業

1. needs-edit 5体を修正
2. original ID/path/batch維持
3. PNG integrity test
4. 5体再レビュー
5. review JSON/doc更新
6. 通過個体をcandidateへ変更
7. `eclipse_titan` hold維持
8. ユーザー採用後のみapproved化

## 12. 自動検証

`test/monster-roster.test.mjs`:

- exactly 40
- ID unique
- 5 batch × 8
- tier整合
- recommended size/colors
- generated/approved manifest一致
- metadata consistency

`test/monster-assets.test.mjs`:

- file existence
- PNG signature/IHDR
- recommended_size consistency
- IDAT zlib inflate

`test/monster-review-data.test.mjs`:

- reviewがmanifest 40体をexactly once cover
- summary count consistency

一次レビュー後、full Node tests 34/34 pass。
