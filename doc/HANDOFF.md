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
一次レビュー
  ↓
needs-edit 5体再生成
  ↓
再レビュー
  ↓
採用確認
  ↓
ユーザーが40体すべて採用
  ↓
approved/ 40体作成
  ↓
r001 revision snapshot 40体作成
  ↓
manifest 40/40 approved
  ↓
GitHub Actions検証成功   ← 現在ここ
```

**現時点で非採用個体は0。40体すべて正式採用。**

`eclipse_titan` は一次レビューでは美術方向理由でholdだったが、ユーザーが「現状で非採用にはしない。全部採用」と明示したため、現行版を正式採用した。以前のhold評価はレビュー履歴として残す。

## 2. monsterの3層構造

今後の差し替えを容易にするため、採用と作業原本を分離した。

```text
assets/monsters/generated/<batch>/<id>.png
  = 作業原本。将来の修正・再生成対象。

assets/monsters/approved/<id>.png
  = 現在ゲームで採用中の版。

assets/monsters/revisions/rNNN/<id>.png
  = 採用時点の固定スナップショット。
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

## 3. 採用記録・revision運用

機械可読な初回採用記録:

```text
assets/monsters/approvals/approval-2026-09-04.json
```

差し替え運用:

```text
doc/monster-revision-workflow.md
```

将来1体だけ変更する場合でも全40体を更新する必要はない。

例:

```text
moss_blob r001
  ↓ generatedを修正
review
  ↓ user approval
moss_blob r002
```

その際:

- r001は残す
- 新版を `revisions/r002/moss_blob.png` に保存
- `approved/moss_blob.png` を新版へ更新
- manifestの `approved_revision` を2へ更新
- 新しいapproval recordを追加

未採用の試作で `approved/` を上書きしない。

派生版として旧版と新版を同時利用する場合は元IDを上書きせず、新IDを追加する。

## 4. reviewとapprovalを混同しない

レビュー履歴:

```text
assets/monsters/reviews/review-2026-09-04.json
```

レビュー説明:

```text
doc/monster-review-2026-09-04.md
```

レビュー最終時点は:

```text
candidate   39
needs-edit   0
hold         1
```

これは**採用前の品質評価履歴**であり、現在の採用状態ではない。

現在の正式採用状態はmanifest / approval recordが正本:

```text
approved 40 / 40
rejected   0 / 40
```

## 5. asset関連主要commit

needs-edit 5体の再生成:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

40体の `approved/` snapshot作成:

```text
d580881fff0357ffeec9ae4b684100b9a120efe5
```

40体の `revisions/r001/` archive作成:

```text
955f874b15201f8002840e5977ec9675ac6223d2
```

manifestを40/40 approved + revision metadataへ更新:

```text
67a86f518e1bc07bbf835f0494cd7a150bf02664
```

初回approval record:

```text
b954d62f7528b09baff0358964edf7827b44b2b0
```

revision workflow doc:

```text
4ff278a5813a540368f9a802d9abd6dfdfc48d5c
```

approved/revision整合性test:

```text
87e6c29899b405b703afda5d42ed687869d8c2f6
```

GitHub Actions workflow追加:

```text
693fd67eb80362656b2c803b12617100e9f6ab34
```

candidate sheet testの範囲誤判定修正:

```text
1ec5e63219baf6b0a17d2cf68f045cb2c9bc0ec5
```

## 6. monster browser / image mode

`editor.html` image modeには以下が実装済み。

- manifest自動読込
- name / ID / tag検索
- family/status filter
- repository thumbnail
- `approved_path` があればapproved版を優先表示
- clickでimage modeへ読込
- recommended size/colors反映
- approved候補PNG export
- manifest update candidate JSON export
- Review queue
- review JSON export/import
- localStorage review state

現在ブラウザ表示はapproved版を優先するが、カード上では `approved/current` と `generated/working` の区別やrevision番号をまだ明示していない。これは次のUX改善候補。

ブラウザからGitHubへ自動commitはしない。

## 7. integrity / CI

過去に `ash_monk.png` がPNG signature/IHDR正常でもIDAT stream破損だったため、`test/monster-assets.test.mjs` はIDAT zlib inflateまで確認する。

`test/monster-approved-set.test.mjs` は:

- 40体すべてstatus=approved
- approved_path実在
- approved_revision_path実在
- revision番号とpath一致
- 現行approved bytesとcurrent revision bytes一致
- 初回approval recordが40 IDを一度ずつ含む

を検査する。

GitHub Actions:

```text
.github/workflows/node-tests.yml
```

push / PR to `master` で:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

を実行する。

初回runはcandidate sheet testの範囲指定ミスで1件failしたが、採用データ自体の不整合ではなかった。範囲を `Batch 001` からHold直前までに限定して修正後、run #2 (`33833734391`) は **success**。Static check / full Node tests / whitespace check がすべてpassした。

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
11. `test/monster-*.test.mjs`

unified作業:

5. `doc/unified-editor-design.md`
6. `doc/codex-image-mode-instructions.md`
7. `src/unified-map.mjs`
8. `src/unified-map-adapters.mjs`
9. `src/unified-import-preview.mjs`
10. `src/unified-import-plan.mjs`
11. 関連 `test/*.test.mjs`

## 9. 次に何をするか

ユーザーが単に「つづけて」と言う場合、直前のTrack Bを継続する。

Track Bで今後優先すること:

1. editorでapproved/current・generated/working・revision番号を明示的に見分けられるUXを追加
2. 将来修正指示が来た個体だけr002以降へ進める
3. 派生版なら元ID上書きではなく新IDを追加

CI接続は完了済みなので、再度CI基盤を作る作業へ戻らない。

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
- 未採用の試作でapproved版を上書きしない

## 11. tests

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster主要:

```bash
node --test \
  test/monster-assets.test.mjs \
  test/monster-roster.test.mjs \
  test/monster-approval.test.mjs \
  test/monster-approved-set.test.mjs \
  test/monster-review.test.mjs \
  test/monster-review-data.test.mjs \
  test/monster-candidate-sheet.test.mjs
```

最新確認済みCI run #2 (`33833734391`): success。
