# DQ1Editor 開発進捗

最終更新: 2026-09-04 (JST)
対象ブランチ: `master`

## 0. 引継ぎ入口

最初に `doc/HANDOFF.md` を読む。

現在は2トラック並行:

- Track A: unified editor
- Track B: monster asset pipeline

直前作業は Track B。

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
actual state apply   ← 未完成
```

次:

1. P0 gameplay unified import apply
2. P1 visual unified import apply
3. P2 visual map/cell JSON v2 non-destructive round-trip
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
```

初回採用 `r001` は全40体保存済み。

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

### 2.4 editor source/revision UX

`editor.html` Monsters browser:

- `現在採用版` / `作業版 generated` 切替
- approvedは `approved_path`
- workingは `path`
- `current/approved · rNNN` 表示
- `working/generated` 表示
- workspace metadataに revision/source provenance保持
- approved済み個体もReview queueでworkingを再レビュー可能

既存のrepository browser/IIFEスコープ不整合も修正済み。

主要commit:

```text
2fa26888e86cfb458b4ee9e324f58a313f669560
```

### 2.5 status scan

追加:

```text
e8714117a0a37c1258a6b3120866df49e7011e6f  Add monster revision status command
d074d627fee4332ed0b87384ccf962b0b9dbbefb  Test monster revision status command
```

`status` は40体のworking/current approvedをread-onlyで検査し、`changed_count` / `unchanged_count` と各個体SHA-256を返す。

---

## 3. tests / CI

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
```

確認済み:

```text
run #14 33836305903  success  browser source/revision UX後
run #20 33836485215  success  status command/tests後
```

一時的なeditor patch workflow/scriptは適用後に削除済み。

---

## 4. 次作業

直前Track Bを続ける場合:

1. CLI `status` のchanged判定をeditor browserにも表示
2. changed only filterを追加
3. 実際に修正指示が来た個体だけr002へ進める
4. 派生版は必要時に新ID追加

採用/revision/rollback/CI/source切替/CLI差分抽出の基盤は完成済み。

unified/import/Codex/map editorが明示された場合はTrack A P0へ戻る。
