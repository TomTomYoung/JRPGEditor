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

### 2.1 生成・レビュー

40体production roster:

```text
40 / 40 generated
```

初回レビュー後:

```text
candidate   34
needs-edit   5
hold         1
```

needs-edit 5体を再生成:

- `rust_squire`
- `bone_crow`
- `grave_hound`
- `mask_raider`
- `thorn_wyrm`

asset commit:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

再レビュー時点:

```text
candidate   39
needs-edit   0
hold         1
```

review履歴:

```text
assets/monsters/reviews/review-2026-09-04.json
```

### 2.2 正式採用

ユーザーが2026-09-04に現行40体をすべて採用。

```text
approved 40 / 40
rejected   0 / 40
```

`eclipse_titan` も採用済み。以前のholdはレビュー履歴として残す。

現在の採用正本:

```text
assets/monsters/manifest.json
assets/monsters/approvals/approval-2026-09-04.json
```

### 2.3 approved / revision分離

```text
generated/<batch>/<id>.png
  = editable working source

approved/<id>.png
  = current accepted version

revisions/r001/<id>.png
  = immutable initial approval snapshot
```

40体approved snapshot:

```text
d580881fff0357ffeec9ae4b684100b9a120efe5
```

r001 archive:

```text
955f874b15201f8002840e5977ec9675ac6223d2
```

manifest approval/revision metadata:

```text
67a86f518e1bc07bbf835f0494cd7a150bf02664
```

各manifest entry:

```text
status: approved
approved_path: assets/monsters/approved/<id>.png
approved_revision: 1
approved_revision_path: assets/monsters/revisions/r001/<id>.png
```

### 2.4 将来差し替え

運用正本:

```text
doc/monster-revision-workflow.md
```

変更時:

1. generated側だけ修正
2. PNG integrity確認
3. review
4. ユーザー採用判断
5. 新revision `r002` 以降を保存
6. approvedを更新
7. manifest revisionを更新
8. approval record追加

旧revisionは削除・上書きしない。

派生版として同時利用する場合は新IDを作る。

### 2.5 browser

`editor.html` image mode:

- manifest自動読込
- name / ID / tag検索
- family/status filter
- approved_path優先表示
- repository thumbnail
- image mode load
- recommended size/colors
- approval candidate export
- Review queue

残るUX改善候補:

- approved/current と generated/working を明示表示
- revision番号表示
- working sourceを明示的に開く操作

---

## 3. tests / CI

GitHub Actions:

```text
.github/workflows/node-tests.yml
```

push / PR to masterで:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

を実行。

`test/monster-approved-set.test.mjs` は:

- 40/40 approved
- approved_path実在
- revision snapshot実在
- revision番号/path整合
- approved=current revision bytes
- initial approval recordが40 IDを網羅

を検査する。

workflow run #1 はcandidate sheet testの範囲誤判定で1件failure。採用データ自体はpassしていた。

修正commit:

```text
1ec5e63219baf6b0a17d2cf68f045cb2c9bc0ec5
```

修正後workflow run #2:

```text
33833734391
```

結果:

```text
Static check      success
Full Node tests   success
Whitespace check success
```

CI基盤は完成済み。

---

## 4. 次作業

直前Track Bを続ける場合:

1. editorのapproved/current・generated/working・revision表示を整理
2. 実際の差し替え指示が来た個体だけr002へ進める
3. 派生版は必要に応じて新IDを追加

CIを新たに作る作業へは戻らない。

unified/import/Codex/map editorが明示された場合はTrack A P0へ戻る。
