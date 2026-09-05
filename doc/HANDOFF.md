# DQ1Editor 作業引継ぎ

最終更新: 2026-09-04 (JST)
対象: `master`

この文書を、別セッション・別担当・Codexへ作業を引き継ぐ際の最初の入口とする。

## 1. 現在の3トラック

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
gameplay actual apply   完了
  ↓
visual actual apply   ← 未完成
```

次の実装優先順位:

1. gameplay unified import apply **完了**
2. visual unified import apply **完了**
3. visual map/cell JSON v2 non-destructive round-trip **次候補**
4. unified import/export UX整理
5. その後に入口/UI統合

主要PR:

- PR #29: image mode
- PR #30: asset browser / palette / selection / layer transfer
- PR #31: unified map v2 / migration / validation
- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync
- PR #33: unified export / migration preview / import application plan

PR #33 merge:

```text
d01dd975e8e8f113a619d6d3d95d42282859ff1a
```

### Track B: monster asset pipeline

現在地:

```text
40体 roster確定
  ↓
5 batch × 8体 generated
  ↓
一次レビュー
  ↓
needs-edit 5体再生成
  ↓
再レビュー
  ↓
ユーザーが40体すべて採用
  ↓
approved/ 40体
  ↓
revisions/r001/ 40体
  ↓
manifest 40/40 approved
  ↓
revision helper / safe CLI
  ↓
editor: approved / working source切替
  ↓
CLI: 全40体 working差分 status scan
  ↓
editor: working/approved差分表示 + changed-only filter
  ↓
Review queue: 次の変更あり navigation
  ↓
640×640派生素材 40体生成
  ↓
editor: approved / working / large640 3ソース切替
  ↓
review decisionをworking画像fingerprintへ紐付け
  ↓
画像変更時は旧判定を未判定扱い + 履歴保持
  ↓
CI成功   ← 現在ここ
```

**非採用0。40体すべて正式採用。現時点で全個体current revisionはr001。r002以上へ実昇格した個体はまだ0。**

`eclipse_titan` は一次レビュー時には美術方向理由でholdだったが、ユーザーが「現状で非採用にはしない。全部採用」と明示したため現行版を正式採用。以前のholdはレビュー履歴として残す。

### Track C: tileset / map chip / atlas editor

現状の `index.html` は、1枚のtileset PNGを単一tile sizeで等間隔grid分割し、atlas上のrow-major indexをそのまま `tile_id` として利用する。タイル選択・map paintはある。Track CではC0/C1のpure model・slicer・deterministic row-major packing・atlas coreまで実装済みで、専用 `tileset.html` UI、map chip pixel editor、manifest consumer統合、animation/autotile等はまだ未実装。

Track Cの仕様正本:

```text
doc/tileset-atlas-editor-spec.md
```

Codex向けの現在工程指示:

```text
doc/codex-track-c-instructions.md
```

最重要原則:

- `tile_id` をatlas物理位置から分離する
- reorder/repackしてもtile IDを変えない
- legacy grid PNG modeを維持する
- terrain/passable等gameplay semanticsをvisual tileから暗黙推測しない
- 主要UIは新規 `tileset.html` とし、巨大化した `editor.html` へ直接詰め込まない

実装順序:

1. C0 pure tileset model / validation / legacy adapter **完了**
2. C1 slicer / atlas core / deterministic packing **完了**
3. C2 `tileset.html` UI **完了**
4. C3 map chip pixel editor **完了**
5. C4 `index.html` manifest tileset consumer integration **完了**
6. C5 advanced atlas / bundle **完了**
7. C6 animation **完了**
8. C7 autotile **完了**

C0は PR #34、C1は PR #35 で実装・masterへmerge済み。**C0/C1を再実装しない。** C2は既存pure APIを利用して `tileset.html` UIを追加済み。

実装済み:

```text
src/tileset-model.mjs
src/tileset-validation.mjs
src/tileset-legacy-adapter.mjs
src/tileset-slicer.mjs
src/tileset-packer.mjs
src/tileset-atlas.mjs

test/tileset-model.test.mjs
test/tileset-validation.test.mjs
test/tileset-legacy-adapter.test.mjs
test/tileset-slicer.test.mjs
test/tileset-packer.test.mjs
test/tileset-atlas.test.mjs
```

C0で確立済みの境界:

- `dq1editor-tileset` version 1 manifest model
- logical `tiles[].id` とatlas `rect` の分離
- reorder時もtile IDを維持
- rect差し替え時もtile IDを維持
- manifest validation / parse / serialize
- duplicate ID / atlas bounds / rect overlap等の検証
- legacy row-major grid PNGからstable IDを維持したmanifestへ変換
- DOM非依存のpure moduleとしてNode test可能

主要commit / PR:

```text
dbfb1fd315af65dcc2377d8a9151e3bfa6c903e8  Implement Track C0 tileset model
c88f874b5b298d01117a8db2d0ccc3845daf4d1a  Merge PR #34
08451aaa02d8c1d846e767770a2adeb562be0dcb  Implement Track C1 tileset atlas core
65e5f147f0543fa05ee5b58f84ad4c6221ae4c27  Merge PR #35
PR #34  Implement Track C0: tileset model, validation, and legacy-grid adapter
PR #35  Implement Track C1 tileset slicer, deterministic packer, and atlas core
```

master `65e5f147f0543fa05ee5b58f84ad4c6221ae4c27` の Node tests workflow run #83 (`33866068386`) は success。

現在地:

```text
Track C specification
  ↓
C0 model / validation / legacy adapter   完了
  ↓
C1 slicer / atlas rect core / deterministic row-major packing   完了
  ↓
C2 tileset.html UI   完了
  ↓
C3 map chip pixel editor   完了
  ↓
C4 index.html manifest consumer integration   完了
  ↓
C5 advanced atlas / bundle   完了
  ↓
C6 animation   完了
  ↓
C7 autotile   完了
```

**Codexは `doc/HANDOFF.md` のこの現在地を優先し、C0〜C7を新規実装し直さないこと。C7では明示的4-neighbor bitmask ruleのvalidation/CRUDとgameplay autotile brushを実装済み。**

## 2. monster assetの4層

```text
assets/monsters/generated/<batch>/<id>.png
  = working source。将来編集・再生成してよい。

assets/monsters/approved/<id>.png
  = current accepted version。現在ゲームで使う版。

assets/monsters/revisions/rNNN/<id>.png
  = immutable approval snapshot。旧版も残す。

assets/monsters/large/640/<id>.png
  = current approvedから決定的に生成する640×640派生素材。
```

640版のmanifest / builder:

```text
assets/monsters/large/manifest.json
scripts/build-monster-640.mjs
doc/monster-large-640.md
```

初回採用は全40体 `r001`。

manifestの各採用個体:

```json
{
  "status": "approved",
  "path": "assets/monsters/generated/.../<id>.png",
  "approved_path": "assets/monsters/approved/<id>.png",
  "approved_revision": 1,
  "approved_revision_path": "assets/monsters/revisions/r001/<id>.png"
}
```

`path` と `approved_path` を同一用途として扱わない。

## 3. revision / 差し替え基盤

正本:

```text
src/monster-revision.mjs
scripts/monster-revision.mjs
doc/monster-revision-workflow.md
```

### 3.1 全40体のworking差分確認

```bash
node scripts/monster-revision.mjs status
```

current approvedとworking/generatedをSHA-256で比較して、各個体の `changed` を出す。

変更ありだけ:

```bash
node scripts/monster-revision.mjs status --changed-only
```

read-only。manifest / PNG / revisionを書き換えない。

### 3.2 1体の次revision計画

```bash
node scripts/monster-revision.mjs plan moss_blob
```

read-only。以下を確認:

- working path
- approved path
- current revision
- next revision
- SHA-256
- changed

### 3.3 ユーザーが新版を採用した後だけ昇格

```bash
node scripts/monster-revision.mjs approve moss_blob --user-approved --note "pixel cleanup"
```

安全条件:

- `--user-approved` 必須
- working==approvedならrevisionを進めない
- current approved==current revision archiveを要求
- next revision既存なら上書き拒否
- revisionは1段だけ進める
- old revisionは削除・改変しない

成功時:

```text
working
  ↓
revisions/r002+/<id>.png
  ↓
approved/<id>.png 更新
  ↓
manifest revision metadata +1
  ↓
approvals/ 個体別record
```

## 4. editor.html Monsters browser

実装済み:

- manifest自動読込
- name / ID / tag検索
- family/status filter
- repository thumbnail
- `現在採用版` / `作業版 generated` / `640版` source切替
- current approvedは `approved_path` を使用
- workingは `path` を使用
- 640版は `assets/monsters/large/640/<id>.png` を使用
- `current/approved · rNNN` 表示
- `working/generated` 表示
- `large/640 · from approved rNNN` 表示
- `source_kind` は `approved` / `working` / `large640`
- image workspace metadataに
  - `approved_revision`
  - `approved_revision_path`
  - `source_kind`
  を保持
- recommended size/colors反映
- Review queue
- review JSON export/import
- approval candidate export
- manifest読込後にworking/approved PNGをバイト比較
- cardへ `working≠approved` / `working=approved` 表示
- `変更ありだけ` filter
- diff summary: changed / same / checking / error
- `次の変更あり` でchanged workingへ直接移動
- `次の変更あり` はsource selectをworkingへ切り替えて対象を開く
- review localStorageはv2で `working_fingerprint` を保存
- v1 review stateは初回fingerprint取得時に現行working fingerprintを補完して移行
- fingerprint不一致の旧判定はUI上未判定、record自体はstaleとして保持
- 再レビュー時にstale recordをhistoryへ退避
- review JSON exportはv2、importはv1/v2両対応

重要修正:

- repository monster browserがimage editor IIFE外から内部関数を参照していた既存スコープ不整合を修正
- Review queueをmanifest `status === generated` 依存から分離
- approved済み個体もworking版を再レビュー可能
- editor側のworking/approved比較は表示・絞り込み専用で、approval/revisionは自動更新しない
- 640版を開いてもreview / approval / revisionは自動更新しない

主要commit:

```text
2fa26888e86cfb458b4ee9e324f58a313f669560  approved/working source UX + scope fix
4615624dc8f1b369ee83a91807547a0d307bcf13  diff display + changed-only filter
9aaebdaf67f6fb10425856937dbd074cd358f596  next changed review navigation
91fc4800d88d4d7bd5a8ccd31dea2e30ff1585ce  40 monster 640 derivatives
81c69f5e3e9ddf991b56f451ba4b4aac88f3851b  editor 640 source integration
135916b311e9e16bc1c3bc602599041994890c35  review fingerprint binding
```

## 5. review / approval / revisionを混同しない

レビュー履歴:

```text
assets/monsters/reviews/review-2026-09-04.json
```

採用直前review:

```text
candidate   39
needs-edit   0
hold         1
```

これは品質評価履歴。

現在の採用状態の正本:

```text
assets/monsters/manifest.json
assets/monsters/approvals/approval-2026-09-04.json
```

現在:

```text
approved 40 / 40
rejected   0 / 40
revision r001 × 40
```

将来workingを `needs-edit` にしても、current approvedを自動失効させない。

### 5.1 review state fingerprint対応済み

Review queueのdecisionはmonster IDだけでなくworking画像fingerprintへ紐づく。

- storage schemaはv2
- v1 stateは現行working fingerprintを初回補完して互換移行
- fingerprint不一致の旧判定は削除せずstaleとして保持
- stale判定はcandidate/needs-edit/hold件数に含めずUI上は未判定
- 再レビュー時は旧stale recordをhistoryへ退避
- approval/revisionとは独立

実装commit: `135916b311e9e16bc1c3bc602599041994890c35`。

## 6. 主要commit

needs-edit 5体再生成:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

approved snapshot:

```text
d580881fff0357ffeec9ae4b684100b9a120efe5
```

r001 archive:

```text
955f874b15201f8002840e5977ec9675ac6223d2
```

manifest 40/40 approved + revision metadata:

```text
67a86f518e1bc07bbf835f0494cd7a150bf02664
```

initial approval record:

```text
b954d62f7528b09baff0358964edf7827b44b2b0
```

Node CI:

```text
693fd67eb80362656b2c803b12617100e9f6ab34
```

revision helper:

```text
3cabbf61adbf0b03ba48d9ec8f8e883552656d6a
```

safe revision CLI:

```text
c7b231e4641ccaba70c147f052cab8e7e77dc38b
```

revision unit test:

```text
5c7ddf9b1f31062fc1cb25cc9ff030500eb22afd
```

approved/working browser UX + scope fix:

```text
2fa26888e86cfb458b4ee9e324f58a313f669560
```

browser/review static test更新:

```text
09bb07ea832948df7db8024cc0773cb8cb2967c2
a5e5251d414b5d61bc6dc51ecf05fa494103f13d
87cdfd4c209da0df097c50a592803ed18c45840f
```

CLI safety integration test:

```text
b668896eba2d9c0773ca68a152597b3d4b33bd94
```

status command:

```text
e8714117a0a37c1258a6b3120866df49e7011e6f
```

status test:

```text
d074d627fee4332ed0b87384ccf962b0b9dbbefb
```

editor working diff filter:

```text
4615624dc8f1b369ee83a91807547a0d307bcf13
```

editor diff test:

```text
595222b9a07d7b12ff467f4e4dbfce1ecf09cc02
```

next changed review navigation:

```text
9aaebdaf67f6fb10425856937dbd074cd358f596
```

next changed review test更新:

```text
7b1c57d04fad85db8b16012b5305b92375781afb
```

editor exact-patch用の一時workflow/scriptは適用後に削除する。恒久workflowは `.github/workflows/node-tests.yml` のみ。

## 7. tests / CI

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster主要:

```bash
node --test \
  test/monster-assets.test.mjs \
  test/monster-roster.test.mjs \
  test/monster-approval.test.mjs \
  test/monster-approved-set.test.mjs \
  test/monster-review.test.mjs \
  test/monster-review-data.test.mjs \
  test/monster-candidate-sheet.test.mjs \
  test/monster-revision.test.mjs \
  test/monster-revision-cli.test.mjs \
  test/monster-browser-source.test.mjs \
  test/monster-diff-filter.test.mjs \
  test/monster-large-assets.test.mjs \
  test/monster-review-fingerprint.test.mjs
```

Track C C0:

```bash
node test/p0-static-check.mjs
node --test test/tileset-*.test.mjs
node --test test/*.test.mjs
git diff --check
```

GitHub Actions:

```text
.github/workflows/node-tests.yml
```

browser UX追加後、旧testが古い呼び出し文字列を期待していたため一度failしたが、実装不具合ではなくtest更新漏れ。

修正後:

```text
run #14 33836305903  success
```

status command/tests追加後:

```text
run #20 33836485215  success
```

working diff filter + test + one-time workflow cleanup後:

```text
run #29 33836841714  success
```

Track C C0 / PR #34 merge後:

```text
run #79 33843479497  success
```

## 8. 作業開始時の読書順

共通:

1. `doc/HANDOFF.md`
2. `doc/README.md`
3. `doc/progress.md`
4. `doc/current-spec.md`

monster:

5. `doc/monster-asset-pipeline.md`
6. `doc/monster-revision-workflow.md`
7. `doc/monster-large-640.md`
8. `doc/monster-roster.md`
9. `assets/monsters/manifest.json`
9. 最新 `assets/monsters/approvals/*.json`
10. 必要なら `assets/monsters/reviews/*.json`
11. `src/monster-revision.mjs`
12. `scripts/monster-revision.mjs`
13. `test/monster-*.test.mjs`

unified:

5. `doc/unified-editor-design.md`
6. `doc/codex-image-mode-instructions.md`
7. `src/unified-map.mjs`
8. `src/unified-map-adapters.mjs`
9. `src/unified-import-preview.mjs`
10. `src/unified-import-plan.mjs`
11. 関連tests

tileset / Track C:

5. `doc/tileset-atlas-editor-spec.md`
6. `src/tileset-model.mjs`
7. `src/tileset-validation.mjs`
8. `src/tileset-legacy-adapter.mjs`
9. `test/tileset-model.test.mjs`
10. `test/tileset-validation.test.mjs`
11. `test/tileset-legacy-adapter.test.mjs`
12. C1実装時は既存C0 API / testsを先に確認してから追加する

## 9. 次に何をするか

ユーザーが単に「つづけて」「続き」と言う場合は直前に明示されたTrackを継続する。現在の直前Trackは Track C。

Track Bの次候補:

1. revision approveと640派生再生成の連携を整理し、r002+採用時のlarge更新忘れをさらに減らす
2. 実際に修正指示が来た個体だけr002以降へ進める
3. r002+採用後は `node scripts/build-monster-640.mjs` で640版も再生成
4. 派生版を同時利用したい場合は新IDを追加
5. roster追加が必要になった時だけbatch/manifestを拡張

Track Cの次候補:

1. **C1: slicer / atlas rect model / deterministic packingを実装**
2. C2: `tileset.html` のTile Library / Slice / Atlas UIを実装
3. C3: map chip pixel editorを既存image mode primitive再利用で実装
4. C4: `index.html` をmanifest tileset consumerへ拡張し、legacy PNG modeと共存
5. C5以降: advanced atlas / bundle → animation → autotile

C1着手時の必須条件:

- C0 (`src/tileset-model.mjs` / validation / legacy adapter) を再実装しない
- existing manifest version 1 とstable `tile_id` invariantを維持する
- slicer / packingはDOM非依存pure coreを優先する
- deterministic packingは同一入力から同一rect配置を返す
- reorder / repackでlogical tile IDを変えない
- legacy grid adapterのrow-major ID互換を壊さない
- C1のpure module testsを追加し、既存 `test/tileset-*.test.mjs` も全て通す

**採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigation / 640派生生成 / 640 source browsing / review fingerprint失効判定の基盤は完成済み。これを作り直さない。**

ユーザーが「unified」「import」等を明示したらTrack Aへ戻る。Gameplay unified import applyは完了済みで、次はvisual unified import apply。単に「Codexで続けて」「作業を継続」と言われた場合は、このHANDOFFの直前Trackを優先する。

## 10. 禁止事項

明示指示がない限り:

- `index.html` / `editor.html` を全面統合しない
- React/Vue等へ移植しない
- 既存名を無意味に変更しない
- image modeを作り直さない
- unified map v2を別形式として作り直さない
- Track C C0を作り直さない
- stable tile IDをatlas row-major位置へ戻さない
- old PR #19/#21/#22/#24をそのままmergeしない
- TOOL layers / Undo / selectionをmap dataへ勝手に永続化しない
- revision履歴を削除・上書きしない
- 未採用workingでapproved版を上書きしない
- ユーザー採用判断なしにr002+へ昇格しない
