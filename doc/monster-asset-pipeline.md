# DQ1Editor モンスター素材作成・格納方針

最終更新: 2026-09-04 (JST)
対象: `master`

作業引継ぎは `doc/HANDOFF.md` を先に読む。

## 1. 目的

DQ1Editor image mode / asset browserで扱える、軽量なオリジナルJRPGモンスター素材群を整備する。

「DQ1くらい」は既存作品の固有キャラクターを複製する意味ではなく、初期家庭用JRPG程度の情報量・少色・単体シルエット・低解像度可読性を設計目安とする。

---

## 2. 現在地

40体production roster:

```text
40 / 40 generated
40 / 40 approved
0 rejected
```

初回採用revision:

```text
r001 × 40
```

現時点でr002以上へ昇格した個体は0。

正本:

```text
assets/monsters/manifest.json
assets/monsters/approvals/approval-2026-09-04.json
```

review履歴:

```text
assets/monsters/reviews/review-2026-09-04.json
```

`eclipse_titan` はreview上はhold履歴があるが、ユーザー明示判断により現行版を採用済み。

---

## 3. assetの3層

### generated / working

```text
assets/monsters/generated/<batch>/<id>.png
```

作業原本。将来の再生成・pixel cleanup・palette変更・silhouette変更はここで行う。

### approved / current

```text
assets/monsters/approved/<id>.png
```

現在採用中の版。未採用workingで上書きしない。

### revisions / immutable history

```text
assets/monsters/revisions/rNNN/<id>.png
```

採用時点の固定snapshot。旧revisionは削除・上書きしない。

---

## 4. manifest

```json
{
  "id": "moss_blob",
  "status": "approved",
  "path": "assets/monsters/generated/batch-001/moss_blob.png",
  "approved_path": "assets/monsters/approved/moss_blob.png",
  "approved_revision": 1,
  "approved_revision_path": "assets/monsters/revisions/r001/moss_blob.png"
}
```

意味:

- `path`: working source
- `approved_path`: current accepted asset
- `approved_revision`: current accepted revision number
- `approved_revision_path`: immutable snapshot matching current approved

---

## 5. 初回採用

2026-09-04にユーザーが40体すべて採用。

approved snapshot:

```text
d580881fff0357ffeec9ae4b684100b9a120efe5
```

r001 archive:

```text
955f874b15201f8002840e5977ec9675ac6223d2
```

manifest更新:

```text
67a86f518e1bc07bbf835f0494cd7a150bf02664
```

approval record:

```text
assets/monsters/approvals/approval-2026-09-04.json
```

---

## 6. editor browser

`editor.html` image modeのMonsters browser:

- manifest自動読込
- name / ID / tag検索
- family/status filter
- thumbnail
- `現在採用版` / `作業版 generated` source切替
- approvedは `approved_path` を使用
- workingは `path` を使用
- `current/approved · rNNN` 表示
- `working/generated` 表示
- image workspaceに `approved_revision` / `approved_revision_path` / `source_kind` 保持
- Review queue

Review queueはmanifest approval statusと独立。approved個体のworking版も再レビューできる。

Repository browserがimage editorのIIFE外から内部関数を参照していた既存スコープ不整合も修正済み。

---

## 7. 差し替え / revision CLI

詳細:

```text
doc/monster-revision-workflow.md
```

実装:

```text
src/monster-revision.mjs
scripts/monster-revision.mjs
```

### 全個体working差分

```bash
node scripts/monster-revision.mjs status
node scripts/monster-revision.mjs status --changed-only
```

current approvedとworkingをSHA-256で比較するread-only scan。

### 1体plan

```bash
node scripts/monster-revision.mjs plan <id>
```

### ユーザー採用後だけrevision更新

```bash
node scripts/monster-revision.mjs approve <id> --user-approved --note "..."
```

`--user-approved` 必須。

拒否条件:

- working == current approved
- current approved != current revision archive
- next revisionが既存
- revision metadata不整合
- revision飛ばし

基本フロー:

```text
working generated
  ↓ 修正
status --changed-only
  ↓
integrity check
  ↓
editor working表示 / review
  ↓
plan <id>
  ↓
user approval
  ↓
approve <id> --user-approved
  ↓
new immutable revision
  ↓
current approved更新
  ↓
manifest + approval record
```

一部個体だけr002へ進めてよい。他39体を同時更新する必要はない。

---

## 8. 派生版

単なる置換なら同じID + revisionを進める。

同時に別個体として使うなら新ID:

```text
moss_blob_red
moss_blob_elder
```

元IDを失わない。

---

## 9. 画像規格

通常:

```text
48×48 PNG
```

大型/boss:

```text
64×64 PNG
```

原則:

- transparency
- 単体
- 正方形
- 中央配置
- 少色
- 小サイズでシルエットが読める

---

## 10. Review queue

`editor.html` image modeに実装済み:

- previous / next
- next unreviewed
- candidate
- needs-edit
- hold
- clear
- note
- review JSON export/import
- localStorage persistence

review decisionとmanifest approvalは別概念。

---

## 11. PNG integrity

過去に `ash_monk.png` で、signature/IHDR正常だがIDAT stream破損を経験した。

そのため `test/monster-assets.test.mjs` はIDAT zlib inflateまで確認する。

生成・差し替え時は必ずintegrityを確認する。

---

## 12. tests / CI

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster主要:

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

恒久CI:

```text
.github/workflows/node-tests.yml
```

確認済み:

```text
run #14 33836305903 success
run #20 33836485215 success
```

---

## 13. 次作業

Track Bを続けるなら:

1. CLI `status` のchanged判定をeditor browserにも表示
2. changed-only filterを追加
3. 差し替え依頼が来た個体だけr002以降へ進める
4. 派生版は必要時だけ新ID追加

40体を再生成し直す作業、CI基盤再構築、revision基盤再設計へ戻らない。
