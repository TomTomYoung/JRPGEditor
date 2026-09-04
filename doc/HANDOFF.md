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
needs-edit 5体 + hold 1体   ← 現在ここ
  ↓
再生成/修正
  ↓
再レビュー
  ↓
ユーザー採用
  ↓
approved/
```

一次レビュー結果:

- total: 40
- candidate: 34
- needs-edit: 5
- hold: 1
- unreviewed: 0

needs-edit:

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

## 2. runtime基準

モンスター一次レビュー終了時に確認したruntime基準commit:

```text
56c5bcfa6967372f7d761d2b1c0bee5a89b7bfdf
```

このcommit以降にdoc-only commitが追加されていても、runtime基準としては上記を参照してよい。

unified editorの主要実装基準:

- PR #29: image mode
- PR #30: asset browser / palette / selection / layer transfer
- PR #31: unified map v2 / migration / validation
- PR #32: forward adapters / read-only preview / current-cell sync
- PR #33: unified export / migration preview / import application plan

PR #33 merge:

```text
d01dd975e8e8f113a619d6d3d95d42282859ff1a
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
8. `assets/monsters/manifest.json`
9. `assets/monsters/roster.json`
10. `assets/monsters/reviews/review-2026-09-04.json`
11. `test/monster-*.test.mjs`

## 4. 次に何をするかの判断

ユーザーが単に「つづけて」「続き」と言った場合、**直前の作業トラックを継続する**。

この文書作成時点の直前作業はmonster asset pipelineなので、明示的な別指示がなければ次は:

1. needs-edit 5体を修正/再生成
2. 48×48規格へ整形
3. 元の `generated/<batch>/<id>.png` を置換
4. manifest/rosterのID・path・sizeを維持
5. PNG実デコード検証
6. 5体を再レビュー
7. review JSONとreview docを更新
8. candidate化できた個体だけcandidateへ移す

`eclipse_titan` は勝手に修正・approved化しない。hold理由は「他39体より機械/SF寄りで、ゲーム全体の美術方向確認が必要」。

一方、ユーザーが「Codex」「unified」「import」「map editor」等を明示したら Track A に戻り、`doc/codex-image-mode-instructions.md` の NEXT TASKを実施する。

## 5. monster修正時の品質基準

needs-edit 5体の修正目標:

- `rust_squire`: 兜・腕・武器を強め、瓶/柱に見える胴体を鎧へ寄せる
- `bone_crow`: 嘴・鳥胴・翼面積を強め、人型脚を弱める
- `grave_hound`: 鼻先・前脚・背中・尾で犬型シルエットを明確化
- `mask_raider`: 仮面以外に武器・姿勢・raid感を追加し `dusk_bandit` と差別化
- `thorn_wyrm`: 植物の塊ではなく、頭→長い胴→尾のwyrm構造を明確化

共通:

- 単体
- 透明背景
- 48×48を基本
- 正面〜やや斜め正面
- 小さくして読めるシルエット
- 少色化しやすい
- 他個体と輪郭が重複しすぎない
- 既存DQ固有モンスターを複製しない

## 6. PNG integrityの重要事項

一次レビュー用contact sheet作成時、`ash_monk.png` が:

- PNG signature正常
- IHDR寸法正常
- しかしIDAT stream破損

という状態だった。

`ash_monk` は有効な48×48 PNGへ差し替え済み。

そのため `test/monster-assets.test.mjs` はPNG signature/寸法だけでなく、IDATのzlib展開まで検査する。

今後、generated PNGを追加・置換した場合は必ずこのテストを通す。

## 7. monster statusの意味

### `generated`

リポジトリに格納済みだが最終採用前。

### review `candidate`

一次レビュー通過。**manifestのapprovedとは別概念**。

### review `needs-edit`

修正して再レビューする。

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

monster作業時に特に確認:

```bash
node --test \
  test/monster-assets.test.mjs \
  test/monster-roster.test.mjs \
  test/monster-approval.test.mjs \
  test/monster-review.test.mjs \
  test/monster-review-data.test.mjs
```

一次レビュー後の最終確認では全Node test 34件がpassした。

実ブラウザE2Eは限定的なので、UI変更時は静的テストpassだけで完全保証とはみなさない。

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
- `doc/monster-review-2026-09-04.md` または新しい日付のreview doc

### unified editor作業

最低限:

- `doc/HANDOFF.md`
- `doc/progress.md`
- `doc/current-spec.md`
- `doc/unified-editor-design.md`
- `doc/codex-image-mode-instructions.md`

## 13. 引継ぎ時の完了報告テンプレート

最低限、次を残す。

1. どのtrackを作業したか
2. 実装/生成した内容
3. 変更ファイル
4. runtimeに影響するcommit
5. test結果
6. browser確認の有無
7. 既知の制限
8. 次の一手

この情報が `doc/HANDOFF.md` と `doc/progress.md` に一致していれば、別セッションでも作業を再開できる状態とみなす。
