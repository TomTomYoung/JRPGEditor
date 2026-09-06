# DQ1Editor 開発進捗

最終更新: 2026-09-06 (JST)
対象ブランチ: `master`

## 0. 引継ぎ入口

最初に `doc/HANDOFF.md` を読む。

現在は3トラック並行:

- Track A: unified editor
- Track B: monster asset pipeline
- Track C: tileset / map chip / atlas editor

直前作業は **Track Bの高精細rendered 640生成**。

rendered 640専用正本:

```text
doc/monster-rendered-640.md
```

---

## 1. Track A — unified editor

主要実装:

- PR #29: image mode
- PR #30: asset browser / quantization / palette / selection / transform / image→layer
- PR #31: unified map v2 / migration / validation
- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync
- PR #33: unified export / preview handoff / migration preview / import application plan
- PR #38: gameplay/visual actual apply + browser integration + apply tests

現在:

```text
index/editor state
  ↓
forward adapter
  ↓
unified v2
  ↓
JSON export / preview
  ↓
migration preview
  ↓
target別 application plan
  ↓
gameplay state apply   完了
  ↓
visual state apply     完了
  ↓
visual map/cell JSON v2 non-destructive round-trip   ← 次
```

次:

1. P0 gameplay unified import apply（完了）
2. P1 visual unified import apply（完了）
3. **P2 visual map/cell JSON v2 non-destructive round-trip（次）**
4. P3 unified import/export UX整理・入口統合

---

## 2. Track B — monster asset pipeline

### 2.1 pixel-art正式状態

```text
production roster  40
approved            40 / 40
rejected             0 / 40
current revision    r001 × 40
r002+                 0
large/640            40 / 40
```

`eclipse_titan` もユーザー明示判断で採用済み。以前のholdはreview履歴として保存。

正本:

```text
assets/monsters/manifest.json
assets/monsters/approvals/approval-2026-09-04.json
```

### 2.2 asset層

```text
generated/<batch>/<id>.png
  = working source

approved/<id>.png
  = current accepted pixel-art

revisions/rNNN/<id>.png
  = immutable accepted snapshot

large/640/<id>.png
  = current approved pixel-artから決定的に生成する640×640派生素材

rendered/640/<id>.png
  = approved spriteをidentity referenceに、最初から高精細で描き起こした別系統
```

**`large/640` と `rendered/640` は別物。互いに上書きしない。**

### 2.3 rendered 640 高精細生成版

正本:

```text
assets/monsters/rendered/manifest.json
doc/monster-rendered-640.md
```

現在:

```text
rendered 19 / 40
remaining 21
```

登録済み19体:

```text
moss_blob
ember_moth
thorn_pod
cave_gnawer
rust_squire
bone_crow
mud_lizard
crystal_imp
lantern_slug
storm_gnat
root_jackal
quarry_beetle
ash_monk
grave_mushroom
mire_crab
grave_hound
iron_toad
mask_raider
thorn_wyrm
```

**次の生成バッチ:**

```text
1. reed_serpent
2. brass_wisp
3. dusk_bandit
4. horned_mole
5. glass_bat
```

この5体完了後は `24 / 40`。

その次:

```text
root_witch
kiln_golem
frost_spore
gale_harpy
crypt_warden
```

残り全21体と順序は `doc/monster-rendered-640.md` を参照。

生成ルール:

- `assets/monsters/approved/<id>.png` をidentity referenceとする
- 1体 = 1独立画像
- 1:1正方形
- 高精細に最初から描き起こす
- 比較表 / sprite sheet / 複数体コラージュは禁止
- 画像内へmonster名・ファイル名・カードUIを書かない
- generated image追加はapproved revision昇格ではない

GitHub運用:

1. ユーザーが `assets/monsters/rendered/640/` へPNGを追加
2. 一時名 `ChatGPT Image ...png` でも可
3. 最新commitの追加画像だけ確認
4. 生成順とmonster IDを照合
5. blobを保持して `<id>.png` へrename
6. 元の一時pathを削除
7. `assets/monsters/rendered/manifest.json` のentry/countを更新
8. CI確認

roster未割当のextras:

```text
ember_imp_variant.png
plague_moth_shaman.png
```

勝手に既存IDへ割り当てない。

### 2.4 revision基盤

```text
src/monster-revision.mjs
scripts/monster-revision.mjs
doc/monster-revision-workflow.md
```

全個体差分:

```bash
node scripts/monster-revision.mjs status
node scripts/monster-revision.mjs status --changed-only
```

1体plan:

```bash
node scripts/monster-revision.mjs plan <id>
```

ユーザー採用後だけ:

```bash
node scripts/monster-revision.mjs approve <id> --user-approved --note "..."
```

安全条件:

- SHA-256でworking/current比較
- current approved == current revision archiveを要求
- unchanged assetはrevisionを進めない
- `--user-approved` 必須
- next revision上書き拒否
- revisionは1段だけ進める
- old revision保持
- approved更新後はlarge/640を再ビルドする

### 2.5 editor source/revision/diff UX

`editor.html` Monsters browser:

- `現在採用版` / `作業版 generated` / `640版` の3ソース切替
- approvedは `approved_path`
- workingは `path`
- 640版は `assets/monsters/large/640/<id>.png`
- `current/approved · rNNN` 表示
- `working/generated` 表示
- `large/640 · from approved rNNN` 表示
- workspace metadataに revision/source provenance保持
- approved済み個体もReview queueでworkingを再レビュー可能
- manifest読込後にworking/approved PNGをバイト比較
- `working≠approved` / `working=approved` 表示
- changed-only filter
- Review queueの `次の変更あり`
- review decisionをworking画像fingerprintへ紐付け
- stale判定履歴保持

**rendered640はまだeditor sourceへ統合しない。まず40/40 asset完成を優先。**

---

## 3. Track C — tileset / map chip / atlas editor

状態: **C0〜C7主要機能実装済み。spec-gap hardening未完。**

- #34 C0 model / validation / legacy adapter
- #35 C1 slicer / deterministic packer / atlas core
- #36 C2 UI + C3 pixel editor baseline + C4 manifest consumer baseline
- #37 C5 compact/bundle + C6 animation + C7 autotile、およびC2〜C4拡張

Track C runtime基準:

```text
0f959dc57a8054a36a87af0c42dd3d875ab15005
```

PR #38はTrack Cコードを変更していないため、hardening gapは継続。

未完 / hardening対象:

- blank tile add
- deleted ID非再利用の永続保証
- usage/reference state unknown時のdelete拒否
- 複数map横断のreference safety境界
- atlas drag move
- atlas resize / row-column append / empty-slot系
- slicer高度optionの一部
- browser smoke/E2E

次は **post-PR37 spec-gap hardening**。C0〜C7を再実装しない。

---

## 4. tests / CI

恒久workflow:

```text
.github/workflows/node-tests.yml
```

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

直近確認:

```text
run #111 33963398550 success  PR #38 merge後 / 116 tests pass
run #126 34026542614 success  rendered画像リネーム後
run #129 34032218833 success  rendered 19/40 manifest更新後
```

rendered 19/40 + manifest更新時の基準commit:

```text
e914c57a3afa11cb4d371b2a0907e6c838b9294f
```

---

## 5. 次作業

### Track Bを今そのまま続ける場合 — 現在の直近作業

**最優先は高精細rendered 640を40/40へ進めること。**

次の5体:

```text
reed_serpent
brass_wisp
dusk_bandit
horned_mole
glass_bat
```

作業サイクル:

```text
approved sprite確認
  ↓
1体ずつ独立した高精細画像を生成
  ↓
ユーザーが rendered/640 へPNG upload
  ↓
正式IDへrename
  ↓
rendered manifest更新
  ↓
CI確認
  ↓
次バッチ
```

40/40完了までは、このループを優先する。

詳細: `doc/monster-rendered-640.md`

### Track Aへ切り替える場合

1. **visual map/cell JSON v2 non-destructive round-trip**
2. editor visual DTOのpure serialize/parse/validate
3. map/cell v2 save/load UI
4. legacy v1 backward compatibility
5. CELL layer metadata/current-layer round-trip
6. TOOL / Undo / selectionは非永続
7. semantic round-trip / regression tests

### Track Cへ切り替える場合

1. **post-PR37 spec-gap hardening**
2. stable ID allocator永続化 / deleted ID非再利用
3. blank add
4. unknown-reference delete拒否
5. atlas drag / resize / row-column append
6. lifecycle / round-trip tests
7. browser smoke/E2E

切替:

- `monster` / `640` / `rendered` / `revision` / `review` → Track B
- `tileset` / `atlas` / `map chip` → Track C
- `unified` / `import` / `visual map/cell` → Track A
