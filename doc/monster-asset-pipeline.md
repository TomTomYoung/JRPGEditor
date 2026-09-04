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

### review

初回レビュー後にneeds-edit 5体を再生成し、再レビューまで完了。

現在:

```text
total       40
candidate   39
needs-edit   0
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

採用確認シート:

```text
doc/monster-candidate-sheet-2026-09-04.md
```

再生成5体のasset commit:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

採用確認シートcommit:

```text
59db4b73cf63a90b52d05bc746cadec28b44d93e
```

---

## 3. 状態の意味

### roster / manifest `generated`

画像生成・格納済み。最終採用前。

### review `candidate`

レビュー通過。

**manifestの `approved` とは別。**

### review `needs-edit`

見た目を修正して再レビューする。現在0体。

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
candidate sheet
  ↓
ユーザー採用判断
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

既存IDを修正時に勝手にrenameしない。

variant例:

```text
moss_blob_red.png
moss_blob_elder.png
```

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

ユーザー採用後のみ:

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

## 11. 2026-09-04 needs-edit再生成

初回needs-editだった5体:

- `rust_squire`
- `bone_crow`
- `grave_hound`
- `mask_raider`
- `thorn_wyrm`

を元ID/path/batchを維持して再生成した。

### `rust_squire`

- 兜
- 盾
- 腕
- 剣
- 両脚
- 錆色/金属色の鎧構造

を分離し、瓶/柱状の見え方を解消。

### `bone_crow`

- 左右の大翼
- 長い嘴
- compactな鳥胴
- 尾羽

を主役化し、人型腰脚を除去。

### `grave_hound`

- 長い鼻先
- 四脚
- 水平な背中
- 上向きの尾

で四足houndの輪郭を明確化。

### `mask_raider`

- 斜めの長柄武器
- 広い踏み込み
- 肩装備
- 副武器

でraid actionを追加し `dusk_bandit` と差別化。

### `thorn_wyrm`

```text
頭 → S字状の長胴 → 曲がる尾
```

を一続きの脚なしシルエットとして構成。

再レビューでは5体ともcandidate。

---

## 12. candidate採用確認シート

ユーザーが39 candidateを一望して採否を指定できるよう:

```text
doc/monster-candidate-sheet-2026-09-04.md
```

を作成済み。

構成:

- batch 001〜005
- generated画像プレビュー
- ID
- name
- family
- hold個体の分離表示

採用指示はID列挙で受ける。

例:

```text
moss_blob, ember_moth, rust_squire を採用
```

全candidateを採用する場合でも、明示指示を受けるまでmanifest statusを変更しない。

整合性test:

```text
test/monster-candidate-sheet.test.mjs
```

検査内容:

- current candidate 39体が全てsheetに存在
- manifest画像pathがsheetに存在
- hold個体がcandidate欄に混入しない
- hold個体がHold欄に存在

---

## 13. hold 1体

### `eclipse_titan`

- boss可読性はある
- 他39体より機械/SF寄り

全体美術方向を確認するまでhold。

勝手に:

- 再生成
- candidate化
- approved化

しない。

---

## 14. 次の実作業

直前Track Bを継続する場合:

1. candidate sheetをユーザーが確認
2. 採用IDまたは修正IDを受ける
3. 修正指定があれば該当個体のみminor pixel cleanup
4. `eclipse_titan` の美術方向を確認
5. 明示採用された個体のみapproved候補を作る
6. `approved/` へ格納
7. manifest正式更新

candidate→approvedを自動化しない。

---

## 15. PNG integrity

既知事例:

`ash_monk.png` が一度:

- signature正常
- IHDR size正常
- IDAT stream破損

だった。

対応済み:

- `ash_monk` を有効な48×48 PNGへ差替え
- `test/monster-assets.test.mjs` 強化

現在testはIDAT chunksを連結し、zlib inflateまで確認する。

今回再生成した5体はローカルで:

- PNG signature
- 48×48 IHDR
- IDAT zlib inflate
- Pillow full decode
- RGBA transparency

を確認済み。

---

## 16. tests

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

full:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

review-data testの現在期待値:

```text
candidate 39 / needs-edit 0 / hold 1
```

5 PNG単体のintegrity検証はpass。

candidate sheet consistency testは追加済みだが、このセッションではrepo全体をローカルcheckoutしていないため実行未確認。

full Node testも未実行。

---

## 17. 自動化しないもの

- user approvalなしのapproved確定
- editorからGitHubへの自動commit
- candidate→approved自動昇格
- hold自動解除
- external AI APIをeditorへ埋込
- roster外の大量追加を無計画に行う

---

## 18. 作業完了時doc更新

最低限:

- `doc/HANDOFF.md`
- `doc/progress.md`
- `doc/monster-asset-pipeline.md`
- `doc/monster-roster.md`（status/構成変更時）
- review doc
- machine-readable review JSON
- candidate sheet（採用対象構成に変化がある場合）

別セッションがこの文書と `HANDOFF.md` だけで次の対象・判断基準・禁止事項を理解できる状態を維持する。
