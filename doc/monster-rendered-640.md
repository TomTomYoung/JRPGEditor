# Monster rendered 640 — 高精細生成版

最終更新: 2026-09-06 (JST)
対象: `master`

この文書は、monsterの **最初から高精細で生成する640版** の進捗と次作業の正本です。

## 1. 目的

既存の `assets/monsters/large/640/` は、48×48 / 64×64 のapproved pixel artを決定的に拡大した派生素材です。

それとは別に、approved spriteのidentity・配色・シルエットを基準として、最初から高精細に描き起こした640用途のmonster assetを作ります。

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
  = 最初から高精細生成した別系統。今回増やしているのはこちら。
```

互いに上書きしない。

## 2. 現在地

production roster:

```text
40体
```

rendered登録済み:

```text
19 / 40
```

登録済み19体:

```text
moss_blob
ember_moth
thorn_pod
cave_gnawer
rust_squire
bone_crow
mud_lizard
crystal_imp
lantern_slug
storm_gnat
root_jackal
quarry_beetle
ash_monk
grave_mushroom
mire_crab
grave_hound
iron_toad
mask_raider
thorn_wyrm
```

未完21体:

```text
reed_serpent
brass_wisp

dusk_bandit
horned_mole
glass_bat
root_witch
kiln_golem
frost_spore

gale_harpy
crypt_warden
salt_drake
mirror_ooze
ember_knight

moon_horn_beast
storm_idol
void_mantis
grave_oracle
lava_boar
crystal_wing
marsh_colossus
eclipse_titan
```

## 3. 次にやること

次の生成バッチはこの5体です。

```text
1. reed_serpent
2. brass_wisp
3. dusk_bandit
4. horned_mole
5. glass_bat
```

この5体を完了したら rendered は `24 / 40` になります。

その次:

```text
root_witch
kiln_golem
frost_spore
gale_harpy
crypt_warden
```

以後もroster順を基本に未生成だけを進めます。

## 4. 生成ルール

各monsterについて必ず:

```text
assets/monsters/approved/<id>.png
```

をidentity referenceとします。

保持するもの:

- monsterの基本シルエット
- 主配色
- 顔・目・角・翼・殻・武器など識別に必要な特徴
- 元spriteから読み取れるmonster family

640版では:

- 最初から高精細に描き起こす
- 1体 = 1画像ファイル
- 1:1の正方形画像
- 単体monsterを主役にする
- 背景はmonsterを判別しやすいdark fantasy / dungeon系を基本とする

禁止:

- 比較表
- sprite sheet
- 複数monsterを1枚へまとめる
- カードUI
- ファイル名や説明文字の画像内描画
- `large/640` の単純引き延ばしをrenderedとして扱うこと

## 5. 画像生成時の運用

複数枚生成する場合でも意味は:

```text
1 monster = 1 independent image
```

です。

たとえば5体なら5ファイルを作ります。

```text
reed_serpent.png
brass_wisp.png
dusk_bandit.png
horned_mole.png
glass_bat.png
```

1枚の画像へ5体を並べてはいけません。

生成器が前monsterの参照に固着した場合は、誤生成を続けず中断します。別monsterへ切り替わったことを確認できない状態で連続生成しません。

## 6. GitHubへの投入手順

ユーザーがGitHub Web UIから画像を先に置く場合、一時ファイル名が `ChatGPT Image ...png` でも構いません。

投入先:

```text
assets/monsters/rendered/640/
```

その後の整理作業:

1. 最新commitで追加されたPNGだけを確認
2. 生成順と対象IDを照合
3. blob SHAを維持したまま正式ID名へrename
4. 元の `ChatGPT Image ...png` pathをtreeから削除
5. `assets/monsters/rendered/manifest.json` を更新
6. `count` と実entries数を一致させる
7. CIを確認

正式ファイル名:

```text
assets/monsters/rendered/640/<monster_id>.png
```

## 7. manifest entry

基本形:

```json
{
  "id": "reed_serpent",
  "source_path": "assets/monsters/approved/reed_serpent.png",
  "source_revision": 1,
  "source_revision_path": "assets/monsters/revisions/r001/reed_serpent.png",
  "path": "assets/monsters/rendered/640/reed_serpent.png",
  "size": [640, 640],
  "status": "generated"
}
```

rendered assetはapproved pixel-art revisionを更新しません。

つまり:

```text
rendered追加
  ≠ approved差し替え
  ≠ r002昇格
  ≠ working/generated差し替え
```

## 8. extras

現在、rosterへ割り当てていない高精細画像が2枚あります。

```text
ember_imp_variant.png
plague_moth_shaman.png
```

これらは `extras` として保持し、勝手に既存monster IDへ割り当てません。

## 9. 完了条件

この高精細生成工程の完了条件:

```text
assets/monsters/rendered/640/<id>.png  40体
assets/monsters/rendered/manifest.json count = 40
全40 IDがproduction rosterと一致
重複IDなし
ChatGPT Image ... 等の一時名なし
large/640は変更・削除しない
```

40/40到達後に初めて、editorのmonster sourceとして `rendered640` を追加するかを検討します。

現時点ではまずasset生成と整理を完了させることを優先します。
