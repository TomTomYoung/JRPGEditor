# DQ1Editor 開発進捗

最終更新: 2026-09-04 (JST)
対象ブランチ: `master`

## 0. 引継ぎ入口

別セッション・別担当は最初に `doc/HANDOFF.md` を読む。

現在は2トラック並行:

- Track A: unified editor
- Track B: monster asset pipeline

直前の実作業は Track B。

runtime確認基準:

```text
56c5bcfa6967372f7d761d2b1c0bee5a89b7bfdf
```

この後のdoc-only commitはruntime挙動を変更しない。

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

### 1.2 実装済み

#### `src/unified-map.mjs`

- validate / assert
- parse / serialize
- legacy gameplay migration
- legacy visual migration
- legacy merge

#### `src/unified-map-adapters.mjs`

- gameplay editor state → unified v2
- visual editor state → unified v2
- combine
- baked PNG
- raster/grid/text layer
- opacity / blend / affine / filters
- text metadata

#### preview

- `unified-preview.html`
- `src/unified-preview.mjs`
- `src/unified-preview-model.mjs`
- read-only

#### browser boundary

- unified JSON download
- one-shot localStorage handoff
- popup/storage error handling

#### import inspection

- source format/version判定
- migration preview
- information loss / defaults / validation error表示
- gameplay/visual target別plan
- size mismatch拒否
- cross-domain legacy import拒否

### 1.3 未完成

#### P0: gameplay unified import apply

```text
JSON
 ↓
parse/migrate/validate
 ↓
application plan
 ↓
explicit apply
 ↓
index.html gameplay state
```

条件:

- visual stateを触らない
- size mismatchを拒否
- atomic apply
- schema再validation
- UI/state再同期

#### P1: visual unified import apply

必要:

- PNG decode
- baked restore
- raster/grid/text runtime layer reconstruction
- layer order
- opacity/blend
- affine
- filters
- text metadata
- ID collision/remap
- current layer fallback
- async failure時にpartial stateを残さない

#### P2: visual map/cell JSON v2

現行 `editor.html` legacy map/cell JSON v1はflattened PNGでlossy。

必要:

- editor専用visual DTO
- non-destructive map round-trip
- non-destructive cell round-trip
- v1 backward compatibility

#### P3: UI統合

上記が安定してから行う。

全面HTML統合やframework migrationは優先しない。

---

## 2. Track B — monster asset pipeline

### 2.1 生成

40体production rosterを5 batch × 8体で作成済み。

- batch-001: 8 generated
- batch-002: 8 generated
- batch-003: 8 generated
- batch-004: 8 generated
- batch-005: 8 generated

合計:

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
- review JSON export
- review JSON import
- repository card直接クリック時のreview target同期

review decisionはmanifest `approved` と別。

### 2.4 40体一次レビュー

完了。

結果:

```text
total       40
candidate   34
needs-edit   5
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

needs-edit:

1. `rust_squire`
   - 鎧/従者より瓶・柱に見える
2. `bone_crow`
   - 鳥より翼付き人型骸骨に見える
3. `grave_hound`
   - 犬型の胴体/脚/尾が弱い
4. `mask_raider`
   - 仮面以外のraider情報が弱く `dusk_bandit` と近い
5. `thorn_wyrm`
   - wyrmより植物/甲殻の塊に見える

hold:

- `eclipse_titan`
  - boss可読性はあるが他39体より機械/SF寄り
  - 全体美術方向確認までhold維持

### 2.5 `ash_monk` PNG破損対応

一次レビュー用contact sheet作成時に `ash_monk.png` の破損を発見。

症状:

- PNG signature正常
- IHDR width/height正常
- IDAT zlib streamが破損

対応:

- 48×48の有効PNGへ差替え
- `test/monster-assets.test.mjs` を強化
- IDAT concat + zlib inflateまで検証

今後PNG追加/置換時はsignature/sizeだけで正常判定しない。

### 2.6 monster次作業

直近の作業を継続するなら:

1. needs-edit 5体を再生成/修正
2. 既存ID/path/batchを維持
3. 48×48へ整形
4. PNG integrity test
5. 5体再レビュー
6. review JSON更新
7. review doc更新
8. 通過個体をcandidateへ移す
9. `eclipse_titan` はholdのまま
10. ユーザー明示採用までmanifest `approved` にしない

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

monster関連:

```bash
node --test \
  test/monster-assets.test.mjs \
  test/monster-roster.test.mjs \
  test/monster-approval.test.mjs \
  test/monster-review.test.mjs \
  test/monster-review-data.test.mjs
```

40体一次レビュー後の最終確認:

- static check: pass
- monster tests: pass
- full Node tests: 34 / 34 pass
- whitespace check: pass

### browser E2E

限定的。

特に自動保証が弱い:

- D&D / folder chooser
- 長いpixel edit sequence
- affine/filter/bake UI
- popup/storageを含む実ブラウザ動作
- 将来のunified actual apply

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

したがって次はneeds-edit 5体修正→再レビュー。

ユーザーがunified/import/Codex/map editorを明示した場合のみ Track A のP0 gameplay applyへ戻る。
