# Monster rendered 640 — 高精細生成版

最終更新: 2026-09-08 (JST)
対象: `master`

この文書は、monsterの **最初から高精細で生成する640版** の進捗正本です。

## 1. 目的

既存の `assets/monsters/large/640/` は、48×48 / 64×64 のapproved pixel artを決定的に拡大した派生素材です。

それとは別に、approved spriteのidentity・配色・シルエットを基準として、最初から高精細に描き起こした640用途のmonster assetを作りました。

保存先:

```text
assets/monsters/rendered/640/<monster_id>.png
```

manifest:

```text
assets/monsters/rendered/manifest.json
```

重要:

```text
assets/monsters/large/640/
  = pixel art approvedからの決定的拡大。残す。

assets/monsters/rendered/640/
  = 最初から高精細生成した別系統。
```

互いに上書きしません。

---

## 2. 現在地

production roster:

```text
40体
```

rendered登録済み:

```text
40 / 40  完了
```

`assets/monsters/rendered/manifest.json` の `count` も40です。

最終9体として以下を登録済みです。

```text
reed_serpent
moon_horn_beast
storm_idol
void_mantis
grave_oracle
lava_boar
crystal_wing
marsh_colossus
eclipse_titan
```

これにより、production roster 40 IDすべてに高精細rendered assetがあります。

---

## 3. 完了状態

完了条件:

```text
assets/monsters/rendered/640/<id>.png  40体
assets/monsters/rendered/manifest.json count = 40
全40 IDがproduction rosterと一致
重複IDなし
ChatGPT Image ... 等の一時名なし
large/640は変更・削除しない
```

上記は達成済みです。

最終manifest更新commit:

```text
55e775af4a2255c6dac0c7b9dc2c7b6d31b23eef
```

Node tests workflow run #139 (`34226508045`) success。

---

## 4. 生成ルール — 将来差し替える場合も維持

各monsterについて:

```text
assets/monsters/approved/<id>.png
```

をidentity referenceとします。

保持対象:

- monsterの基本シルエット
- 主配色
- 顔・目・角・翼・殻・武器など識別に必要な特徴
- 元spriteから読み取れるmonster family

高精細版:

- 最初から高精細に描き起こす
- 1体 = 1画像ファイル
- 1:1正方形
- 単体monsterを主役にする
- light neutral / clean concept art系背景を基本とする

禁止:

- 比較表
- sprite sheet
- 複数monsterを1枚へまとめる
- カードUI
- ファイル名や説明文字の画像内描画
- `large/640` の単純引き延ばしをrenderedとして扱うこと

---

## 5. GitHub投入手順 — 将来の差し替え用

一時名 `ChatGPT Image ...png` で置かれても構いません。

投入先:

```text
assets/monsters/rendered/640/
```

整理:

1. 最新commitで追加されたPNGだけを確認
2. 生成順と対象IDを照合
3. blob SHAを維持したまま正式ID名へrename
4. 元の一時pathを削除
5. `assets/monsters/rendered/manifest.json` を更新
6. `count` と実entries数を一致させる
7. CI確認

rendered asset差し替えはapproved pixel-art revision昇格とは別です。

```text
rendered差し替え
  ≠ approved差し替え
  ≠ r002昇格
  ≠ working/generated差し替え
```

---

## 6. extras

production roster未割当の高精細画像:

```text
ember_imp_variant.png
plague_moth_shaman.png
```

`extras` として保持し、勝手に既存monster IDへ割り当てません。

---

## 7. 次工程

monster高精細化は完了しました。

次のcontent-production正本:

```text
doc/asset-production-plan.md
```

2026-10-04時点では旧AIPaintのoverworld86枚も制作済みです。今後は画像生成からドット化する方式を主とし、[不足素材一覧](./asset-missing-list.md) の生成版フィールド不足から進めます。

その後、town / interior / castle / dungeon、hero、NPC、event object、UI / effectへ進みます。

`rendered640` をeditorのmonster sourceへ追加するかは別の実装課題として扱います。asset完成とsource selector統合を混同しません。
