# Monster rendered 640 — 高精細生成版

最終更新: 2026-09-08 (JST)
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
31 / 40
```

登録済み31体:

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
brass_wisp
dusk_bandit
horned_mole
mire_crab
glass_bat
root_witch
grave_hound
kiln_golem
frost_spore
iron_toad
gale_harpy
mask_raider
crypt_warden
salt_drake
mirror_ooze
ember_knight
thorn_wyrm
```

未完9体:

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

## 3. 次にやること

最優先は `reed_serpent` です。

`reed_serpent` は高精細画像自体は会話内で生成済みですが、現時点のGitHub `assets/monsters/rendered/640/` には正式登録されていません。画像をGitHubへ置いたら `reed_serpent.png` へrenameし、manifestを `32 / 40` に更新します。

その後はbatch-005をroster順に進めます。

```text
1. moon_horn_beast
2. storm_idol
3. void_mantis
4. grave_oracle
5. lava_boar
6. crystal_wing
7. marsh_colossus
8. eclipse_titan
```

最終目標:

```text
rendered 40 / 40
```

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
- 背景はmonsterを判別しやすいlight neutral / clean concept art系を基本とする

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

1枚の画像へ複数体を並べてはいけません。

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

2026-09-08には一括追加された12枚を以下へrename済み:

```text
brass_wisp.png
dusk_bandit.png
horned_mole.png
glass_bat.png
root_witch.png
kiln_golem.png
frost_spore.png
gale_harpy.png
crypt_warden.png
salt_drake.png
mirror_ooze.png
ember_knight.png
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
