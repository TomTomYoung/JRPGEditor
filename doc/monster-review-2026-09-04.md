# モンスター素材レビュー — 2026-09-04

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

最終採用はユーザー判断であり、レビュー通過だけでmanifest `status: approved` にはしない。

## 2. 現在の結果

needs-edit 5体の再生成・再レビューまで完了。

```text
total       40
candidate   39
needs-edit   0
hold         1
unreviewed   0
```

PNG差し替えcommit:

```text
84c9f8d7cb0b3e9c43e93d7df49f3101fdf52aa1
```

## 3. 再レビュー済み5体

### `rust_squire` — candidate

初回問題:

- 胴体が瓶/柱状に見えやすい
- squire/armor情報が弱い

修正版:

- 兜を明確化
- 盾を追加
- 腕を胴体から分離
- 剣を明確化
- 両脚を分離
- 錆色と金属色を分けて鎧構造を強化

判定:

48×48で小型の錆びた鎧兵/従者として読めるためcandidate。

### `bone_crow` — candidate

初回問題:

- 鳥より翼付き人型骸骨に見える

修正版:

- 左右に大きく張る翼を主役化
- 長い嘴を追加
- compactな鳥胴へ変更
- 尾羽を追加
- 人型の腰/脚を除去
- 骨色の頭部・胸骨だけを残す

判定:

第一印象が「骨のカラス/鳥」になったためcandidate。

### `grave_hound` — candidate

初回問題:

- 頭部は骸骨風だが胴体が幽霊の塊に見えやすい

修正版:

- 鼻先を伸ばす
- 四脚を個別に描く
- 水平な背中を作る
- 上向きの尾を追加
- 骨頭と紫灰色の胴を分離

判定:

48×48でも四足houndの姿勢が明確なためcandidate。

### `mask_raider` — candidate

初回問題:

- 仮面以外のraider情報が弱い
- `dusk_bandit` と差別化不足

修正版:

- 斜めに走る長柄武器を追加
- 広い踏み込み姿勢へ変更
- 肩装備を追加
- 副武器を追加
- 大型仮面を維持

判定:

直立気味の`dusk_bandit`と異なる攻撃姿勢・武器輪郭を持つためcandidate。

### `thorn_wyrm` — candidate

初回問題:

- 植物/甲殻の塊に見える
- wyrm構造が弱い

修正版:

```text
頭 → S字状の長い胴 → 曲がる尾
```

を一本の連続シルエットとして構成。

- 脚なし
- 長い頭部/鼻先
- 背の棘
- 緑系胴体
- 茶系thorn

判定:

植物属性を保ちながら長い爬虫類/wyrmが第一印象になるためcandidate。

## 4. hold

### `eclipse_titan`

- bossとしての可読性は高い
- 大型シルエットも成立
- ただし他39体より機械/SF寄り

技術的なneeds-editではなく**美術方向確認待ち**。

全体アート方針が未確定なまま勝手に:

- 再生成
- candidate化
- approved化

しない。

## 5. candidate 39体

現在39体がレビュー上candidate。

candidateは完成品・採用品を意味しない。

必要に応じて:

- palette整理
- minor pixel cleanup
- transparency cleanup
- outline整理
- color count調整

をimage modeで行ってよい。

ユーザーが最終採用するまではmanifest `status: generated` のまま維持する。

## 6. PNG integrity

既知事例として `ash_monk.png` で:

- PNG signature正常
- IHDR width/height正常
- IDAT zlib stream破損

が発生した。

そのため `test/monster-assets.test.mjs` はIDAT chunksを連結しzlib inflateまで確認する。

今回再生成した5体もローカルで:

- PNG signature
- 48×48 IHDR
- IDAT zlib展開
- Pillow full decode
- RGBA transparency

を確認済み。

## 7. 次の作業

monster trackを続ける場合の次候補:

1. candidate 39体をユーザー確認用にまとめる
2. 必要な個体だけminor pixel cleanup
3. `eclipse_titan` の美術方向をユーザー確認
4. ユーザーが明示採用した個体のみ `approved/` へ配置
5. manifest `approved` を正式更新

AI判断だけでcandidate→approvedへ自動昇格しない。

## 8. 検証コマンド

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

今回の5 PNGについては画像データ単体のintegrity検証済み。

このセッションではリポジトリ全体をローカルcheckoutしていないため、全Node testの実行結果はdoc更新後に別途確認する。
