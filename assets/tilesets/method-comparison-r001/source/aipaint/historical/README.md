# AIPaint作画時のスクリプト

このフォルダの3ファイルは、比較見本を作った時点のコードをそのまま保存したものです。

`build_tiles.mjs` はアシスタントが指定した輪郭、陰影、ハイライトの位置をAIPaintのコマンド列へ変換しました。`render_jobs.cjs` は実際のAIPaint Webアプリにジョブを渡し、PNG・原稿・レイヤー・描画情報を取得しました。`check_tiles.mjs` は当時のタイルと接続辺を照合しました。

当時の作業ルートには `aipaint-work/AIPaint/` と `output/dq1-comparison/aipaint/` がありました。この保管フォルダは、その実行配置ではありません。実行スクリプト内の共通NodeランタイムやChromiumパスも、当時の環境を記録したものです。

今回保存した完成ジョブは、バッチの `aipaint-32/jobs/` にあります。編集可能原稿とブラウザ出力は `aipaint-32/originals/` です。再描画にはAIPaint公式の `scripts/render.py` を使えます。新配置でジョブと原稿・ハッシュを読み取り照合するスクリプトは、バッチの `scripts/verify_aipaint_jobs.mjs` です。

これらは今回の比較制作を記録し、再実行可能な入力を保全するための資料です。DQ1Editor本体に統合された汎用producerとは扱いません。
