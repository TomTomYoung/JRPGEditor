# 最初の比較作成スクリプト

`build_comparison.py` は、最初に比較見本を作成したスクリプトの原本です。画像、配置、比較ボード、自己完結HTMLを同時に出力するため、スクリプト自身のフォルダを出力ルートとして扱います。

当時はそのルートに `generated/source-atlas.png`、`aipaint/atlas/image.png`、`palette.json` などがあり、結果を `generated/32px/`、`generated/16px/`、`aipaint/32px/`、`aipaint/16px/` へ配置しました。AIPaintの描画はこのスクリプトでは行っていません。

この保管フォルダは、その実行配置ではありません。元コードには当時のフォントパスも残しています。ここで再実行して現行バッチを組み立てる用途には使いません。

新配置に対応した、フォントに依存しない生成原画の変換・照合は、バッチ直下の `scripts/reproduce_generated.py` が担当します。比較ボードは当時の原本を `comparison/` に保存しています。
