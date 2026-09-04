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

## 3. 将来の差し替え

例: `moss_blob` を描き直す場合。

1. `generated/batch-001/moss_blob.png` を修正または再生成
2. PNG integrityを検証
3. image mode / Review queueで確認
4. ユーザーが新しい版を採用すると判断
5. 現在の `approved/moss_blob.png` は既存revisionに残したままにする
6. 新版を `revisions/r002/moss_blob.png` へ保存
7. `approved/moss_blob.png` を新版へ更新
8. manifestを `approved_revision: 2` / `approved_revision_path: .../r002/...` へ更新
9. approval recordを追加

未採用の試作で `approved/` を上書きしない。

## 4. 一部だけ変更する場合

revision番号は個体単位で進めてよい。

例:

- `moss_blob`: r002
- `ember_moth`: r001のまま

全40体を毎回まとめて更新する必要はない。

## 5. 派生版

別個体として同時使用したい場合は元IDを上書きせず、新IDを作る。

```text
moss_blob_red
moss_blob_elder
```

単なる置換なら元IDを維持してrevisionを進める。

## 6. ロールバック

過去版へ戻す場合は `revisions/rNNN/<id>.png` を参照できる。

ロールバックも新しい採用判断として記録する。過去revisionファイルそのものを削除・改変しない。

## 7. 初回採用

2026-09-04:

- 40 / 40 approved
- initial revision: r001
- `eclipse_titan` もユーザー判断で採用
- 以前のreview上のhold評価は履歴として残す

機械可読な採用記録:

```text
assets/monsters/approvals/approval-2026-09-04.json
```
