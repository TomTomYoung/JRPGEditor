# DQ1Editor モンスター素材作成・格納方針

最終更新: 2026-09-04 (JST)
対象: `master`

作業引継ぎは `doc/HANDOFF.md` を先に読む。

## 1. 目的

DQ1Editor image mode / asset browserで扱える、軽量なオリジナルJRPGモンスター素材群を整備する。

「DQ1くらい」は既存作品の固有キャラクターを複製する意味ではなく、次の抽象的な設計目安を指す。

- 初期家庭用JRPG程度の情報量
- 単体シルエット中心
- 少色
- 小型spriteへ落とし込みやすい
- 正面〜やや斜め正面
- 低解像度でも特徴が残る

現在は40体production rosterを作成済み。

---

## 2. 現在地

### roster

```text
40 / 40 generated
5 batch × 8体
```

正本:

```text
assets/monsters/roster.json
```

### manifest

```text
assets/monsters/manifest.json
```

### generated assets

```text
assets/monsters/generated/batch-001/
assets/monsters/generated/batch-002/
assets/monsters/generated/batch-003/
assets/monsters/generated/batch-004/
assets/monsters/generated/batch-005/
```

### 一次レビュー

完了。

```text
total       40
candidate   34
needs-edit   5
hold         1
unreviewed   0
```

正本:

```text
assets/monsters/reviews/review-2026-09-04.json
```

説明:

```text
doc/monster-review-2026-09-04.md
```

---

## 3. 状態の意味

### roster / manifest `generated`

画像生成・格納済み。最終採用前。

### review `candidate`

一次レビュー通過。

**manifestの `approved` とは別。**

### review `needs-edit`

見た目を修正して再レビューする。

### review `hold`

技術的に壊れているとは限らない。美術方向等の判断待ち。

### manifest `approved`

ユーザーが最終採用した素材のみ。

AI/担当者の判断だけで `approved` に変更しない。

---

## 4. 標準フロー

```text
roster
  ↓
生成
  ↓
generated/<batch>/へ格納
  ↓
manifest登録
  ↓
DQ1Editor Monsters browser
  ↓
Review queue
  ├─ candidate
  ├─ needs-edit
  └─ hold
  ↓
必要ならimage mode修正
  ↓
approved候補PNG + manifest更新候補JSON
  ↓
ユーザー採用
  ↓
approved/
  ↓
manifest正式更新
```

ブラウザ側からGitHubへ自動commitしない。

---

## 5. 画像規格

### generated

- PNG
- 透明背景優先
- 1体のみ
- 正方形
- 中央配置
- 背景演出なし
- 強すぎる遠近なし
- 足元/下端を概ね揃える

### working size

基本:

```text
48×48
```

大型/ボス:

```text
64×64
```

### colors

目安:

- small: 8〜16
- middle: 16〜32
- boss: 32程度

manifestの `recommended_colors` を初期作業目安とする。

---

## 6. 命名

IDとfilename stemは同一。

```text
lower_snake_case.png
```

例:

```text
moss_blob.png
rust_squire.png
```

variant:

```text
moss_blob_red.png
moss_blob_elder.png
```

既存IDを修正時に勝手にrenameしない。

---

## 7. manifest

基本:

```json
{
  "id": "moss_blob",
  "name": "Moss Blob",
  "status": "generated",
  "family": "soft-body",
  "path": "assets/monsters/generated/batch-001/moss_blob.png",
  "batch": "batch-001",
  "recommended_size": [48, 48],
  "recommended_colors": 16,
  "tags": ["small", "early-game"]
}
```

ユーザー採用後:

```json
{
  "status": "approved",
  "approved_path": "assets/monsters/approved/moss_blob.png"
}
```

元 `path` は残す。

---

## 8. Monsters repository browser

`editor.html` image modeに実装済み。

機能:

- manifest自動fetch
- manifest再読込
- name/ID/tag検索
- family filter
- status filter
- thumbnail
- click→image mode
- recommended size/colors反映
- approved_path優先

local file/D&D/folder browserとは別state。

same-origin fetchのためHTTP server経由利用を基本とする。

---

## 9. monster identity / approval candidate export

repository monsterをimage modeで開くと、そのmonster metadataをworkspaceが保持する。

image JSONにも保持。

出力:

### `approved PNG`

現在pixel workspaceを `<id>.png` でexport。

### `manifest更新JSON`

対象個体を:

```text
status: approved
approved_path: assets/monsters/approved/<id>.png
```

にした**候補manifest JSON**をexport。

これは正式commitではない。

---

## 10. Review queue

実装済み:

- previous
- next
- next unreviewed
- candidate
- needs-edit
- hold
- clear
- note
- review JSON export
- review JSON import
- localStorage persistence
- direct repository asset click sync

localStorage:

```text
dq1editor-monster-review-v1
```

review JSON:

```text
format: dq1editor-monster-review
version: 1
```

---

## 11. 2026-09-04 一次レビュー結果

### needs-edit 5体

#### `rust_squire`

問題:

- 胴体が瓶/柱状に見える
- 鎧/従者情報が弱い

修正目標:

- 兜を明確化
- 腕を明確化
- 武器追加/強調
- 金属鎧の胴体構造を強める

#### `bone_crow`

問題:

- カラスより翼付き人型骸骨に見える

修正目標:

- 嘴を強める
- 鳥胴を強める
- 翼面積を増やす
- 人型脚を弱める

#### `grave_hound`

問題:

- 頭部は成立
- 胴体が幽霊の塊に見えやすい

修正目標:

- 鼻先
- 前脚
- 背中ライン
- 尾

で犬型を明確にする。

#### `mask_raider`

問題:

- 仮面以外のraider情報が弱い
- `dusk_bandit` と差別化不足

修正目標:

- 武器
- raid/attack posture
- 装備silhouette
- banditと異なる体型/姿勢

#### `thorn_wyrm`

問題:

- 植物/甲殻の塊に見える
- wyrm構造が弱い

修正目標:

```text
頭 → 長い胴 → 尾
```

を明確化。

### hold 1体

#### `eclipse_titan`

- boss可読性はある
- 他39体より機械/SF寄り

全体美術方向を確認するまでhold。

勝手に修正/approved化しない。

---

## 12. 次の実作業

直前trackを継続する場合:

1. needs-edit 5体を修正/再生成
2. original ID維持
3. original batch/path維持
4. 48×48へ整形
5. transparency確認
6. PNG integrity test
7. 5体再レビュー
8. `assets/monsters/reviews/review-2026-09-04.json` を更新、または新しい日付reviewを作る
9. `doc/monster-review-2026-09-04.md` を更新、または新しい日付docを作る
10. candidate化できた個体だけdecision更新
11. `eclipse_titan` はhold維持
12. ユーザー採用前にmanifest approved化しない

---

## 13. PNG integrity

重要な既知事例:

`ash_monk.png` が一度:

- signature正常
- IHDR size正常
- IDAT stream破損

だった。

見た目レビュー用contact sheet作成時にPillow decodeで発覚。

対応済み:

- `ash_monk` を有効な48×48 PNGへ差替え
- `test/monster-assets.test.mjs` 強化

現在testはIDAT chunksを連結し、zlib inflateまで確認する。

generated PNG追加/置換では必ず通す。

---

## 14. tests

monster:

```bash
node --test \
  test/monster-assets.test.mjs \
  test/monster-roster.test.mjs \
  test/monster-approval.test.mjs \
  test/monster-review.test.mjs \
  test/monster-review-data.test.mjs
```

full:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

一次レビュー後の最終確認:

- static pass
- monster tests pass
- full Node tests 34/34 pass
- whitespace pass

---

## 15. 自動化しないもの

- user approvalなしのapproved確定
- editorからGitHubへの自動commit
- candidate→approved自動昇格
- hold自動解除
- external AI APIをeditorへ埋込
- roster外の大量追加を無計画に行う

---

## 16. 作業完了時doc更新

最低限:

- `doc/HANDOFF.md`
- `doc/progress.md`
- `doc/monster-asset-pipeline.md`
- `doc/monster-roster.md`（status/構成変更時）
- review doc
- machine-readable review JSON

別セッションがこの文書と `HANDOFF.md` だけで次の対象・判断基準・禁止事項を理解できる状態を維持する。
