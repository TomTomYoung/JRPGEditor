# DQ1Editor 作業引継ぎ

最終更新: 2026-09-04 (JST)
対象: `master`

この文書を、別セッション・別担当・Codexへ作業を引き継ぐ際の最初の入口とする。

## 1. 現在の2トラック

### Track A: unified editor

`index.html` のgameplay dataと `editor.html` のvisual dataを unified v2 で扱う開発。

現在地:

```text
editor state
  ↓
forward adapter
  ↓
unified v2
  ↓
export / read-only preview
  ↓
migration preview
  ↓
application plan
  ↓
actual editor-state apply   ← 未完成
```

次の実装優先順位:

1. gameplay unified import apply
2. visual unified import apply
3. visual map/cell JSON v2 non-destructive round-trip
4. unified import/export UX整理
5. その後に入口/UI統合

主要PR:

- PR #29: image mode
- PR #30: asset browser / palette / selection / layer transfer
- PR #31: unified map v2 / migration / validation
- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync
- PR #33: unified export / migration preview / import application plan

PR #33 merge:

```text
d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

### Track B: monster asset pipeline

現在地:

```text
40体 roster確定
  ↓
5 batch × 8体 generated済み
  ↓
一次レビュー / needs-edit 5体再生成 / 再レビュー
  ↓
ユーザーが40体すべて採用
  ↓
approved/ 40体
  ↓
revisions/r001/ 40体
  ↓
manifest 40/40 approved
  ↓
revision helper + 安全CLI
  ↓
editorで current approved / working generated 切替
  ↓
CI回帰検証   ← 現在ここ
```

**現時点で非採用個体は0。40体すべて正式採用。全個体のcurrent revisionはr001。**

`eclipse_titan` は一次レビュー時には美術方向理由でholdだったが、ユーザーが「現状で非採用にはしない。全部採用」と明示したため現行版を正式採用した。以前のhold評価はレビュー履歴として残す。

## 2. monsterの3層構造

```text
assets/monsters/generated/<batch>/<id>.png
  = working source。将来の修正・再生成対象。

assets/monsters/approved/<id>.png
  = current accepted version。ゲームで現在採用中。

assets/monsters/revisions/rNNN/<id>.png
  = immutable approval snapshot。過去版も残す。
```

初回採用は全40体 `r001`。

manifestの各個体は現在:

```json
{
  "status": "approved",
  "path": "assets/monsters/generated/.../<id>.png",
  "approved_path": "assets/monsters/approved/<id>.png",
  "approved_revision": 1,
  "approved_revision_path": "assets/monsters/revisions/r001/<id>.png"
}
```

`path` と `approved_path` を同一用途として扱わない。

## 3. 採用記録 / revision運用

初回採用記録:

```text
assets/monsters/approvals/approval-2026-09-04.json
```

詳細運用:

```text
doc/monster-revision-workflow.md
```

revisionロジック:

```text
src/monster-revision.mjs
```

安全CLI:

```text
scripts/monster-revision.mjs
```

### read-only plan

```bash
node scripts/monster-revision.mjs plan moss_blob
```

確認:

- working/generated path
- current approved path
- current revision
- next revision
- working / approved SHA-256
- workingがcurrent approvedと実際に違うか

`plan` は書き換えない。

### ユーザーが新版を採用した後だけ実更新

```bash
node scripts/monster-revision.mjs approve moss_blob --user-approved --note "pixel cleanup"
```

安全条件:

- `--user-approved` 必須
- workingとapprovedが同一ならrevisionを進めない
- current approved bytesとcurrent revision archive bytesの一致を要求
- 既存next revisionを上書きしない
- revisionは必ず1段だけ進める
- old revisionは削除・改変しない

成功時:

1. working PNG → `revisions/r002+/<id>.png`
2. 同じ新版 → `approved/<id>.png`
3. manifest revision metadataを1段更新
4. `assets/monsters/approvals/` に個体別approval record追加

**現時点ではr002を実際に作った個体は0。**

## 4. editor.html Monsters browser

実装済み:

- manifest自動読込
- name / ID / tag検索
- family/status filter
- repository thumbnail
- `現在採用版` / `作業版 generated` のsource切替
- `現在採用版`
  - `approved_path` を表示/読込
  - `current/approved · rNNN` 表示
- `作業版 generated`
  - `path` を表示/読込
  - `working/generated` 表示
- image workspace metadataに以下を保持
  - `approved_revision`
  - `approved_revision_path`
  - `source_kind`
- recommended size/colors反映
- approved候補PNG export
- manifest update candidate JSON export
- Review queue
- review JSON export/import
- localStorage review state

重要修正:

Repository monster browserがimage editor IIFEの外から内部関数 `loadImageSource` / `imageStatus` を参照していた既存スコープ不整合を修正した。現在はbrowserコードも同じIIFE内。

Review queueもmanifest `status === generated` に依存しない。approved済み個体でもworking版を再レビュー可能。

主要commit:

```text
2fa26888e86cfb458b4ee9e324f58a313f669560
```

## 5. reviewとapprovalを混同しない

レビュー履歴:

```text
assets/monsters/reviews/review-2026-09-04.json
```

レビュー説明:

```text
doc/monster-review-2026-09-04.md
```

採用直前のreview最終時点:

```text
candidate   39
needs-edit   0
hold         1
```

これは採用前の品質評価履歴。

現在の正式採用状態はmanifest / approval recordが正本:

```text
approved 40 / 40
rejected   0 / 40
current revision r001 × 40
```

将来workingを再レビューして `needs-edit` 等にしても、その時点でcurrent approvedを自動的に失効させない。

## 6. 主要commit

needs-edit 5体再生成:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

40体 `approved/` snapshot:

```text
d580881fff0357ffeec9ae4b684100b9a120efe5
```

40体 `revisions/r001/` archive:

```text
955f874b15201f8002840e5977ec9675ac6223d2
```

manifest 40/40 approved + revision metadata:

```text
67a86f518e1bc07bbf835f0494cd7a150bf02664
```

初回approval record:

```text
b954d62f7528b09baff0358964edf7827b44b2b0
```

Node test CI追加:

```text
693fd67eb80362656b2c803b12617100e9f6ab34
```

revision helper:

```text
3cabbf61adbf0b03ba48d9ec8f8e883552656d6a
```

revision CLI:

```text
c7b231e4641ccaba70c147f052cab8e7e77dc38b
```

revision unit tests:

```text
5c7ddf9b1f31062fc1cb25cc9ff030500eb22afd
```

approved/working browser UX + scope fix:

```text
2fa26888e86cfb458b4ee9e324f58a313f669560
```

review static tests updated:

```text
09bb07ea832948df7db8024cc0773cb8cb2967c2
```

browser source tests:

```text
a5e5251d414b5d61bc6dc51ecf05fa494103f13d
```

approval identity test updated for source provenance:

```text
87cdfd4c209da0df097c50a592803ed18c45840f
```

CLI safety integration test:

```text
b668896eba2d9c0773ca68a152597b3d4b33bd94
```

一時的にeditor.htmlへexact patchを適用するため使ったworkflow/scriptは適用完了後に削除済み。恒久workflowは `.github/workflows/node-tests.yml` のみ。

## 7. integrity / tests / CI

過去に `ash_monk.png` がPNG signature/IHDR正常でもIDAT stream破損だったため、`test/monster-assets.test.mjs` はIDAT zlib inflateまで検査する。

主要monster tests:

```bash
node --test \
  test/monster-assets.test.mjs \
  test/monster-roster.test.mjs \
  test/monster-approval.test.mjs \
  test/monster-approved-set.test.mjs \
  test/monster-review.test.mjs \
  test/monster-review-data.test.mjs \
  test/monster-candidate-sheet.test.mjs \
  test/monster-revision.test.mjs \
  test/monster-revision-cli.test.mjs \
  test/monster-browser-source.test.mjs
```

full:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

GitHub Actions:

```text
.github/workflows/node-tests.yml
```

push / PR to masterでfull検証を行う。

browser source UX追加後、旧 `monster-approval.test.mjs` が古い呼び出し文字列を期待して1件failした。実装不具合ではなくテスト更新漏れ。修正後のrun #14:

```text
33836305903
```

は **success**。

## 8. 作業開始時の読書順

共通:

1. `doc/HANDOFF.md`
2. `doc/README.md`
3. `doc/progress.md`
4. `doc/current-spec.md`

monster作業:

5. `doc/monster-asset-pipeline.md`
6. `doc/monster-revision-workflow.md`
7. `doc/monster-roster.md`
8. `assets/monsters/manifest.json`
9. 最新 `assets/monsters/approvals/*.json`
10. 必要なら `assets/monsters/reviews/*.json`
11. `src/monster-revision.mjs`
12. `scripts/monster-revision.mjs`
13. `test/monster-*.test.mjs`

unified作業:

5. `doc/unified-editor-design.md`
6. `doc/codex-image-mode-instructions.md`
7. `src/unified-map.mjs`
8. `src/unified-map-adapters.mjs`
9. `src/unified-import-preview.mjs`
10. `src/unified-import-plan.mjs`
11. 関連 `test/*.test.mjs`

## 9. 次に何をするか

ユーザーが単に「つづけて」「続き」と言う場合は直前Track Bを継続する。

Track Bの次候補:

1. `generated` とcurrent `approved` のbytes差分がある個体を一覧・browserで見分けられるようにする
2. 実際に修正指示が来た個体だけr002以降へ進める
3. 派生版を同時使用したい場合は新IDを追加
4. roster追加が必要になった時だけbatch/manifestを拡張

**採用/revision/rollback/CI/browser source切替の基盤は完成済み。これを作り直さない。**

ユーザーが「Codex」「unified」「import」「map editor」等を明示したらTrack Aへ戻り、P0 gameplay unified import applyを実施する。

## 10. 禁止事項

明示指示がない限り:

- `index.html` / `editor.html` を全面統合しない
- React/Vue等へ移植しない
- 既存名を無意味に変更しない
- image modeを作り直さない
- unified map v2を別形式として作り直さない
- old PR #19/#21/#22/#24をそのままmergeしない
- TOOL layers / Undo / selectionをmap dataへ勝手に永続化しない
- revision履歴を削除・上書きしない
- 未採用のworking試作でapproved版を上書きしない
- ユーザー採用判断なしにr002+へ昇格しない
