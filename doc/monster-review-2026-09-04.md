# モンスター素材 一次レビュー — 2026-09-04

対象: `assets/monsters/manifest.json` の40体

機械可読な正本:

```text
assets/monsters/reviews/review-2026-09-04.json
```

## 判定基準

- 48×48 / 64×64でのシルエット可読性
- `family` / 名称との造形一致
- 低色数での識別性
- 他個体との差別化
- DQ1Editor image modeで追加修正しやすい単純さ

`candidate` は `approved` ではない。一次レビューを通過しただけで、最終採用は別工程とする。

## 結果

- total: 40
- candidate: 34
- needs-edit: 5
- hold: 1
- unreviewed: 0

## needs-edit

### `rust_squire`

胴体が瓶・柱状に見えやすく、従者/鎧の情報が弱い。兜・腕・武器のシルエットを強める。

### `bone_crow`

鳥より翼付き骸骨人型に見える。嘴・鳥胴・翼面積を強め、人型脚を弱める。

### `grave_hound`

頭部は骸骨風だが胴体が幽霊の塊に見えやすい。鼻先・前脚・背中・尾で犬型を明確にする。

### `mask_raider`

仮面の印象に対して胴体・武器・動作が弱い。`dusk_bandit` との差別化も強める。

### `thorn_wyrm`

葉とトゲの塊は成立しているが、wyrmより植物・甲殻類に見えやすい。頭・胴・尾の長い爬虫類構造を強める。

## hold

### `eclipse_titan`

bossとしての可読性は高いが、他39体より機械/SF寄り。ゲーム全体の美術方向と照合してから採否・修正方針を決める。

## PNG integrity

レビュー用コンタクトシート作成時に `ash_monk.png` のIDATデータ破損を検出した。

- PNG signature / IHDRだけでは検出できなかった
- `ash_monk` は48×48の有効なPNGへ差し替え済み
- `test/monster-assets.test.mjs` はIDATのzlib展開まで検証するよう強化した

今後は「拡張子・signature・寸法が正しい」だけではgenerated素材を正常とみなさない。

## 次工程

1. needs-edit 5体を修正
2. 修正後に再レビュー
3. `eclipse_titan` の方向性を決める
4. candidate 34体を必要に応じてドット調整
5. ユーザー採用後に `approved/` へ配置・manifestを更新
