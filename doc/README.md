# DQ1Editor documentation

最終更新: 2026-09-08 (JST)
対象: `master`

この `doc/` は、現行実装・進捗・作業引継ぎ・monster asset pipeline・tileset / map chip・unified editor開発方針を整理するドキュメントです。

## 最初に読む文書

作業を引き継ぐ場合は最初に:

- [HANDOFF.md](./HANDOFF.md) — 現在地、作業トラック、禁止事項、検証方法
- [progress.md](./progress.md) — 最新進捗と次作業

を確認します。

素材制作へ進む場合は:

- [asset-production-plan.md](./asset-production-plan.md) — **次に作るmap chip / tileset / hero / NPC / object / UI / effectの制作正本**

を参照します。

---

## ドキュメント一覧

- [HANDOFF.md](./HANDOFF.md) — 作業引継ぎ入口
- [progress.md](./progress.md) — 現在の到達点、完了済み、残課題、優先順位
- [current-spec.md](./current-spec.md) — `index.html` / `editor.html` / `tileset.html` / unified / monster browser現行仕様
- [gui-inventory.md](./gui-inventory.md) — 全5画面のGUI階層、操作対象、state、feedback、危険操作の棚卸し
- [asset-production-plan.md](./asset-production-plan.md) — **ゲーム用visual asset制作計画。最優先はoverworld map chip**
- [unified-editor-design.md](./unified-editor-design.md) — gameplay / visual統合データモデル
- [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md) — Track C: map chip / tileset / atlas editor仕様
- [codex-track-c-instructions.md](./codex-track-c-instructions.md) — Track C hardening指示
- [codex-image-mode-instructions.md](./codex-image-mode-instructions.md) — image/unified editor作業指示
- [monster-asset-pipeline.md](./monster-asset-pipeline.md) — monster生成・レビュー・approved運用
- [monster-roster.md](./monster-roster.md) — 40体production roster
- [monster-review-2026-09-04.md](./monster-review-2026-09-04.md) — monster一次レビュー履歴
- [monster-rendered-640.md](./monster-rendered-640.md) — **高精細rendered版。40/40完了**
- [monster-large-640.md](./monster-large-640.md) — approved pixel-artからの640派生
- [monster-revision-workflow.md](./monster-revision-workflow.md) — r002+差し替えworkflow

---

## 現在の大きな状態

### Track A — unified editor

```text
gameplay actual apply   完了
visual actual apply     完了
visual map/cell JSON v2 non-destructive round-trip   ← 次
```

### Track B — monster asset pipeline

```text
pixel-art approved        40 / 40
large/640                 40 / 40
rendered high-detail      40 / 40
current revision          r001 × 40
r002+                     0
```

monster高精細素材制作は完了しました。

`assets/monsters/rendered/manifest.json`:

```text
count = 40
```

最終manifest更新commit:

```text
55e775af4a2255c6dac0c7b9dc2c7b6d31b23eef
```

Node tests workflow run #139 (`34226508045`) success。

### Track C — tileset / map chip / atlas editor

C0〜C7主要機能実装済み。hardening未完です。

残り:

```text
stable ID allocator永続化
blank tile add
unknown-reference delete safety
atlas drag / resize / row-column append
browser smoke/E2E
```

---

## 次のcontent-production

現在 `assets/` はmonster中心です。

次に作るvisual assetはmap chipです。

最初の推奨:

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

その後:

```text
water shoreline autotile
water animation
town tileset
interior tileset
castle tileset
dungeon tileset
hero 4方向×2歩行frame
NPC
chest / sign / door / stairs / service sign
UI / effect
battle backgrounds
```

詳細は [asset-production-plan.md](./asset-production-plan.md) を正本とします。

---

## 現在の主要UI

### `index.html`

DQ1風 gameplay / logical map editor。

- tile / terrain / passable
- encounter
- event
- start position
- YAML / JSON
- unified v2 export / import apply

### `editor.html`

visual / layer / pixel / image / monster editor。

- CELL / TOOL layers
- raster / grid / text
- affine / filters / opacity / blend
- image mode / palette / selection / transforms
- Monsters browser
- unified v2 export / visual import apply

### `tileset.html`

Track C専用tileset / map chip / atlas editor。

- Tile Library
- image slicer
- manifest / atlas import-export
- chip pixel editor
- compact packing
- ZIP bundle
- animation
- explicit bitmask-4 autotile

### `unified-preview.html`

read-only unified preview / migration inspection。

---

## asset構成

現在:

```text
assets/monsters/
  generated/
  approved/
  revisions/
  large/640/
  rendered/640/
```

次に増やす推奨構成:

```text
assets/tilesets/
  overworld/
  town/
  castle/
  dungeon/
  interior/

assets/characters/
assets/objects/
assets/ui/
assets/effects/
assets/battle/backgrounds/
```

---

## 基本テスト

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

## 重要な境界

- gameplay semanticsとvisual assetを互いから推測しない
- `tile_id` とatlas物理位置を混同しない
- `large/640` と `rendered/640` を混同しない
- rendered差し替えはapproved revision昇格ではない
- monster素材40体は完成済み
- map chip制作とTrack C editor hardeningは別作業

詳細は [progress.md](./progress.md) と [asset-production-plan.md](./asset-production-plan.md) を参照します。
