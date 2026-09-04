# モンスター素材 一次レビュー — 2026-09-04

対象: `assets/monsters/manifest.json` の40体

引継ぎ時は `doc/HANDOFF.md` を先に読む。

機械可読なレビュー正本:

```text
assets/monsters/reviews/review-2026-09-04.json
```

## 1. 判定基準

- 48×48 / 64×64でのシルエット可読性
- `family` / 名称との造形一致
- 低色数での識別性
- 他個体との差別化
- DQ1Editor image modeで追加修正しやすい単純さ
- 既存DQ固有モンスターの複製になっていないこと

`candidate` は `approved` ではない。

一次レビューを通過しただけで、最終採用はユーザー判断。

## 2. 結果

```text
total       40
candidate   34
needs-edit   5
hold         1
unreviewed   0
```

## 3. needs-edit

### `rust_squire`

問題:

- 胴体が瓶/柱状に見えやすい
- squire/armor情報が弱い

修正方針:

- 兜を明確化
- 腕を明確化
- 武器を追加/強調
- 金属鎧の胴体構造を強める

再レビュー条件:

小サイズで見た瞬間に「小型鎧の従者/亡霊」と読めること。

### `bone_crow`

問題:

- 鳥より翼付き骸骨人型に見える

修正方針:

- 嘴を強くする
- 鳥胴を作る
- 翼面積を増やす
- 人型の脚/腰を弱める

再レビュー条件:

「骨のカラス/鳥」が第一印象になること。

### `grave_hound`

問題:

- 頭部は骸骨風で成立
- 胴体が幽霊の塊に見えやすい

修正方針:

- 鼻先を伸ばす
- 前脚を明確化
- 背中の犬型ラインを作る
- 尾を明確化

再レビュー条件:

四足houndの姿勢が48×48でも読めること。

### `mask_raider`

問題:

- 仮面は強い
- 胴体/武器/raid actionが弱い
- `dusk_bandit` と役割が近い

修正方針:

- 武器silhouette強化
- attack/raid posture
- banditと異なる装備/体型

再レビュー条件:

仮面付き襲撃者として読め、`dusk_bandit` と並べても輪郭差があること。

### `thorn_wyrm`

問題:

- 葉/トゲの塊は成立
- wyrmより植物/甲殻類に見える

修正方針:

```text
頭 → 長い胴 → 尾
```

の流れを強める。

再レビュー条件:

植物属性を残したまま、長い爬虫類/wyrmの身体構造が第一印象になること。

## 4. hold

### `eclipse_titan`

評価:

- bossとしての可読性は高い
- 大型シルエットも成立
- ただし他39体より機械/SF寄り

判断:

技術的なneeds-editではなく**美術方向確認待ち**。

全体アート方針が未確定なまま勝手に:

- 再生成
- candidate化
- approved化

しない。

## 5. candidate 34体

一次レビュー上は大きな修正なしで次工程へ進める。

ただしcandidateは完成品を意味しない。

必要に応じて:

- palette整理
- minor pixel cleanup
- transparency cleanup
- outline整理
- color count調整

をimage modeで行ってよい。

ユーザーが最終採用するまではmanifest `status: generated` のままでよい。

## 6. `ash_monk` PNG integrity incident

レビュー用contact sheet作成時に `ash_monk.png` の画像データ破損を検出した。

状態:

- PNG signature正常
- IHDR width/height正常
- Pillow decodeで `unrecognized data stream contents`
- IDAT zlib stream破損

対応:

- `ash_monk` を有効な48×48 PNGへ差替え
- review上candidateとして再確認
- `test/monster-assets.test.mjs` を強化

現在はmanifest参照PNGについてIDAT chunksを連結しzlib inflateまで行う。

今後、PNG signatureと寸法だけでasset正常とは判定しない。

## 7. 次の作業手順

直前trackをそのまま継続する場合:

1. `rust_squire` 修正
2. `bone_crow` 修正
3. `grave_hound` 修正
4. `mask_raider` 修正
5. `thorn_wyrm` 修正
6. 各48×48透明PNGへ整形
7. original `id` / `batch` / `path` を維持してgenerated PNGを置換
8. `test/monster-assets.test.mjs` 実行
9. full monster tests実行
10. 5体の再レビュー
11. review JSON更新
12. review doc更新、または新日付reviewを作る
13. 通過した個体だけcandidateへ変更
14. `eclipse_titan` はhold維持
15. ユーザー明示採用前にapprovedへ変更しない

## 8. 検証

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

一次レビュー終了時の最終確認:

- static check: pass
- monster tests: pass
- full Node tests: 34 / 34 pass
- whitespace: pass

## 9. 引継ぎ上の注意

- review JSONが判定の機械可読正本
- rosterは生成計画/生成状態の正本
- manifestは実asset path/statusの正本
- candidateとapprovedを混同しない
- needs-edit 5体はID/path/batchを変えない
- `eclipse_titan` holdを自動解除しない
- 修正後はこのreview documentと `doc/HANDOFF.md` を更新する
