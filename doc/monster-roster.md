# DQ1Editor モンスター40体ロスター

最終更新: 2026-09-04
対象: `assets/monsters/roster.json`

## 1. 目的

モンスター生成を場当たり的に増やさず、40体を5バッチ×8体で管理する。

- `batch-001`: generated 8体
- `batch-002`: generated 8体
- `batch-003`: generated 8体
- `batch-004`: generated 8体
- `batch-005`: generated 8体

現在は **40 / 40体 generated**。

機械可読な正本は `assets/monsters/roster.json` とする。

## 2. batch-001 — generated

1. `moss_blob` — Moss Blob
2. `ember_moth` — Ember Moth
3. `thorn_pod` — Thorn Pod
4. `cave_gnawer` — Cave Gnawer
5. `rust_squire` — Rust Squire
6. `bone_crow` — Bone Crow
7. `mud_lizard` — Mud Lizard
8. `crystal_imp` — Crystal Imp

## 3. batch-002 — generated

1. `lantern_slug` — Lantern Slug
2. `storm_gnat` — Storm Gnat
3. `root_jackal` — Root Jackal
4. `quarry_beetle` — Quarry Beetle
5. `ash_monk` — Ash Monk
6. `grave_mushroom` — Grave Mushroom
7. `reed_serpent` — Reed Serpent
8. `brass_wisp` — Brass Wisp

格納先:

```text
assets/monsters/generated/batch-002/
```

全8体とも48×48透明PNGとして `manifest.json` に `status: generated` で登録済み。

## 4. batch-003 — generated

1. `dusk_bandit` — Dusk Bandit
2. `horned_mole` — Horned Mole
3. `mire_crab` — Mire Crab
4. `glass_bat` — Glass Bat
5. `root_witch` — Root Witch
6. `grave_hound` — Grave Hound
7. `kiln_golem` — Kiln Golem
8. `frost_spore` — Frost Spore

格納先:

```text
assets/monsters/generated/batch-003/
```

全8体とも48×48透明PNGとして `manifest.json` に `status: generated` で登録済み。

- tier 2組は `recommended_colors: 16`
- tier 3組は `recommended_colors: 24`

## 5. batch-004 — generated

1. `iron_toad` — Iron Toad
2. `gale_harpy` — Gale Harpy
3. `mask_raider` — Mask Raider
4. `crypt_warden` — Crypt Warden
5. `salt_drake` — Salt Drake
6. `mirror_ooze` — Mirror Ooze
7. `ember_knight` — Ember Knight
8. `thorn_wyrm` — Thorn Wyrm

格納先:

```text
assets/monsters/generated/batch-004/
```

全8体とも48×48透明PNGとして `manifest.json` に `status: generated` で登録済み。

- tier 3組は `recommended_colors: 24`
- tier 4組は `recommended_colors: 32`

## 6. batch-005 — generated

1. `moon_horn_beast` — Moon Horn Beast
2. `storm_idol` — Storm Idol
3. `void_mantis` — Void Mantis
4. `grave_oracle` — Grave Oracle
5. `lava_boar` — Lava Boar
6. `crystal_wing` — Crystal Wing
7. `marsh_colossus` — Marsh Colossus
8. `eclipse_titan` — Eclipse Titan

格納先:

```text
assets/monsters/generated/batch-005/
```

全8体を `manifest.json` に `status: generated` で登録済み。通常6体は48×48 / 32色、`marsh_colossus` と `eclipse_titan` は64×64 / 32色。

## 7. 状態遷移

```text
planned
  ↓ 画像生成・generated/へ格納・manifest登録
generated
  ↓ DQ1Editor image modeで修正
  ↓ approved PNG + manifest更新案を書出し
  ↓ ユーザー採用
approved
```

`roster.json` の `status` と `manifest.json` は、実ファイル生成済みの個体について一致させる。

## 8. 自動検証

`test/monster-roster.test.mjs` で以下を確認する。

- 40体ちょうど
- ID重複なし
- `batch-001`〜`batch-005` が各8体
- tier 1〜5
- 推奨サイズ・推奨色数の基本整合
- `generated` / `approved` 個体がmanifestに存在
- 生成済み個体の name / family / batch / recommended size / colors / tags がmanifestと一致

batch-004登録時は、static HTML/JavaScript check、monster asset/roster/approval tests、全Node test、`git diff --check` が成功した。

40体すべてgenerated到達。以後はimage modeでの調整・approved化を進める。
