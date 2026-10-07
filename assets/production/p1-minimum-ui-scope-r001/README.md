# P1 minimum coverage and UI production scope r001

基準: PR #84 merged master `5b8f53bd856a67533c238d1632474499fc7c68fc`。

[制作範囲・判断](../../../doc/p1-minimum-ui-scope-r001.md)を参照してください。今回の新規画像生成・UI素材追加・catalog変更は0件です。

- `scope.json` / `inventory.json`: P1最低候補条件、76Manifest、860PNGとAtlas領域の照合。
- `source-dependencies.json`: 基準Git blob / SHA-256 / byte sizeで固定した1,068入力。
- `source/`: 基準時の制作計画・不足台帳と完全Git treeからの調査範囲。
- `consumer-contract.json` / `consumer-inventory.json`: 現行36 HTML/srcの照合とUI用途の境界。
- `next-batch.json` / `geometry-contract.json`: 未制作のUI5用途、各13枚、原画4題材の制作契約。
- `evidence/`: 定義検証・寸法検査・図・関連回帰27件・静的検査。

図と形状検査は設計用です。生成済みUI、アプリの9slice実装、正式採用を表すものではありません。原画の実送信プロンプトは次の生成バッチで保存します。

repository rootから再現します。

```sh
python assets/production/p1-minimum-ui-scope-r001/scripts/audit.py --check
python assets/production/p1-minimum-ui-scope-r001/scripts/verify_geometry.py --check
node assets/production/p1-minimum-ui-scope-r001/scripts/verify_manifest.mjs
```

後続で入力が変わった場合は、基準commitの作業コピーにこの記録ディレクトリを重ねてください。`audit.py --pin <Git-tree-index.json>` は初回採取用、`--check` は固定入力に対する再検査です。制作計画・不足台帳だけは保存済み基準snapshotを読みます。
