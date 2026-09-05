# DQ1Editor 開発進捗

最終更新: 2026-09-05 (JST)
対象ブランチ: `master`

## 0. 引継ぎ入口

最初に `doc/HANDOFF.md` を読む。

現在は3トラック並行:

- Track A: unified editor
- Track B: monster asset pipeline
- Track C: tileset / map chip / atlas editor

直前作業は Track C。

---

## 1. Track A — unified editor

主要実装:

- PR #29: image mode
- PR #30: asset browser / quantization / palette / selection / transform / image→layer
- PR #31: unified map v2 / migration / validation
- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync
- PR #33: unified export / preview handoff / migration preview / import application plan

PR #33 merge:

```text
d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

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
visual state apply   ← 未完成
```

次:

1. P0 gameplay unified import apply（完了）
2. P1 visual unified import apply（完了）
3. P2 visual map/cell JSON v2 non-destructive round-trip（次）
4. P3 UI統合

---

## 2. Track B — monster asset pipeline

### 2.1 現在の正式状態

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
  = current accepted

revisions/rNNN/<id>.png
  = immutable accepted snapshot

large/640/<id>.png
  = current approvedから決定的に生成する640×640派生素材
```

初回採用 `r001` は全40体保存済み。640版も40体生成済み。

640版の正本・再生成:

```text
assets/monsters/large/manifest.json
scripts/build-monster-640.mjs
doc/monster-large-640.md
```

### 2.3 revision基盤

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
- approved更新後は640版を再ビルドする

### 2.4 editor source/revision/diff UX

`editor.html` Monsters browser:

- `現在採用版` / `作業版 generated` / `640版` の3ソース切替
- approvedは `approved_path`
- workingは `path`
- 640版は `assets/monsters/large/640/<id>.png`
- `current/approved · rNNN` 表示
- `working/generated` 表示
- `large/640 · from approved rNNN` 表示
- workspace metadataに revision/source provenance保持
- `source_kind` は `approved` / `working` / `large640`
- approved済み個体もReview queueでworkingを再レビュー可能
- manifest読込後にworking/approved PNGをバイト比較
- カードへ `working≠approved` / `working=approved` を表示
- `変更ありだけ` filter
- 差分件数 / 一致件数 / 判定失敗件数を一覧上部へ表示
- Review queueの `次の変更あり` でchanged workingへ直接移動
- review decisionをworking画像fingerprintへ紐付け
- working画像変更後の旧判定はstaleとして保持しつつ未判定扱い
- v1 localStorage review stateをv2へ互換移行
- 再レビュー時に旧stale recordをhistoryへ保存
- 640版を開いてもreview/approval/revisionは自動変更しない

既存のrepository browser/IIFEスコープ不整合も修正済み。

主要commit:

```text
2fa26888e86cfb458b4ee9e324f58a313f669560  approved/working source UX + scope fix
4615624dc8f1b369ee83a91807547a0d307bcf13  working/approved diff display + changed-only filter
9aaebdaf67f6fb10425856937dbd074cd358f596  next changed review navigation
91fc4800d88d4d7bd5a8ccd31dea2e30ff1585ce  40 monster 640 derivatives
81c69f5e3e9ddf991b56f451ba4b4aac88f3851b  editor 640 source integration
```

### 2.5 CLI status scan

```text
e8714117a0a37c1258a6b3120866df49e7011e6f  Add monster revision status command
d074d627fee4332ed0b87384ccf962b0b9dbbefb  Test monster revision status command
```

`status` は40体のworking/current approvedをread-onlyで検査し、`changed_count` / `unchanged_count` と各個体SHA-256を返す。

### 2.6 640 derivative build

```bash
node scripts/build-monster-640.mjs
node --test test/monster-large-assets.test.mjs
```

- 48×48は13倍nearest-neighborで624×624にし、640透明canvas中央配置
- 64×64は10倍で640×640
- large manifestへsource revision / source SHA-256 / output SHA-256を記録
- large setは新しいapproval revisionではない

---

## 3. Track C — tileset / map chip / atlas editor

状態: **C0〜C7実装済み**。

`index.html` は従来の固定grid PNG modeに加えてmanifest tilesetを読み込み、stable IDからatlas rectを解決して描画できる。tilesetの編集・repackは引き続き専用の `tileset.html` が担当する。

- #34 C0 model / validation / legacy adapter
- #35 C1 slicer / deterministic packer / atlas core
- #36 C2 UI + C3 pixel editor baseline + C4 manifest consumer baseline
- #37 C5 compact/bundle + C6 animation + C7 autotile、およびC2〜C4拡張

最新master runtime:

```text
0f959dc57a8054a36a87af0c42dd3d875ab15005
```

実装済み:

- legacy grid / manifest tileset dual consumer
- stable ID → atlas rect rendering
- slicer / row-major repack / compact repack / power-of-two option
- chip pixel editor / selection / copy-paste / Undo-Redo / transforms / repeat preview
- duplicate / individual tile export / multi-select arrange
- map usage countと、usage情報がある場合のreferenced delete拒否
- deterministic ZIP bundle
- animation validation / CRUD / preview / gameplay frame resolution
- explicit bitmask-4 autotile rule / gameplay brush

新規・拡張module:

- `src/tileset-io.mjs`
- `src/tileset-animation.mjs`
- `src/tileset-autotile.mjs`
- `src/tileset-map-refs.mjs`
- `src/tileset-packer.mjs`
- `src/tileset-validation.mjs`

実装済みのC0/C1 pure APIを利用したC2 UIとC3 map chip pixel editorに加え、C4で `index.html` のmanifest consumerを追加した。legacy grid modeを維持しながらmanifest/atlas読込、stable ID→rect描画、tile検索、missing reference警告に対応する。

C5ではdeterministic compact packing、power-of-two atlas option、map usage count、参照中tileの削除拒否、tile duplicate、individual chip PNG export、multi-select rect arrangement、manifest/atlas/chipsを含むZIP source bundleを実装済み。

C6ではanimation定義のvalidation/CRUD/frame resolution、`tileset.html` の編集・再生preview、`index.html` のrepresentative tile ID runtime描画を実装済み。

C7では明示的4-neighbor bitmask autotile ruleのvalidation/CRUDと、affected neighborsだけを再評価して結果tile IDを保存するgameplay brushを実装済み。Track CのC0〜C7工程は完了。

- blank tile add
- deleted ID非再利用の永続保証。現duplicateは `max(existing id)+1` のため最大ID削除後に再利用し得る
- usage未読込時のdelete safety。現状は参照状態unknownでもdelete可能
- 複数map横断のreference safety
- atlas drag move
- atlas canvas resize / row-column append / empty-slot系
- slicer高度optionの一部
- browser smoke/E2E

次は **post-PR37 spec-gap hardening**。C0〜C7を再実装しない。

## 4. tests / CI

恒久workflow:

```text
.github/workflows/node-tests.yml
```

push / PR to master:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster主要tests:

```text
test/monster-assets.test.mjs
test/monster-roster.test.mjs
test/monster-approval.test.mjs
test/monster-approved-set.test.mjs
test/monster-review.test.mjs
test/monster-review-data.test.mjs
test/monster-candidate-sheet.test.mjs
test/monster-revision.test.mjs
test/monster-revision-cli.test.mjs
test/monster-browser-source.test.mjs
test/monster-diff-filter.test.mjs
test/monster-large-assets.test.mjs
test/monster-review-fingerprint.test.mjs
```

確認済み:

```text
run #14 33836305903  success  browser source/revision UX後
run #20 33836485215  success  status command/tests後
run #29 33836841714  success  changed-only filter + diff test + one-time workflow cleanup後
run #41 33837849084  success  640 derivative set/docs後
run #83 33866068386  success  Track C1 merge後のmaster full CI
run #96 33941657082  success  PR #36 merge後 / 89 tests pass / C2-C4 baseline
run #105 33957628029 success  PR #37 merge後 / 105 tests pass / C5-C7主要機能
```

640 source integrationでは旧 `monster-approval.test.mjs` が2値source前提で一度fail。期待値を3値へ更新後、patch workflow内full Node testはsuccess。

editorへのexact patchに使う一時workflow/scriptは適用後に必ず削除。恒久workflowは `node-tests.yml` のみ。

---

## 5. 次作業

直前Track Bを続ける場合:

1. revision approveと640派生再生成の連携を整理する
2. 実際に修正指示が来た個体だけr002へ進める
3. r002採用後は640派生版も再ビルドする
4. 派生版は必要時に新ID追加
5. roster追加が必要になった時だけbatch/manifestを拡張

採用/revision/rollback/CI/source切替/CLI差分抽出/editor差分表示/changed-only navigation/640派生生成/640 source browsing/review fingerprint失効判定の基盤は完成済み。

Track Cを続ける場合:

1. C0 pure tileset model / validation / legacy grid adapter（完了）
2. C1 slicer / atlas core / deterministic row-major packing（完了）
3. C2 `tileset.html` UI（完了）
4. C3 chip pixel editor
5. C4 `index.html` manifest tileset consumer integration

`tileset` / `atlas` / `map chip` が明示された場合はTrack Cへ進む。

unified/import/Codex/map editorが明示された場合はTrack Aへ戻る。Gameplay unified import applyは実装済み。既存import analysis/application planを必須経路とし、明示Apply、size mismatch/cross-domain rejection、editor schema validation、atomic map replacement、UI/canvas同期に対応する。次候補はvisual unified import apply。
