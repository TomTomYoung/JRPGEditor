# 生成水際アニメーション r001

2026-10-04制作。32px原稿と16px派生のcandidateです。基準masterは `2f2fef86c7f2593e54073fa8d9373c235d7ceeec`（PR #44 merged）。静止版は別バッチとして保持します。

16形状×4フレームの64枠を収録しました。新規制作はf1〜f3の48枠、f0の16枠と表示補助の草地1枚は再利用です。各コレクション65枚、個別PNGは両寸法で130枚です。1フレーム180ms、1周期720ms、16定義のループです。

素材管理IDは `overworld-shoreline-animation-generated-r001-32` と `overworld-shoreline-animation-generated-r001-16` です。状態は全て `candidate / user_approved: false`。既存マップは変更しません。

制作方法と検証範囲は [制作記録](../../../doc/overworld-shoreline-animation-generated-r001.md) に記載しています。

## 保存物

[source/generation.json](source/generation.json) は組み込みimagegenによる3回の編集履歴、[source/prompts](source/prompts/) は実行した英語プロンプトと日本語訳です。[source/generated](source/generated/) に生成PNGをそのまま保存しています。編集対象のf0原画、固定する岸の成分、f0水面成分、草地は [source/reference](source/reference/) に再利用元と同じバイト列で保存しています。

[source/conversion.json](source/conversion.json) は入力SHA-256、全画面切り出し、BOX縮小、共通16色、辺の固定、岸の合成、ID規則と再生時間を記録します。[palette.json](palette.json) は既存比較版と同一です。[masks](masks/) の白い深水域だけがアニメーション対象です。

[generated-32](generated-32/) と [generated-16](generated-16/) は個別PNG、Manifest、Atlas、production、配置JSONとf0の配置PNGです。配置は閲覧専用です。

[evidence](evidence/) は全コマ一覧、全コマ配置PNG、ループGIF、縮小直後と辺固定後の成分、画素・接続・Manifest・ブラウザ・パッケージ検証、入力保全記録とローカルテスト結果です。GIFも共通パレットを使い、保存後の4フレームを元の配置画素と照合しています。

## 保存入力からの再現

Python 3.10以降、Pillow 10.1以降、NumPyが必要です。今回の記録環境はPillow 12.3.0、NumPy 2.3.5です。リポジトリルートから実行します。

```bash
python assets/tilesets/overworld-shoreline-animation-generated-r001/scripts/reproduce.py
```

引数なしでは読取専用で、入力ハッシュ、全PNG画素、Manifest/production/sample、f0一致、固定岸、全位相の辺、フレーム差、GIFの色と再生時間を検証します。原画を再生成せず保存入力を使います。静止版バッチもリポジトリ内に必要です。

```bash
python assets/tilesets/overworld-shoreline-animation-generated-r001/scripts/reproduce.py --output /tmp/dq1-water-animation-rebuild
node assets/tilesets/overworld-shoreline-animation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-shoreline-animation-generated-r001/scripts/verify_browser.cjs
```

`--output` は未作成の外部ディレクトリに限り、既存バッチへの上書きを拒否します。Manifest検証とブラウザ検証は `evidence` の検証記録を更新します。後者はPlaywrightを解決できる環境が必要で、`CODEX_PRIMARY_RUNTIME_NODE_MODULES` を指定する場合はその直下のPlaywrightを使います。

## 範囲

全16形状で4枚の異なるフレームを確認しました。全フレームの岸と外周は固定されています。4近傍の中央通水部分と同じ角文脈の全辺は全16通りの位相組合せで接続します。斜め内角の制約は静止版から引き継ぎ、47タイル相当の完全な角接続は保証しません。水面模様と位相はタイルごとに反復します。390px幅の素材管理では長いbatch名による21pxの横はみ出しを記録しています。
