# 生成道路 r001

2026-10-04制作。基準masterは `fe8bd8cc21ec14448e930d2cbf48c1b4a0794c19`（PR #45 merged）。道路の不足12形状と、比較版4形状の接続調整版を合わせた16形状のcandidateです。

32px原稿と16px派生は独立コレクションです。各17枚のうち道路16枚、表示補助の既存草地1枚。個別PNGは合計34枚、autotileは各1定義、animationsは0件です。比較版と先行バッチを保持し、既存マップへ自動適用していません。

制作・検証の詳細は [制作記録](../../../doc/overworld-road-generated-r001.md) です。

## 保存物

[source/generated](source/generated/) に孤立路・北向き行き止まり・北東南T字の生成原画を無加工で保存しています。組み込みimagegenの3回の実行は [generation.json](source/generation.json)、英語プロンプトと日本語訳は [source/prompts](source/prompts/) です。

[source/reference](source/reference/) は比較版の高解像度原画、切り出し設定、元プロンプト、道路4枚の32px入力と草地です。全て再利用元と同じバイト列です。[conversion.json](source/conversion.json) に入力SHA-256、全画面切り出し、BOX32、共通16色、8行の接続位置補正、外側2行の共通断面、回転、BOX16の条件を記録しています。

[generated-32](generated-32/) と [generated-16](generated-16/) は個別PNG・Manifest・Atlas・production・配置JSON/PNGです。配置は全16形状を含む24×16セルで、gameplay情報を持ちません。

[evidence](evidence/) は原寸・整数倍の一覧、比較版からの調整前後、全変更画素、配置見本、画素・接続方向・Manifest・ブラウザ検証、パッケージのハッシュと既存素材の不変記録を含みます。

## 再現

Python 3.10以降、Pillow 10.1以降、NumPyが必要です。今回の環境はPillow 12.3.0、NumPy 2.3.5です。リポジトリルートで実行します。

```bash
python assets/tilesets/overworld-road-generated-r001/scripts/reproduce.py
```

引数なしは読取専用です。新しい生成原画の縮小、比較原画からの4枚の再切り出し、接続補正、回転、16px派生を再現し、保存済みPNG・JSON・画素検証と照合します。元の比較バッチもリポジトリ内に必要です。

```bash
python assets/tilesets/overworld-road-generated-r001/scripts/reproduce.py --output /tmp/dq1-road-rebuild
node assets/tilesets/overworld-road-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/overworld-road-generated-r001/scripts/verify_browser.cjs
```

`--output` は新規の外部ディレクトリに限り、既存バッチを上書きしません。Manifest・ブラウザ検証はevidence内の記録を更新します。ブラウザ検証にはPlaywrightが必要で、`CODEX_PRIMARY_RUNTIME_NODE_MODULES` を指定した場合はその直下から解決します。

## 接続範囲

新セットの16形状同士について、向かい合う出口の有無が一致する組合せの全辺を検査しました。閉じた辺は既存草地と一致します。比較版の道路4枚は幅と位置が揃っていないため、比較版と新セットの混在接続は保証しません。橋端部と道の接続、地域別の敷地・入口は後続です。
