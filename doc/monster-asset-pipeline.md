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
```

現時点で非採用個体は0。

初回採用revision:

```text
r001
```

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

### generated

```text
assets/monsters/generated/<batch>/<id>.png
```

作業原本。

将来:

- 再生成
- pixel cleanup
- palette変更
- silhouette変更

を行ってよい。

### approved

```text
assets/monsters/approved/<id>.png
```

現在採用中の版。

未採用の試作で上書きしない。

### revisions

```text
assets/monsters/revisions/rNNN/<id>.png
```

採用時点の固定snapshot。

現在全40体:

```text
r001
```

旧revisionは削除・上書きしない。

---

## 4. manifest

現在の採用個体:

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
- `approved_revision_path`: immutable snapshot matching current approved version

editorは `approved_path` があればそちらを優先表示する。

---

## 5. 初回採用

2026-09-04にユーザーが40体すべて採用。

approved snapshot commit:

```text
d580881fff0357ffeec9ae4b684100b9a120efe5
```

r001 archive commit:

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

## 6. 将来の差し替え

詳細:

```text
doc/monster-revision-workflow.md
```

基本:

```text
working generated
  ↓ 修正
integrity check
  ↓
review
  ↓
user approval
  ↓
new revision snapshot
  ↓
approved更新
  ↓
manifest revision更新
  ↓
approval record追加
```

例:

```text
moss_blob r001 → r002
```

他39体を同時更新する必要はない。

---

## 7. 派生版

置換なら同じID + revisionを進める。

同時に別個体として使うなら新ID:

```text
moss_blob_red
moss_blob_elder
```

元IDを失わない。

---

## 8. 画像規格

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

## 9. Review queue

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

## 10. PNG integrity

過去に `ash_monk.png` で、signature/IHDR正常だがIDAT stream破損を経験した。

そのため `test/monster-assets.test.mjs` はIDAT zlib inflateまで確認する。

生成・差し替え時は必ずintegrityを確認する。

---

## 11. tests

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

`test/monster-approved-set.test.mjs`:

- 40/40 approved
- approved_path exists
- approved_revision_path exists
- revision number/path一致
- approved bytes = current revision bytes
- initial approval recordが40 IDsを正確に保持

---

## 12. 次作業

Track Bを続けるなら:

1. CIでNode testsを自動化
2. editor上でapproved current / generated working / revision番号を明示
3. 差し替え依頼が来た個体だけr002以降へ進める

40体を再生成し直す作業へ戻らない。
