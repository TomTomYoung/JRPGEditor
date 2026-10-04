# マップチップ制作方式の比較と制作手順

記録日: 2026-10-04（JST）

対象: `assets/tilesets/method-comparison-r001/`

## 1. 今後の制作方針

今後のマップチップ制作は、画像生成で原画を作り、縮小・減色してドット化する方法を標準にします。2026-10-04に両方式の見本を確認したうえで指定された制作方針です。

今回作った画像生成版とAIPaint直接作画版は、原画・編集可能原稿・描画ジョブ・変換スクリプト・比較見本・検証記録を含めて両方保存します。AIPaintで作る手順も残し、必要に応じて画素単位の調整や接続辺の整形に使える状態を保ちます。

今回の `r001` は比較用の見本候補です。制作方式の決定だけで、この版の全チップが本採用になったり、ゲーム本体の使用素材が切り替わったりするわけではありません。制作方式、個別素材の採用状態、マップへの適用状態は別々に記録します。

## 2. 比較見本

### 2.1 32×32ピクセルのチップ単体

左側が画像生成からドット化した版、右側がAIPaintで直接作画した版です。拡大表示には最近傍補間を使っています。

![同じ16題材を32×32ピクセルで比較したチップ一覧](../assets/tilesets/method-comparison-r001/comparison/DQ1-tiles-32px-comparison.png)

### 2.2 同じ10×10セルのマップへ配置

各方式のチップを同じセル配置に並べた表示見本です。32ピクセル版のマップ原寸は320×320ピクセルです。

![両方式を同じ10×10セルへ配置した32ピクセル版マップ](../assets/tilesets/method-comparison-r001/comparison/DQ1-map-32px-comparison.png)

[比較HTML](../assets/tilesets/method-comparison-r001/comparison/DQ1-mapchip-comparison.html)では、32ピクセル／16ピクセル、マップ／チップ一覧／アトラス／3×3反復、表示倍率を切り替えられます。画像を埋め込んだHTMLなので、ダウンロードしてブラウザで開けます。

[16ピクセルのチップ比較](../assets/tilesets/method-comparison-r001/comparison/DQ1-tiles-16px-comparison.png)、[16ピクセルのマップ比較](../assets/tilesets/method-comparison-r001/comparison/DQ1-map-16px-comparison.png)、[草地・水・道の3×3反復比較](../assets/tilesets/method-comparison-r001/comparison/DQ1-repeat-comparison.png)も保存しています。

## 3. 比較条件と読み取り方

両方式で共通にした条件は次のとおりです。

1. 題材は16種類です。1段目は草地A・草地B・土・水、2段目は木・森・岩・山、3段目は縦道・横道・北東の曲がり角・十字路、4段目は家・城・洞窟・水平の橋です。
2. 基本原稿は1チップ32×32ピクセルです。4×4チップのアトラスは128×128ピクセルになります。
3. 使用できる色は同じ16色です。AIPaint側はこのパレットで直接描き、画像生成側は原画を縮小してからこのパレットへ減色しています。
4. 10×10セルのマップ配置は全セットで共通です。[配置データ](../assets/tilesets/method-comparison-r001/sample-map-layout.json)を保存しています。
5. 16×16ピクセル版は、両方式とも32ピクセル版を同じBOX平均縮小と減色処理に通した派生です。16ピクセル向けに描き直した原稿ではありません。

共通パレットは次の16色です。[palette.json](../assets/tilesets/method-comparison-r001/palette.json)を正本とします。

```text
#202D36  #33433F  #3E5945  #568447
#7CA35B  #A8BC70  #6B604E  #947B53
#C6A16A  #E0C48B  #455A66  #66818A
#92A0A0  #39738B  #63A7AF  #E7D9AC
```

同じ題材・パレット・配置を使っていますが、筆致、輪郭、対象の占有面積、道幅、細部まで一致させた比較ではありません。例えば、生成側のプロンプトでは道幅をセルの3分の1と指定し、AIPaint側では32ピクセル中16ピクセルの領域を道として描いています。建物の高さや屋根の形にも差があります。

作業条件も完全には対称ではありません。画像生成は1回で、生成後に輪郭や道幅を描き直す手修正は加えていません。AIPaint版は原画を見て、森を広葉樹3本、岩を大小3個の集まりに修正しています。制作時間を同じにそろえた比較や、各方式を十分に最適化した性能評価ではありません。今回の見本から、現状の見え方と制作手順の違いを判断します。

## 4. 今回の結果

画像生成版では、木の葉のまとまり、岩の崩れ方、山や建物の陰影に不規則な形が残っています。チップ単体でも、マップに並べた場合でも、自然物や建物の形に変化があります。一方、今回の縮小・減色条件では水面の弱い波模様が消え、草地の細部も大きく減りました。家の赤茶色の屋根は、共通パレット内の近い色へ置き換わっています。

AIPaint版では、輪郭線と大きな色面で形を構成しています。水面の波、家の入口、城の壁、橋の板などが明瞭で、道の出口と反復辺は画素単位でそろえています。木・森・岩のまとまりは、今回の画像生成版に比べて規則的です。配置時の見え方には、輪郭処理に加えて、対象を大きめに描いたことも影響しています。

16ピクセル版では両方式とも細部が減ります。今回のAIPaint版にある大きな明暗のまとまりは縮小後にも残りやすく、画像生成版では草地の差や建物の細かな部分がより小さくなります。ただし、どちらも32ピクセル原稿の機械的な縮小結果です。最初から16ピクセル向けに原画・配色・輪郭を設計した場合の完成度は、この比較では確認していません。

水面の模様が消えた結果は、今回の原画、BOX縮小、固定パレット、RGB距離による減色の組合せに依存します。波のコントラストを上げる、用途別の色を残す、パレットを調整する、縮小前に色面を整理する、変換後に必要な画素を整えるといった最適化は今回の比較では試していません。この結果を画像生成やドット化全般の限界とは扱いません。

今回の16題材には、海岸線、地形境界の専用チップ、全方向の道、水際オートタイル、水のアニメーション、橋の陸地側の端部変種を含めていません。そのため、これだけで必要なフィールド素材一式が完成したという扱いにはしません。

## 5. 画像生成からドット化する作り方

### 5.1 原画を作る

保存した[英語プロンプトと日本語訳](../assets/tilesets/method-comparison-r001/source/generated/prompt.txt)を参照します。今回の原画は内蔵画像生成機能で作りました。題材と並び順を固定した4×4アトラスを指定し、セミリアルの形を2〜3段階の平面的な色面に簡略化するよう指示しています。左上からの照明、少なめの地面の細部、縮小後に判別できる大きな形のまとまりを指定しています。

読みやすい `prompt.txt` は末尾の空行だけを整えています。[原文の保存JSON](../assets/tilesets/method-comparison-r001/source/generated/prompt-original.json)には、当初のプロンプトを末尾改行も含めて保持しています。検証スクリプトで原文の復元と、TXTに加えた末尾LFの正規化を照合できます。

生成要求は1024×1024ピクセル、セル幅256ピクセルでしたが、実際の原画は1254×1254ピクセルでした。また、セル境界は厳密な4等分になっていません。寸法やグリッドをプロンプトに書いたことと、生成結果がその寸法・境界にそろっていることを同一視せず、原画の実寸と区切り位置を確認します。真上からの正投影も指定しましたが、木の幹や建物の正面が見える見下ろし表現になっています。[保存した原画](../assets/tilesets/method-comparison-r001/source/generated/source-atlas.png)が今回の変換元です。

同じプロンプトで再生成しても、今回と同じ画素の画像になるとは限りません。今回の結果を再現する場合は保存済み原画を使い、新たな画像生成は別の原画版として残します。

### 5.2 セルを切り出す

[当初の変換スクリプト](../assets/tilesets/method-comparison-r001/source/historical/build_comparison.py)の `load_generated` が4×4セルを切り出しました。今回の処理は、名目上の4分割位置の周辺で暗い区切り線を探す方式です。

1. 原画をRGB画像として読み、正方形か確認します。
2. 輝度を計算し、縦方向・横方向それぞれの中央値を使って、画像幅の約1.8％の探索範囲内にある暗い線を探します。
3. 検出した内部境界から各セル側へ2ピクセル分を除き、区切り線の影響を避けて切り出します。画像の外周はそのまま使います。
4. 切り出し範囲を記録して、対象の欠けや隣のセルの混入がないか確認します。

今回検出した境界は次のとおりです。全16セルの切り出し座標は[extraction.json](../assets/tilesets/method-comparison-r001/source/generated/extraction.json)にあります。

```text
原画寸法 1254 × 1254
X境界    0, 313, 627, 941, 1254
Y境界    0, 312, 627, 930, 1254
内部境界から除く幅 2ピクセル
```

この検出方法は、今回のように暗い区切り線を含むアトラスに合わせた処理です。新しい原画に暗い区切り線がない場合や地形自体に強い直線がある場合は、結果を確認し、セル座標の指定方法を調整します。今回の座標を別の原画へ無条件に流用しません。

### 5.3 縮小と減色を行う

各セルを `Image.Resampling.BOX` で32×32ピクセルに平均縮小します。その各画素を、共通16色パレットのうちRGBの差の二乗和が最小になる色へ置き換えます。ディザリングは使っていません。この工程では輪郭・建物・道幅などの描き直しは行っていません。

32ピクセル版を保存した後、32ピクセル版から同じBOX平均縮小と減色で16ピクセル版を作ります。両方の画像に同じIDと同じ配置を使います。拡大プレビューは最近傍補間で表示し、画素の境目を保ちます。

今後の標準制作では、ここで単体・反復・マップ配置を確認し、必要に応じて原画、パレット、変換設定、接続辺を調整します。変更箇所と変更理由を記録し、確認済みの出力を新しい版として保存します。

### 5.4 保存済み原画からチップを再生成する

通常の再現には[reproduce_generated.py](../assets/tilesets/method-comparison-r001/scripts/reproduce_generated.py)を使います。必要な環境はPython 3.10以上、Pillow、NumPyです。保存済み原画、切り出し座標、パレットを読み、32ピクセル版とその16ピクセル派生を再計算します。境界を再検出して位置を変える処理や、画像生成そのものの再実行は行いません。

引数なしでは保存済み画像とのRGBA画素の一致を調べ、元のファイルを変更しません。DQ1Editorのリポジトリルートから実行する例です。

```bash
DQ1_REPRO_WORK=$(mktemp -d)
python3 -m venv "$DQ1_REPRO_WORK/venv"
"$DQ1_REPRO_WORK/venv/bin/python" -m pip install Pillow NumPy
"$DQ1_REPRO_WORK/venv/bin/python" \
  assets/tilesets/method-comparison-r001/scripts/reproduce_generated.py
```

再計算したファイルを書き出す場合は、新規の出力先を指定します。次の `generated-output` は未作成のパスにします。

```bash
"$DQ1_REPRO_WORK/venv/bin/python" \
  assets/tilesets/method-comparison-r001/scripts/reproduce_generated.py \
  --output "$DQ1_REPRO_WORK/generated-output"
```

出力先には `generated-32` と `generated-16` が作られ、個別PNG、アトラス、マップ見本、manifest、原画参照を収録します。スクリプトは保存済みバッチの内側と、すでに存在する出力ディレクトリへの書込みを拒否します。Pillowの版によってPNGの圧縮バイト列が変わる可能性があるため、変換の再現確認は復号後のRGBA画素で行います。日本語フォントは不要です。

### 5.5 比較画像とHTMLを作り直す

比較ボードとHTMLを含む当初の一括生成コードは、[source/historical/build_comparison.py](../assets/tilesets/method-comparison-r001/source/historical/build_comparison.py)に保持しています。このコードは当初のフォルダ配置を前提にし、自分が置かれたディレクトリへ出力します。新しい作業ディレクトリへコピーしてから実行します。5.4節で用意したPython環境を使う例です。

```bash
DQ1_REPO=$(pwd)
DQ1_BOARD_WORK=$(mktemp -d)
cp assets/tilesets/method-comparison-r001/source/historical/build_comparison.py \
  "$DQ1_BOARD_WORK/build_comparison.py"
```

比較PNGの日本語ラベルには日本語フォントが必要です。作業コピーの `FONT_PATH` を利用できる日本語フォントのパスへ変更してから、次を実行します。チップの変換処理とHTML内の画像はフォント設定に依存しません。

```bash
"$DQ1_REPRO_WORK/venv/bin/python" "$DQ1_BOARD_WORK/build_comparison.py" \
  --source "$DQ1_REPO/assets/tilesets/method-comparison-r001/source/generated/source-atlas.png" \
  --aipaint-atlas "$DQ1_REPO/assets/tilesets/method-comparison-r001/aipaint-32/originals/atlas/image.png"
```

作業ディレクトリには当初の形式の `generated/32px`、`generated/16px`、`aipaint/32px`、`aipaint/16px`、比較PNG、比較HTML、切り出し記録、パレット、配置データ、検証値が出ます。この出力のmanifestは当初の比較配布用です。DQ1Editorへ保存したコレクションのID・原稿参照に合わせるための配置変更とは別工程です。

この再生成では保存済みAIPaintアトラスを使います。AIPaintによる再描画は次節の手順です。結果を保存先へ反映する際は、既存版と比較したうえで新しい版へ配置します。

## 6. AIPaintで直接作る作り方

### 6.1 今回使った描画経路

今回使用したAIPaintはコミット [`489da171e1eff45092831c32ad9e4740cb84d029`](https://github.com/TomTomYoung/AIPaint/tree/489da171e1eff45092831c32ad9e4740cb84d029) です。実際のブラウザ版アプリの `window.paintAgent.runJob` へ描画ジョブを渡し、`exportImage` からPNG、`exportProject` から編集可能原稿を取り出しています。[実行スクリプト](../assets/tilesets/method-comparison-r001/source/aipaint/historical/render_jobs.cjs)と[AIPaint画面](../assets/tilesets/method-comparison-r001/evidence/aipaint-ui.png)を保存しています。

矩形、線、楕円、画素指定のコマンドを使い、輪郭の頂点、陰影、ハイライトの画素位置をアシスタントが指定しました。ポリゴンは指定した頂点から水平線のコマンド群へ変換しています。AIPaint版の原画は、このアプリの描画機能で作ったものです。[ジョブ作成スクリプト](../assets/tilesets/method-comparison-r001/source/aipaint/historical/build_tiles.mjs)に作画内容を残しています。

16枚の個別チップと4×4アトラスで、再実行ジョブは17本です。各原稿は次の4レイヤーを保持しています。

1. `ground`：地面です。
2. `shadow`：接地影です。
3. `forms`：地形と物体です。
4. `detail`：ハイライトと細部です。

原稿は[aipaint-32/originals](../assets/tilesets/method-comparison-r001/aipaint-32/originals/)の各素材フォルダにある `project.paint.json`、再実行データは[aipaint-32/jobs](../assets/tilesets/method-comparison-r001/aipaint-32/jobs/)の `*.job.json` です。AIPaintの「原稿JSONを開く」で個別原稿やアトラス原稿を開き、レイヤーを保持して編集できます。

16ピクセル派生セットの [master32](../assets/tilesets/method-comparison-r001/aipaint-16/master32/) にも、元となる32ピクセル原稿とジョブを保持しています。`master32/projects/*.paint.json` は32ピクセル原稿であり、16ピクセルで描き直した原稿ではありません。

### 6.2 ジョブを使って再描画する

再描画には、使用したコミットのAIPaint本体、Python 3.10以上、Python版Playwright、Chromiumを使います。以下では `DQ1_REPO` にDQ1Editorの絶対パスを入れてから、別ディレクトリへAIPaintを取得します。パスは自分の作業場所へ置き換えます。

```bash
DQ1_REPO=/absolute/path/to/DQ1Editor
git clone https://github.com/TomTomYoung/AIPaint.git AIPaint-comparison-r001
cd AIPaint-comparison-r001
git checkout 489da171e1eff45092831c32ad9e4740cb84d029
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m playwright install chromium
DQ1_PAINT_OUTPUT=$(mktemp -d)
.venv/bin/python scripts/render.py \
  "$DQ1_REPO/assets/tilesets/method-comparison-r001/aipaint-32/jobs/grass_a.job.json" \
  --output "$DQ1_PAINT_OUTPUT"
```

全17ジョブを再描画する場合は、上の最後の1件実行に代えて次を使います。

```bash
for dq1_job in "$DQ1_REPO"/assets/tilesets/method-comparison-r001/aipaint-32/jobs/*.job.json; do
  .venv/bin/python scripts/render.py "$dq1_job" --output "$DQ1_PAINT_OUTPUT"
done
```

AIPaint本体の `scripts/render.py` は、出力先の下へジョブ内の `assetId/revisionId` に応じたディレクトリを作ります。PNG、プレビュー、原稿JSON、レイヤーPNG、コマンド、ハッシュ付きmanifestを保存し、同じ保存先の既存リビジョンを上書きしない実装です。出力されたアトラスの `image.png` を5.5節の `--aipaint-atlas` に指定すれば、再描画結果から比較画像を作れます。

今回の実行には、同じブラウザAPIを呼ぶ保存済みのNode版実行スクリプトを使いました。このスクリプトは当時の `aipaint-work/AIPaint` と `output/dq1-comparison/aipaint` の配置を前提にしています。作画内容の再実行には保存済みジョブを使い、実行配置への依存が少ないAIPaint本体の `scripts/render.py` を利用できます。

## 7. DQ1Editorで確認する保存セット

今回の4セットは次のとおりです。

1. [generated-32](../assets/tilesets/method-comparison-r001/generated-32/manifest.json)：画像生成からドット化した32×32ピクセル版です。
2. [generated-16](../assets/tilesets/method-comparison-r001/generated-16/manifest.json)：画像生成32ピクセル版を16×16ピクセルへ縮小した版です。
3. [aipaint-32](../assets/tilesets/method-comparison-r001/aipaint-32/manifest.json)：AIPaintで直接描いた32×32ピクセル版です。
4. [aipaint-16](../assets/tilesets/method-comparison-r001/aipaint-16/manifest.json)：AIPaint32ピクセル版を16×16ピクセルへ縮小した版です。

各セットの `source/` に個別PNG16枚、セット直下に `atlas.png`、`manifest.json`、`production.json`、`sample-map.png`、`sample-map.json` があります。`tileset.html` の読込機能では、同じセットの `manifest.json` と `atlas.png` を指定して確認します。32ピクセル版と16ピクセル版のmanifestと画像を混ぜないようにします。

`sample-map.json` は `dq1editor-tileset-preview` 形式の100セルの表示見本です。ゲームプレイ用の地形・通行可否・遭遇・イベントを設定したマップではありません。素材採用やゲームマップへの適用を行う際は、既存の制作計画と素材管理の状態を確認し、対象のマップとタイルIDを明示します。

## 8. 確認したことと確認範囲

### 8.1 素材管理とチップ編集画面での確認

2026-10-04に、新しい4コレクションをローカルHTTPのプロジェクト配下で実際のChromiumから開き、素材管理画面とチップ編集画面の動作を確認しました。[ブラウザ検証記録](../assets/tilesets/method-comparison-r001/evidence/method-library-browser.json)と[生成版の素材管理画面](../assets/tilesets/method-comparison-r001/evidence/method-generated-library.png)を保存しています。

1. `method-generated-32`、`method-generated-16`、`method-aipaint-32`、`method-aipaint-16` の4件すべてで、16枚のチップが表示されました。
2. 10×10セルの配置見本は、32ピクセルの2セットが320×320ピクセル、16ピクセルの2セットが160×160ピクセルで表示されました。
3. 各コレクションの個別PNG参照はHTTP 200で取得できました。AIPaint版は編集可能原稿と描画ジョブの参照もHTTP 200で取得でき、16ピクセル派生版の参照先原稿が32×32ピクセルであることも確認しました。
4. 素材管理画面から実際にクリックして編集画面へ移り、各コレクションの16枚のチップを正常に引き渡せました。PNGのダウンロードも成功しています。
5. 検証中の `page_errors` は空で、記録対象のJavaScriptページエラーはありませんでした。

この検証で確認したのは、新しい素材の表示、原稿参照、編集画面への引渡し、PNG取得です。ゲームプレイ用マップへの採用や初期マップの素材切替は、このブラウザ検証の対象に含まれていません。

### 8.2 制作・変換・保存の記録

[当初の比較出力の検証値](../assets/tilesets/method-comparison-r001/evidence/original-comparison/validation.json)には、各セットのチップ数、アトラス寸法、使用色数、不透明性、画像のSHA-256を記録しています。使用色数は生成32ピクセル版が15色、生成16ピクセル版が13色、AIPaint32ピクセル版が16色、AIPaint16ピクセル版が15色です。共通パレットは16色ですが、全セットで16色すべてを使うことは条件にしていません。

[AIPaintの検証記録](../assets/tilesets/method-comparison-r001/source/aipaint/validation.json)では49項目を確認しています。個別PNGが不透明であること、アトラスの対応位置と一致すること、指定パレット内であること、草地2種・土・水の反復辺、今回収録した道の接続辺が対象です。未収録の海岸線や全方向のオートタイルまで検証した記録ではありません。

[当初のDQ1Editorのmanifest検証記録](../assets/tilesets/method-comparison-r001/evidence/original-comparison/verification/dq1-manifest-validation.json)では、DQ1Editorコミット `3d212212a34a56c23da5891fe30d7f975a389bfd` の現行モジュールを使い、4セットのmanifestの解析・検証・保存読込の往復、アトラス寸法、100セルの表示見本を確認しています。この記録の対象は当初の比較配布データです。ブラウザでの取込操作やゲームプレイ中の適用は対象に含まれていません。

[比較HTMLの確認記録](../assets/tilesets/method-comparison-r001/evidence/original-comparison/verification/comparison-preview-check.json)には、マップ表示、寸法切替、反復表示、両方式を合わせた32枚のチップ一覧、狭い画面での文書全体のはみ出し、JavaScriptエラーの確認結果を保存しています。比較HTMLの表示確認とDQ1Editor本体の動作確認は、それぞれの記録の範囲で判断します。

保存配置への移行時には、[AIPaintと比較見本の保全記録](../assets/tilesets/method-comparison-r001/evidence/aipaint-and-comparison-preservation.json)と[画像生成版の保全記録](../assets/tilesets/method-comparison-r001/source/generated/preservation.json)に原ファイルとの対応・バイト数・SHA-256を残しています。画像の画素を描き直さず、素材IDと参照をDQ1Editorの配置へ合わせています。

[AIPaintの17ジョブ再実行記録](../assets/tilesets/method-comparison-r001/evidence/native-aipaint-replay.json)では、元の描画機能でジョブを再実行し、保存原稿・RGBA・書き出しPNGのハッシュ・16ピクセル派生の32ピクセル原稿参照を確認しています。保存パッケージ全体の検証は[package-validation.json](../assets/tilesets/method-comparison-r001/evidence/package-validation.json)に記録しています。

## 9. 保存と改版

この比較の保存単位は `method-comparison-r001` 全体です。原画と最終PNGだけでなく、変換設定、切り出し座標、プロンプト、AIPaint原稿、再実行ジョブ、比較配置、検証記録を一緒に残します。再生成できるデータも保存し、作業環境の消失や生成器の変更で今回の比較を失わないようにします。

生成や編集をやり直す場合は、新しい原画と出力を `r002` 以降または別の明確な版へ保存します。今回の画像生成版とAIPaint版を、次回の生成で片方だけ削除したり同じファイル名へまとめて上書きしたりしません。既存の比較見本を再生成スクリプトの一時出力先にしない運用にします。

新しい制作では、対象チップ、原稿寸法、変換後寸法、パレット、接続条件を決め、画像生成からドット化した結果を単体・反復・マップ配置で確認します。採用する版が決まった時点で素材管理の採用状態を更新し、その版を使うマップへの適用を別に確認します。

関連文書は[素材制作計画](./asset-production-plan.md)、[現在の進捗](./progress.md)、[引継ぎ](./HANDOFF.md)、[tileset・atlas editor仕様](./tileset-atlas-editor-spec.md)です。
