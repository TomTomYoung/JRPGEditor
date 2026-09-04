# DQ1Editor 開発進捗

最終更新: 2026-09-04 (JST)
対象ブランチ: `master`

## 0. 引継ぎ入口

別セッション・別担当は最初に `doc/HANDOFF.md` を読む。

現在は2トラック並行:

- Track A: unified editor
- Track B: monster asset pipeline

直前の実作業は Track B。

---

## 1. Track A — unified editor

### 1.1 到達点

主要実装:

- PR #29: image mode
- PR #30: asset browser / quantization / palette / selection / transform / image→layer
- PR #31: unified map v2 / migration / validation
- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync
- PR #33: unified export / preview handoff / migration preview / import application plan

PR #33 merge:

```text
d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

現在:

```text
index/editor state
  ↓
forward adapter
  ↓
unified v2
  ↓
JSON export / preview
  ↓
migration preview
  ↓
target別 application plan
  ↓
actual state apply   ← 未完成
```

### 1.2 次の実装

P0: gameplay unified import apply

条件:

- visual stateを触らない
- size mismatchを拒否
- atomic apply
- schema再validation
- UI/state再同期

その後:

- P1 visual unified import apply
- P2 visual map/cell JSON v2 non-destructive round-trip
- P3 UI統合

全面HTML統合やframework migrationは優先しない。

---

## 2. Track B — monster asset pipeline

### 2.1 生成

40体production rosterを5 batch × 8体で作成済み。

```text
40 / 40 generated
```

正本:

- `assets/monsters/roster.json`
- `assets/monsters/manifest.json`

### 2.2 editor連携

`editor.html` image modeに実装済み:

- manifest自動読込
- repository monster thumbnails
- name / ID / tag検索
- family/status filter
- click→image mode load
- recommended size/colors反映
- monster identity保持
- approved候補PNG export
- manifest update candidate JSON export

### 2.3 Review queue

実装済み:

- 前 / 次
- 次の未判定
- candidate
- needs-edit
- hold
- 判定解除
- note
- localStorage保存
- review JSON export/import
- repository card直接クリック時のreview target同期

review decisionはmanifest `approved` と別。

### 2.4 レビュー現在地

初回レビューでは:

```text
candidate   34
needs-edit   5
hold         1
```

needs-editだった5体:

- `rust_squire`
- `bone_crow`
- `grave_hound`
- `mask_raider`
- `thorn_wyrm`

を2026-09-04に再生成し、48×48 PNGへ差し替えた。

asset commit:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

再レビュー後:

```text
total       40
candidate   39
needs-edit   0
hold         1
unreviewed   0
```

機械可読正本:

```text
assets/monsters/reviews/review-2026-09-04.json
```

説明:

```text
doc/monster-review-2026-09-04.md
```

### 2.5 採用確認シート

39 candidateをユーザーが一望できるよう、画像付き一覧を追加済み。

```text
doc/monster-candidate-sheet-2026-09-04.md
```

内容:

- batch 001〜005ごとにcandidateを表示
- generated PNGを直接参照
- ID / name / familyを併記
- `eclipse_titan` はcandidateから分離してHold欄へ表示
- ID列挙で採用指示可能

追加commit:

```text
59db4b73cf63a90b52d05bc746cadec28b44d93e
```

整合性test:

```text
test/monster-candidate-sheet.test.mjs
```

このtestはreview JSON / manifest / candidate sheetの一致を検査する。

### 2.6 再生成5体の要点

- `rust_squire`: 兜・盾・腕・剣・脚を分離し鎧兵化
- `bone_crow`: 大翼・嘴・鳥胴・尾羽を主役にし人型脚を除去
- `grave_hound`: 長い鼻先・四脚・背中・尾で四足hound化
- `mask_raider`: 長柄武器・踏み込み・肩装備・副武器でraid postureを追加
- `thorn_wyrm`: 頭→S字長胴→尾の脚なしwyrm構造へ変更

5体とも:

- 48×48
- RGBA透明PNG
- 元ID/path/batch維持
- manifest/roster status変更なし

### 2.7 PNG integrity

過去に `ash_monk.png` のIDAT破損を検出したため、`test/monster-assets.test.mjs` はIDAT zlib inflateまで確認する。

今回再生成した5体はローカルで:

- PNG signature
- IHDR 48×48
- IDAT inflate
- Pillow full decode
- RGBA transparency

を確認済み。

### 2.8 monster次作業

直近のTrack Bを続けるなら:

1. `doc/monster-candidate-sheet-2026-09-04.md` を基準にユーザー採用判断
2. 指定個体のみminor pixel cleanup
3. `eclipse_titan` の美術方向をユーザー確認
4. ユーザー明示採用個体のみ `approved/` へ配置
5. manifest正式更新

`eclipse_titan` はhold維持。

ユーザー採用前にmanifest `approved` にしない。

---

## 3. image mode全般

PR #29〜#30中心に実装済み。

入力:

- PNG/JPEG/WebP
- D&D
- folder asset browser

ドット化:

- nearest/bilinear
- simple/median-cut/custom palette
- Floyd–Steinberg
- alpha

編集:

- pen/eraser/picker/fill/line/rect
- selection/move/copy/paste
- flip/rotate
- RGB replace
- matching color→transparent
- Undo/Redo

出力:

- PNG
- image JSON
- CELL/TOOL raster transfer

明示指示がない限り新しいimage tool追加は優先しない。

---

## 4. current-cell同期

`BroadcastChannel` で同期するのは座標 `x/y` のみ。

対象:

- `index.html`
- `editor.html`
- `unified-preview.html`

共有しない:

- map data
- gameplay
- visual layer
- current layer
- tool
- Undo history

---

## 5. テスト

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster:

```bash
node --test \
  test/monster-assets.test.mjs \
  test/monster-roster.test.mjs \
  test/monster-approval.test.mjs \
  test/monster-review.test.mjs \
  test/monster-review-data.test.mjs \
  test/monster-candidate-sheet.test.mjs
```

`test/monster-review-data.test.mjs` は現在:

```text
candidate 39 / needs-edit 0 / hold 1
```

を期待する。

今回の5 PNG単体integrity検証はpass。

candidate sheet consistency testは追加済みだが、このセッションではrepo全体をローカルcheckoutしていないため実行未確認。

full Node testも同理由で未実行。`.github/workflows` も見つからず、Actionsによる自動検証は確認できていない。

---

## 6. 既知の注意点

- legacy visual map/cell JSON v1はflattened PNGでlossy
- forward unified exportはlayer情報を保持するがlegacy I/Oとは別経路
- visual editor単独snapshotのgameplay defaultは正式gameplayではない
- old PR #19/#21/#22/#24はそのままmergeしない
- monster `candidate` は `approved` ではない
- `eclipse_titan` holdを勝手に解除しない

---

## 7. 次作業の選択ルール

ユーザーが単に「つづけて」と言う場合は直前trackを継続する。

現在の直前track:

```text
monster asset pipeline
```

candidate確認シート作成済みなので、次はユーザー採用判断または指定個体cleanup。

ユーザーがunified/import/Codex/map editorを明示した場合は Track A のP0 gameplay applyへ戻る。
