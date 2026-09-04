# DQ1Editor 作業引継ぎ

最終更新: 2026-09-04 (JST)
対象: `master`

この文書を、別セッション・別担当・Codexへ作業を引き継ぐ際の**最初の入口**とする。

## 1. まず理解すること

DQ1Editorには現在、互いに独立した2つの作業トラックがある。

### Track A: unified editor

`index.html` のgameplay dataと `editor.html` のvisual dataを unified v2 で扱う開発。

現在地:

```text
editor state
  ↓
forward adapter
  ↓
unified v2
  ↓
export / read-only preview
  ↓
migration preview
  ↓
application plan
  ↓
actual editor-state apply   ← 未完成
```

次の実装優先順位:

1. gameplay unified import apply
2. visual unified import apply
3. visual map/cell JSON v2 non-destructive round-trip
4. unified import/export UX整理
5. その後に入口/UI統合

### Track B: monster asset pipeline

DQ1級の情報量を目安にした、オリジナル小型JRPGモンスター素材の半自動生成・編集・採用フロー。

現在地:

```text
40体 roster確定
  ↓
5 batch × 8体 generated済み
  ↓
editor.html Monsters browser接続済み
  ↓
Review queue実装済み
  ↓
40体一次レビュー完了
  ↓
needs-edit 5体を再生成/修正済み
  ↓
5体再レビュー通過済み
  ↓
39 candidate + 1 hold
  ↓
採用確認シート作成済み   ← 現在ここ
  ↓
ユーザー確認/必要ならminor cleanup
  ↓
ユーザー採用
  ↓
approved/
```

現在のレビュー結果:

- total: 40
- candidate: 39
- needs-edit: 0
- hold: 1
- unreviewed: 0

採用確認用の一覧:

```text
doc/monster-candidate-sheet-2026-09-04.md
```

このシートは39 candidateをbatch別に画像付きで並べ、`eclipse_titan` をHold欄へ分離している。

2026-09-04に再生成してcandidate化した5体:

- `rust_squire`
- `bone_crow`
- `grave_hound`
- `mask_raider`
- `thorn_wyrm`

hold:

- `eclipse_titan`

機械可読なレビュー正本:

```text
assets/monsters/reviews/review-2026-09-04.json
```

レビュー説明:

```text
doc/monster-review-2026-09-04.md
```

## 2. runtime / asset基準

unified editorの主要runtime実装基準:

```text
56c5bcfa6967372f7d761d2b1c0bee5a89b7bfdf
```

unified editor主要PR:

- PR #29: image mode
- PR #30: asset browser / palette / selection / layer transfer
- PR #31: unified map v2 / migration / validation
- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync
- PR #33: unified export / migration preview / import application plan

PR #33 merge:

```text
d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

monster再生成5体のasset差し替えcommit:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

採用確認シート追加commit:

```text
59db4b73cf63a90b52d05bc746cadec28b44d93e
```

候補シート整合性test追加・整理:

```text
5df4766b7118869b0c5cfee251fff7d9b8772e03
cfc66be893d87328539c34e4407c68eade175a19
```

## 3. 作業開始前の読書順

### どの作業でも読む

1. `doc/HANDOFF.md`
2. `doc/README.md`
3. `doc/progress.md`
4. `doc/current-spec.md`

### unified editor作業なら追加で読む

5. `doc/unified-editor-design.md`
6. `doc/codex-image-mode-instructions.md`
7. `src/unified-map.mjs`
8. `src/unified-map-adapters.mjs`
9. `src/unified-import-preview.mjs`
10. `src/unified-import-plan.mjs`
11. 関連 `test/*.test.mjs`

### monster作業なら追加で読む

5. `doc/monster-asset-pipeline.md`
6. `doc/monster-roster.md`
7. `doc/monster-review-2026-09-04.md`
8. `doc/monster-candidate-sheet-2026-09-04.md`
9. `assets/monsters/manifest.json`
10. `assets/monsters/roster.json`
11. `assets/monsters/reviews/review-2026-09-04.json`
12. `test/monster-*.test.mjs`

## 4. 次に何をするかの判断

ユーザーが単に「つづけて」「続き」と言った場合、**直前の作業トラックを継続する**。

この文書更新時点の直前作業はmonster asset pipeline。

candidate確認シートまで作成済みなので、次は:

1. `doc/monster-candidate-sheet-2026-09-04.md` を基準にユーザー採用判断を受ける
2. ユーザー指示があれば特定個体だけminor pixel cleanup
3. `eclipse_titan` の美術方向をユーザーへ確認
4. ユーザーが明示採用した個体だけ `approved/` へ配置
5. manifestを正式更新

**採用指示がない状態で39 candidateをapprovedへ一括昇格しない。**

`eclipse_titan` は勝手に修正・candidate化・approved化しない。hold理由は「他39体より機械/SF寄りで、ゲーム全体の美術方向確認が必要」。

ユーザーが「Codex」「unified」「import」「map editor」等を明示したら Track A に戻り、P0 gameplay unified import applyを実施する。

## 5. 今回再生成した5体の修正内容

### `rust_squire`

- 兜
- 盾
- 腕
- 剣
- 両脚
- 錆色/金属色の鎧構造

を分離し、瓶/柱状の見え方を解消。

### `bone_crow`

- 大翼
- 長い嘴
- compactな鳥胴
- 尾羽

を主役にし、人型腰脚を除去。

### `grave_hound`

- 長い鼻先
- 四脚
- 水平な背中
- 上向きの尾

を明確化。

### `mask_raider`

- 斜めの長柄武器
- 広い踏み込み
- 肩装備
- 副武器

を追加し `dusk_bandit` と差別化。

### `thorn_wyrm`

```text
頭 → S字状の長胴 → 尾
```

を一続きの脚なしシルエットとして明確化。

5体とも48×48透明PNG、元ID/path/batch維持。

## 6. candidate採用確認シート

`doc/monster-candidate-sheet-2026-09-04.md` は以下を目的とする。

- 39 candidateをbatch別に一望
- generated画像を直接表示
- ID / name / familyを確認
- `eclipse_titan` をHold欄へ分離
- ID列挙で採用指示を出せるようにする

整合性test:

```text
test/monster-candidate-sheet.test.mjs
```

検査内容:

- review JSONのcandidate 39体が全てsheetに存在
- manifest上の各画像pathがsheetに存在
- hold個体がcandidateセクションへ混入しない
- hold個体がHoldセクションに存在

## 7. PNG integrityの重要事項

過去に `ash_monk.png` が:

- PNG signature正常
- IHDR寸法正常
- しかしIDAT stream破損

という状態だった。

そのため `test/monster-assets.test.mjs` はPNG signature/寸法だけでなく、IDATのzlib展開まで検査する。

今回再生成した5体はローカルで:

- signature
- 48×48 IHDR
- IDAT inflate
- Pillow full decode
- RGBA transparency

を確認済み。

## 8. monster statusの意味

### `generated`

リポジトリに格納済みだが最終採用前。

### review `candidate`

レビュー通過。**manifestのapprovedとは別概念**。

### review `needs-edit`

修正して再レビューする。現在0体。

### review `hold`

技術的欠陥ではなく、美術方針等の判断待ち。

### `approved`

ユーザーが最終採用した素材のみ。

AI/担当者の判断だけで `status: approved` に変更しない。

## 9. monster browser / review UI

`editor.html` image modeには以下がある。

- `assets/monsters/manifest.json` 自動読込
- name / ID / tag検索
- family/status filter
- repository monster thumbnail
- クリックでimage modeへ読込
- recommended size/colors反映
- approved candidate PNG export
- manifest update candidate JSON export
- Review queue
  - 前 / 次
  - 次の未判定
  - candidate
  - 要修正
  - 保留
  - 判定解除
  - note
  - review JSON export/import
- review stateのlocalStorage保存

ブラウザからGitHubへ自動commitはしない。

## 10. unified editorで絶対に混同しない境界

- `index.html`: gameplay/logical editor
- `editor.html`: visual/layer/pixel editor
- `unified-preview.html`: read-only inspection
- unified v2 forward exportは実装済み
- import preview / planは実装済み
- actual state applyは未完成
- legacy visual map/cell JSON v1はflatten PNGでlossy
- visualからgameplayを推測しない
- gameplay importでvisualを暗黙変更しない
- visual importでgameplayを暗黙変更しない
- size mismatchを自動crop/stretchしない

## 11. テスト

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

`test/monster-review-data.test.mjs` の期待値は現在:

```text
candidate 39 / needs-edit 0 / hold 1
```

今回の5 PNG自体のintegrity検証はpass。

このセッションではリポジトリ全体のローカルcheckoutをしていないため、全Node testは未実行。GitHub Actions workflowも現在見つからない。

## 12. 作業上の禁止事項

明示指示がない限り:

- `index.html` / `editor.html` を全面統合しない
- React/Vue等へ移植しない
- 既存名を無意味に変更しない
- image modeを作り直さない
- unified map v2を別形式として作り直さない
- old PR #19/#21/#22/#24をそのままmergeしない
- TOOL layers / Undo / selectionをmap dataへ勝手に永続化しない
- monster candidateを勝手にapproved化しない
- `eclipse_titan` のholdを勝手に解除しない

## 13. 作業完了時に更新するdoc

### monster作業

最低限:

- `doc/HANDOFF.md`
- `doc/progress.md`
- `doc/monster-asset-pipeline.md`
- `doc/monster-roster.md`（status/構成に変化がある場合）
- review doc / review JSON
- candidate sheet（採用対象構成に変化がある場合）

### unified editor作業

最低限:

- `doc/HANDOFF.md`
- `doc/progress.md`
- `doc/current-spec.md`
- `doc/unified-editor-design.md`
- `doc/codex-image-mode-instructions.md`

## 14. 今回の完了報告

1. Track Bを継続
2. needs-edit 5体は既に再生成・candidate化済み
3. 39 candidateを画像付き採用確認シートに整理
4. `eclipse_titan` はhold維持
5. `doc/monster-candidate-sheet-2026-09-04.md` を追加
6. `test/monster-candidate-sheet.test.mjs` を追加
7. candidate/holdのsheet整合性をtest仕様化
8. approvedへの変更は一切行っていない
9. full Node testはローカルcheckout不在のため未実行
10. 次の一手はユーザー採用判断、指定個体cleanup、または `eclipse_titan` の美術方向判断
