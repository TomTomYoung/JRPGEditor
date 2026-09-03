# Codex向け作業指示書: DQ1Editor 次期作業

最終更新: 2026-09-03

## 0. この文書の位置づけ

この文書は、Codex に DQ1Editor の次の実装作業を依頼するための現行指示書である。

**画像編集モードの初期実装は完了済み。新規に同じ機能を作り直してはならない。**

まず必ず以下を読むこと。

1. `doc/progress.md`
2. `doc/current-spec.md`
3. この文書
4. 現行 `editor.html`
5. 必要に応じて `index.html`

既存実装を前提に、差分を最小化しながら次の段階へ進めること。

---

# 1. 現在の到達点

## 1.1 画像編集モード

PR #29 およびその後の修正で、以下は実装済み。

- `map / cell / image` の編集モード切替
- PNG / JPEG / WebP のファイル読込
- ドラッグアンドドロップ
- 元画像プレビュー
- 出力幅 / 高さ指定
- アスペクト比維持
- nearest / bilinear
- 色数設定
- alpha保持
- Floyd–Steinberg dithering
- ドット化
- ピクセルグリッド
- ズーム
- ペン
- 消しゴム
- スポイト
- 塗りつぶし
- 直線
- 矩形
- パレット抽出表示
- Undo / Redo
- PNG export
- version付き JSON export / import
- image mode と既存 map / cell state の分離
- `toolLayerEditButton` の重複ID解消

## 1.2 PR #29 後に追加修正済みの事項

以下も修正済みなので、同じ修正を再実装しないこと。

- fill後のパレット即時更新
- line / rect の mouseup 座標を終点として使用
- 左クリック以外での画像描画を抑止
- 同じ画像ファイルを再選択可能にするため file input をリセット
- アスペクト比維持を幅→高さ、高さ→幅の双方向へ修正
- 実装が単一画像前提なので file input の `multiple` を削除
- 大画像×高zoomで巨大Canvasにならないよう表示Canvas最大辺を制限
- 画像JSON読込時に 512x512 上限を検証
- JSONから sampling / colors / dithering / alpha を復元
- JSON読込時に history / future / drag state をリセット
- JSON読込時に元画像参照と古いプレビューを破棄

直近の画像編集修正コミット:

- `1df286a8f324f62cf375c4dc0489056223388f5a`
  - `Fix image editor interaction and state handling`

修正時には以下のチェックを通過済み。

- embedded JavaScript の `node --check`
- HTML duplicate id check
- `git diff --check`

ただし、**実ブラウザでの十分なE2E操作テストはまだ弱い**。

---

# 2. Codexが次にやる作業

以下を優先順に進めること。

---

## P0: 現行実装の安定化・回帰確認

新機能を増やす前に、現在の `master` を実ブラウザ相当で検証する。

### 2.1 画像編集モードの操作確認

最低限、次の一連操作を確認すること。

1. image modeへ切替
2. PNG読込
3. JPEG読込
4. WebP読込
5. D&D読込
6. nearestでドット化
7. bilinearでドット化
8. 4 / 8 / 16 / 32 / 64 / 256色の各設定
9. alpha保持ON/OFF
10. dithering ON/OFF
11. pen連続描画
12. eraser連続描画
13. picker
14. fill
15. line
16. rect
17. Undoを複数回
18. Redoを複数回
19. PNG export
20. JSON export → JSON import のround-trip
21. image → map → cell → image のモード往復
22. 画像編集後も map / cell の既存機能が壊れていないこと

### 2.2 回帰確認対象

特に次を確認する。

- current cell
- current layer
- cell layer追加 / 削除 / 並べ替え
- tool layer追加 / 削除 / 並べ替え
- bake
- affine gizmo
- filter stack
- map image import/export
- cell image import/export
- map JSON import/export
- cell JSON import/export

### 2.3 テスト方針

可能なら Playwright 等でブラウザテストを追加する。

ただし、テスト基盤導入のために大規模な依存関係やビルド環境を持ち込まないこと。

最低限毎回:

- JavaScript syntax check
- duplicate id check
- `git diff --check`

を行うこと。

ブラウザ自動化が環境上不可能な場合は、その理由と未確認項目をPR本文へ明記すること。

---

# 3. P1: 画像編集モードと既存セル／レイヤーの接続

P0で重大な回帰がないことを確認した後に着手する。

この段階が次の主要機能追加である。

## 3.1 編集画像 → 現在セル

画像編集モードの編集中画像を、現在選択されているセルへ送れるようにする。

最初は次の仕様でよい。

- `現在セルへ送る` ボタン
- imageWork の内容を現在セルの**新規ラスタレイヤー**として追加
- 元画像ではなく、現在のドット編集結果を使う
- 画像サイズがセル解像度 `n×n` と異なる場合は nearest neighbor で `n×n` に合わせる
- 既存レイヤーを破壊しない
- 新規レイヤーを current layer にする
- Undo対象は image mode 内だけでよく、既存レイヤー側のUndo新設はこのタスクに含めない

## 3.2 編集画像 → ツールレイヤー

次に、編集中画像を bake tool 用の新規 raster tool layer として送れるようにする。

- `ツールレイヤーへ送る` ボタン
- current cell位置へ配置
- 新規 tool raster layer を生成
- current tool layer にする
- bake / affine / filter の既存処理をそのまま利用可能にする

## 3.3 受け入れ条件

- image mode から1クリックでセルレイヤー化できる
- image mode から1クリックでツールレイヤー化できる
- 元の画像編集データは保持される
- map/cell/image間を往復しても state が混線しない

---

# 4. P2: ドット編集機能の実用性向上

P1完了後に進める。

優先順:

1. 範囲選択
2. コピー / 貼り付け
3. 選択範囲移動
4. 左右反転
5. 上下反転
6. 90度回転
7. 色置換
8. 透過色指定

## 4.1 範囲選択

矩形範囲を選択し、その範囲だけに操作を適用できること。

第一段階では矩形選択だけでよい。

## 4.2 コピー / 貼り付け

ブラウザOSクリップボード連携は必須ではない。

まず内部クリップボードでよい。

- copy
- paste
- move
- cancel

## 4.3 変形

選択範囲または画像全体へ:

- horizontal flip
- vertical flip
- rotate 90° clockwise
- rotate 90° counter-clockwise

を適用できるようにする。

---

# 5. P3: ドット化アルゴリズム改善

現行の色数制限は軽量な単純量子化として扱う。

品質改善はこの段階で行う。

## 5.1 パレット量子化

候補:

- median cut
- octree
- k-means

軽量ブラウザ実装に適した方式を選ぶこと。

必須条件:

- 既存の単純量子化も残す
- algorithm selectorを追加して切替可能にする
- 4 / 8 / 16 / 32 / 64 / 256 色の上限を概ね守る
- alphaを破壊しない

## 5.2 カスタムパレット

最低限:

- 現在画像からパレット抽出
- パレット色の追加
- パレット色の削除
- パレット色の編集
- 指定パレットへのnearest color mapping

## 5.3 DQ向けパレット

DQ1風素材制作をしやすくするため、プリセットパレットを後から追加できる設計にする。

特定パレット値の確定は別途仕様化してよい。

---

# 6. P4: 素材ブラウザ／フォルダ入力

AIが画像を所定フォルダへ生成し、その中からユーザーが編集対象を選ぶ運用を補強する。

外部AI APIをDQ1Editorから直接呼ぶ必要はない。

## 6.1 第一候補

`webkitdirectory` 等を利用し、ユーザーが素材フォルダを選べるようにする。

- フォルダ選択
- 画像ファイルだけ抽出
- サムネイル一覧
- サムネイルクリックでimage modeへロード

## 6.2 D&D複数ファイル

複数画像がドロップされた場合に素材一覧へ追加する方式も検討する。

単一画像編集stateと素材一覧stateは分離すること。

## 6.3 非対象

この段階でも以下は不要。

- サーバ常駐フォルダ監視
- AI生成API呼び出し
- クラウドストレージ同期

---

# 7. P5: `index.html` と `editor.html` の統合設計

これは画像編集安定化後の大きな課題。

現状:

- `index.html` = DQ1ゲームデータ／論理マップ
- `editor.html` = 画像／セルレイヤー／画像素材編集

で分離している。

最終的には、1つのマップデータに gameplay と visual の両方を持たせる方向を検討する。

概念:

```text
Map
 ├─ metadata
 ├─ gameplay
 │   ├─ terrain
 │   ├─ passable
 │   ├─ encounter
 │   └─ events
 └─ visual
     ├─ cells
     │   ├─ baked raster
     │   └─ layers[]
     └─ assets
```

ただし、**いきなり `index.html` と `editor.html` を巨大マージしてはならない。**

まず以下を文書化すること。

1. 共通データモデル
2. map/cell座標の対応
3. tile_id と visual cell の関係
4. serialization versioning
5. migration方針
6. UI統合方針

この段階では、先に設計文書をPRに含めてから実装へ進むこと。

---

# 8. 今はやらないこと

次は明示指示があるまで実装しない。

- 外部AI画像生成APIとの直接接続
- 自動プロンプト生成
- サーバ側画像処理
- Photoshop級の画像編集機能
- 大規模フレームワーク移行
- React/Vue等への全面移植
- `editor.html` の全面書き直し
- `index.html` と `editor.html` の一括統合

---

# 9. 実装ルール

## 9.1 既存機能を優先

新機能を入れるために、既存の以下を破壊してはならない。

- map mode
- cell mode
- layer current管理
- bake
- affine
- filters
- import/export

## 9.2 stateの分離

画像編集用stateとDQ1Editor既存stateは可能な限り分離する。

接続が必要なときだけ明示的な変換関数を通す。

例:

```text
imageWork
   ↓ explicit transfer
cell raster layer
```

暗黙的にcurrent layerへ描画する設計は禁止。

## 9.3 大規模リファクタ禁止

「きれいにするため」という理由だけで既存コードを大幅に書き換えない。

必要なリファクタは、具体的なバグ回避または機能実装上の必要性をPR本文に明記する。

## 9.4 PR単位

基本は**1つの検証可能な機能単位を1 PR**とする。

ただし数行ごとにPRを分けない。

現在の推奨境界:

- PR A: P0 安定化・テスト
- PR B: image → cell/tool layer連携
- PR C: selection / copy / transform
- PR D: quantization / palette改善
- PR E: asset browser

エラー修正が連鎖する場合は、同一原因・同一機能範囲なら1 PRにまとめてよい。

---

# 10. Codexが次に着手する具体的タスク

現時点では次を最優先とする。

## NEXT TASK

**現行 `master` の画像編集モードおよび既存 map/cell 機能を実ブラウザ相当で回帰確認し、発見した不具合だけを修正する。新機能は追加しない。**

完了条件:

1. P0の主要操作を確認
2. 明確な不具合を修正
3. syntax check成功
4. duplicate id check成功
5. `git diff --check`成功
6. 可能ならbrowser automation成功
7. browser automation不能なら理由を記録
8. `doc/progress.md` に検証結果を追記
9. PR本文に「確認済み」「未確認」を明確に分けて記載

P0完了後、次のタスクは **image → cell/tool layer連携** とする。

---

# 11. Codexの完了報告形式

作業完了時は必ず以下を報告する。

1. 実装・修正した内容
2. 変更ファイル一覧
3. 実行したテスト
4. 実ブラウザで確認した操作
5. 未確認項目
6. 既知の制限
7. 次に進めるべきP番号

仕様変更があれば `doc/current-spec.md` を更新すること。
進捗変更があれば `doc/progress.md` を更新すること。
