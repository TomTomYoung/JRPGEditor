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
39 candidate + 1 hold   ← 現在ここ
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
- PR #32: forward adapters / read-only preview / current-cell sync
- PR #33: unified export / migration preview / import application plan

PR #33 merge:

```text
d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

monster再生成5体のasset差し替えcommit:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

この後にreview/test/doc commitが追加されている。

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
8. `assets/monsters/manifest.json`
9. `assets/monsters/roster.json`
10. `assets/monsters/reviews/review-2026-09-04.json`
11. `test/monster-*.test.mjs`

## 4. 次に何をするかの判断

ユーザーが単に「つづけて」「続き」と言った場合、**直前の作業トラックを継続する**。

この文書更新時点の直前作業はmonster asset pipeline。

needs-editは0になったため、次は:

1. candidate 39体をユーザー確認可能な形にまとめる
2. ユーザー指示があれば特定個体だけminor pixel cleanup
3. `eclipse_titan` の美術方向をユーザーへ確認
4. ユーザーが明示採用した個体だけ `approved/` へ配置
5. manifestを正式更新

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

## 6. PNG integrityの重要事項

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

## 7. monster statusの意味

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

## 8. monster browser / review UI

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

## 9. unified editorで絶対に混同しない境界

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

## 10. テスト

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
  test/monster-review-data.test.mjs
```

`test/monster-review-data.test.mjs` の期待値は現在:

```text
candidate 39 / needs-edit 0 / hold 1
```

今回の5 PNG自体のintegrity検証はpass。

このセッションではリポジトリ全体のローカルcheckoutをしていないため、全Node testは未実行。GitHub Actions workflowも現在見つからない。

## 11. 作業上の禁止事項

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

## 12. 作業完了時に更新するdoc

### monster作業

最低限:

- `doc/HANDOFF.md`
- `doc/progress.md`
- `doc/monster-asset-pipeline.md`
- `doc/monster-roster.md`（status/構成に変化がある場合）
- review doc / review JSON

### unified editor作業

最低限:

- `doc/HANDOFF.md`
- `doc/progress.md`
- `doc/current-spec.md`
- `doc/unified-editor-design.md`
- `doc/codex-image-mode-instructions.md`

## 13. 今回の完了報告

1. Track Bを継続
2. needs-edit 5体を再生成し48×48 PNGへ差し替え
3. 5体を再レビューし全てcandidate化
4. `eclipse_titan` はhold維持
5. manifest/rosterのID/path/statusは変更なし
6. asset差し替えcommit: `84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1`
7. 5 PNGのsignature/size/IDAT decode/Pillow decode確認済み
8. 全Node testは未実行
9. 次の一手はcandidate 39体のユーザー確認、またはTrack A P0へ戻ること
