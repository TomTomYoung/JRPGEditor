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

revision helper / CLI:

```text
src/monster-revision.mjs
scripts/monster-revision.mjs
```

読み取り専用確認:

```bash
node scripts/monster-revision.mjs plan <id>
```

ユーザー採用後のみ:

```bash
node scripts/monster-revision.mjs approve <id> --user-approved --note "..."
```

安全条件:

- `--user-approved` 必須
- workingとapprovedが同一ならrevisionを進めない
- current approvedとcurrent revision archiveのbytes一致を要求
- next revisionの上書きを拒否
- revisionは必ず1段だけ進める
- old revisionは削除・上書きしない

### 2.5 browser source/revision UX

`editor.html` image modeに実装済み:

- `現在採用版`
  - `approved_path` を表示/読込
  - `current/approved · rNNN` を表示
- `作業版 generated`
  - `path` を表示/読込
  - `working/generated` を表示
- image workspace metadataに
  - `approved_revision`
  - `approved_revision_path`
  - `source_kind`
  を保持
- Review queueはmanifest statusから独立し、approved個体もworking版を再レビュー可能

browser codeがimage editor IIFE外から内部関数を呼んでいた既存スコープ不整合も修正済み。

UX patch commit:

```text
2fa26888e86cfb458b4ee9e324f58a313f669560
```

### 2.6 今後の差し替えフロー

```text
generatedを変更
  ↓
editor: 作業版 generated で確認
  ↓
Review queue
  ↓
monster-revision.mjs plan <id>
  ↓
ユーザー採用
  ↓
approve <id> --user-approved
  ↓
r002+
  ↓
approved更新 / manifest更新 / approval record
```

派生版として同時利用する場合は新IDを作る。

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

monster追加tests:

```text
test/monster-approved-set.test.mjs
test/monster-revision.test.mjs
test/monster-browser-source.test.mjs
```

検査内容:

- 40/40 approved
- approved_path実在
- revision snapshot実在
- revision番号/path整合
- approved=current revision bytes
- initial approval recordが40 IDを網羅
- revision planは1段だけ進む
- revision metadata updateは対象1体だけ
- browserでapproved/working sourceを切替可能
- source/revision provenanceをimage metadataへ保持
- repository browserがimage editorと同一scope内にある

revision helper追加後のCI run #7:

```text
33835935542
```

結果: success。

---

## 4. 次作業

直前Track Bを続ける場合:

1. working/generated と current approved の内容差分がある個体をbrowser上で見分ける仕組みを追加
2. 実際の差し替え指示が来た個体だけr002へ進める
3. 派生版は必要に応じて新IDを追加

採用/revision/CI/browser source切替の基盤は完成済みなので、同じ基盤を作り直さない。

unified/import/Codex/map editorが明示された場合はTrack A P0へ戻る。
