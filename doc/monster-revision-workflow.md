# モンスター素材 差し替え・revision運用

最終更新: 2026-09-04 (JST)

## 1. 目的

現行40体はすべて採用済みだが、今後の再生成・描き直し・色替え・派生版作成を妨げない。

採用と固定化を同一視せず、次の3層を分ける。

```text
generated/<batch>/<id>.png
  = 作業原本。将来編集してよい。

approved/<id>.png
  = 現在ゲームで採用中の版。

revisions/rNNN/<id>.png
  = 過去を含む採用時点の固定スナップショット。
```

初回採用は `r001`。

## 2. manifest

採用個体は以下を保持する。

```json
{
  "status": "approved",
  "path": "assets/monsters/generated/batch-001/moss_blob.png",
  "approved_path": "assets/monsters/approved/moss_blob.png",
  "approved_revision": 1,
  "approved_revision_path": "assets/monsters/revisions/r001/moss_blob.png"
}
```

`path` と `approved_path` を同一用途にしない。

## 3. editor.html での確認

Monsters browserには素材版の切替を設けている。

```text
現在採用版
  → approved_pathを表示・読込
  → current/approved · rNNN と表示

作業版 generated
  → pathを表示・読込
  → working/generated と表示
```

カードにはfamily / manifest status / source種別 / current revisionを表示する。

画像編集へ読み込んだ後も `monsterAsset` metadataに以下を保持する。

```text
approved_revision
approved_revision_path
source_kind = approved | working
```

Review queueはmanifest `status` とは独立して全monsterを対象にできる。したがって、すでにapprovedの個体でもworking版を再レビューできる。

## 4. 差し替えCLI

実装:

```text
src/monster-revision.mjs
scripts/monster-revision.mjs
```

### 全個体のworking差分確認

```bash
node scripts/monster-revision.mjs status
```

40体のcurrent approvedとworking/generatedをSHA-256で比較し、個体ごとに `changed: true/false` を返す。

変更がある個体だけ:

```bash
node scripts/monster-revision.mjs status --changed-only
```

これはread-only。manifest / PNG / revisionを変更しない。

用途:

- どのworking assetが採用版から変わっているか一括確認
- 差し替え待ち個体の抽出
- 意図しないworking変更の検知

### 1体のread-only plan

```bash
node scripts/monster-revision.mjs plan moss_blob
```

確認するもの:

- working/generated path
- current approved path
- current revision
- next revision
- working PNGとapproved PNGのSHA-256
- 実際に画像が変わっているか

`plan` はファイルを書き換えない。

### ユーザー採用後の実更新

```bash
node scripts/monster-revision.mjs approve moss_blob --user-approved --note "pixel cleanup"
```

`approve` は `--user-approved` が無い限り拒否する。

また以下も拒否する。

- working PNGとcurrent approved PNGが同一
- next revision pathが既に存在
- current approvedとcurrent revision archiveのbytesが不一致
- manifest revision metadataが不正
- revisionを2段以上飛ばす更新

成功時:

1. working PNGを新しい `revisions/rNNN/<id>.png` へ保存
2. `approved/<id>.png` を同じ新版へ更新
3. manifestの `approved_revision` / `approved_revision_path` を1段進める
4. `assets/monsters/approvals/` に個体別approval recordを追加

旧revisionは変更しない。

## 5. 将来の差し替え

例: `moss_blob` を描き直す場合。

1. `generated/batch-001/moss_blob.png` を修正または再生成
2. PNG integrityを検証
3. `node scripts/monster-revision.mjs status --changed-only` で差し替え待ちを確認
4. `editor.html` の `作業版 generated` で表示
5. Review queueで確認
6. `node scripts/monster-revision.mjs plan moss_blob` で差分・次revisionを確認
7. ユーザーが新しい版を採用すると判断
8. `approve ... --user-approved` を実行
9. Node tests / `git diff --check` を通す
10. commit

未採用の試作で `approved/` を上書きしない。

## 6. 一部だけ変更する場合

revision番号は個体単位で進めてよい。

例:

- `moss_blob`: r002
- `ember_moth`: r001のまま

全40体を毎回まとめて更新する必要はない。

## 7. 派生版

別個体として同時使用したい場合は元IDを上書きせず、新IDを作る。

```text
moss_blob_red
moss_blob_elder
```

単なる置換なら元IDを維持してrevisionを進める。

## 8. ロールバック

過去版へ戻す場合は `revisions/rNNN/<id>.png` を参照できる。

ロールバックも新しい採用判断として記録する。過去revisionファイルそのものを削除・改変しない。

## 9. テスト

revision処理:

```bash
node --test test/monster-revision.test.mjs
node --test test/monster-revision-cli.test.mjs
```

browser source/revision UX:

```bash
node --test test/monster-browser-source.test.mjs
node --test test/monster-review.test.mjs
```

全体:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

GitHub Actions `Node tests` でもpush/PRごとに実行する。

## 10. 初回採用

2026-09-04:

- 40 / 40 approved
- initial revision: r001
- `eclipse_titan` もユーザー判断で採用
- 以前のreview上のhold評価は履歴として残す

機械可読な採用記録:

```text
assets/monsters/approvals/approval-2026-09-04.json
```
