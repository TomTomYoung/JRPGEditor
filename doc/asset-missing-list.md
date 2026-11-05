# 不足素材一覧

更新日: 2026-11-05 (JST)

この一覧は、既存の素材を残したまま、今後の標準制作方式である画像生成 → ドット化で何を追加するかを整理します。方式の比較と制作手順は[マップチップ制作方式の比較](./map-chip-method-comparison.md)、制作範囲と優先順位の全体像は[素材制作計画](./asset-production-plan.md)を参照してください。

[子供NPCの4方向歩行r001](./child-generated-r001.md)を制作しました。栗色の短髪、錆橙の上着、短い手足、帽子・持物なし。32px原稿8枚と完成32pxからの16px派生8枚、計16PNGのcandidateです。原画1版・英日プロンプト・変換と全補正を保存し、既存98件を保持して素材管理100件になりました。素材管理の固定100件制限は[10.57](./asset-library-capacity.md)で解消しました。セット検索・種類絞り込み・25件ずつのページ切り替えを追加し、選択したセットだけを読み込む方式と既存ID・個人メモを保持しています。王・姫、主人公の待機・道具使用の両寸法を含む現行登録は108件です。[10.58の範囲確認](./static-special-npc-scope-r001.md)では王・姫を専用、残り3役を既存原稿の共用としました。[王の正面静止原稿](./king-generated-r001.md)を10.59で候補登録しました。[姫の正面静止原稿](./princess-generated-r001.md)も10.60で候補登録しました。

初回棚卸しの基準は master `3d212212a34a56c23da5891fe30d7f975a389bfd` の Git tree、既存 Manifest、比較素材の4つの Manifest です。2026-10-04に master `245533d517f977969574d231945f9c9791179d88` を基準に、[生成フィールド補完r001](./overworld-generated-r001.md)の4種・2寸法を追加しました。続いてPR #43マージ後の master `4ef931b59de3365dc691bacd98d3986fdf9bd437` を基準に、[生成水際r001](./overworld-shoreline-generated-r001.md)の静止16形状・2寸法を制作しました。PR #44マージ後の master `2f2fef86c7f2593e54073fa8d9373c235d7ceeec` を基準に、[生成水際アニメーションr001](./overworld-shoreline-animation-generated-r001.md)で追加48枠・2寸法を制作し、各16アニメーションを登録しました。続くPR #45マージ後の master `fe8bd8cc21ec14448e930d2cbf48c1b4a0794c19` を基準に、[生成道路r001](./overworld-road-generated-r001.md)で不足12形状と比較版4形状の接続調整版を制作しました。PR #46マージ後の master `7c6de64ff512e99ea482120fac6460051601830e` を基準に、[生成橋端部r001](./overworld-bridge-generated-r001.md)で端部4方向と横橋の連続配置用派生を制作しました。PR #47マージ後の master `e93ef9f25959839a55d793f943c99735b9b023ad` を基準に、[生成沼アニメーションr001](./overworld-swamp-animation-generated-r001.md)で追加2フレームを制作し、f0を含む3コマを揃えました。PR #48マージ後の master `a7c4e9a5b20b7638ca430ae003f69f2b13e2bb68` を基準に、[生成草／土境界r001](./overworld-grass-dirt-generated-r001.md)で境界14形状と連続配置用の土派生を制作しました。[棚卸し記録](../assets/tilesets/method-comparison-r001/evidence/asset-inventory-20261004.json)に確認したIDと件数を保存しています。新方式を今後の標準にする決定と、個々の比較チップを完成品として採用する判断は分けて記録します。

## 1. 現在ある素材と、数え方

### 1.1 既存のフィールド素材

[overworld Manifest](../assets/tilesets/overworld/manifest.json)には、16×16ピクセルのチップが86枚あります。source PNG、AIPaint原稿、描画ジョブもそれぞれ86件です。Atlasは256×96ピクセルです。

[production.json](../assets/tilesets/overworld/production.json)の状態は `candidate`、`user_approved: false` です。候補として存在する素材であり、未制作には数えません。新しい標準方式へ変更しただけでは、この86枚の差し替えが完了したことにもなりません。

```text
既存の基本12種
grass
forest
desert
mountain
water
swamp
bridge_horizontal
bridge_vertical
town_entrance
castle_entrance
cave_entrance
barrier

既存の地形差分9種
grass_variant_01
grass_variant_02
forest_variant_01
forest_variant_02
desert_variant_01
desert_variant_02
mountain_variant_01
mountain_variant_02
mountain_variant_03

既存の追加アニメーション5枚
water_frame_01
water_frame_02
water_frame_03
swamp_frame_01
swamp_frame_02

既存の水際追加60枚
shore_00_f0 〜 shore_14_f3
15形状それぞれに f0 / f1 / f2 / f3
```

水の4近傍16形状には、既存の全面水 `water / water_frame_01 / water_frame_02 / water_frame_03` を共用しています。水際60枚と全面水4枚で64枚です。水16定義と沼1定義、合計17件のアニメーションがあります。4近傍では表せない斜め方向の内角は、この完了範囲に含みません。

既存セットの草原は3種、森は3種、砂漠は3種、山は4種です。制作計画の各最低数を既に満たしているため、旧セットに対してこれらを一から不足扱いしません。

### 1.2 今回保存した比較素材

保存先は `assets/tilesets/method-comparison-r001/` です。4セットは同じ題材と数値IDの対応を持ちます。

```text
generated-32/    画像生成 → ドット化、32px
generated-16/    generated-32 からの16px派生
aipaint-32/      AIPaintで直接作画、32px
aipaint-16/      aipaint-32 からの16px派生

各セット16チップ
32px版Atlas = 128×128
16px版Atlas = 64×64
各セット animations = 0件
各セット autotiles  = 0件
```

```text
0   grass_a
1   grass_b
2   dirt
3   water
4   tree
5   forest
6   rock
7   mountain
8   path_vertical
9   path_horizontal
10  path_corner_ne
11  path_cross
12  cottage
13  castle
14  cave
15  bridge_horizontal
```

2方式で同じ16題材を制作し、それぞれ32pxと16pxを保存しています。4セットで原寸チップPNGは64枚ありますが、64種類の地形や建物を制作したという意味ではありません。16px版は両方式とも32px版の派生であり、16px専用に描き直した原稿ではありません。

この16題材は比較候補として扱います。水際、歩行アニメーション、町の建築部材が揃ったセットにはなっていません。`cottage` 1枚は家の完成図であり、`house_wall / house_roof / house_door` などの部材一式を制作したことにはなりません。`castle` 1枚も城内用の床・壁・玉座の代わりには数えません。

### 1.3 モンスターは既存素材として維持します

[モンスターManifest](../assets/monsters/manifest.json)では40体すべてが `approved`、現行revisionは1です。[高精細Manifest](../assets/monsters/rendered/manifest.json)にも対応する40体が登録されています。approved由来のlarge/640も40体あります。

```text
monster pixel-art approved    40体
monster large/640             40体分の派生
monster rendered high-detail  40体
```

これらは同じ40体の表現違いです。未制作一覧へ戻したり、新標準への変更だけを理由に再生成対象としたりしません。高精細ディレクトリ内の未割当extrasや別ファイルを、本編用モンスターの不足・追加体数に混ぜません。

### 1.4 不足の状態を区別します

1. 未制作: 基準masterに、対象セットまたは素材の登録と実ファイルがありません。追加NPCや未制作のUI・effectなどが該当します。
2. 新方式で未制作: 旧AIPaint版にはありますが、画像生成 → ドット化のセットにはまだありません。旧版の地形差分のうち生成版で未制作のものが該当します。砂漠・沼3フレーム・縦橋中間部・結界、水際16形状×4フレーム、道路16形状、橋端部4方向は生成候補として制作済みです。
3. 候補のみ: 比較16題材、生成補完4題材、生成水際16形状×4フレーム、生成道路16形状、生成橋端部4方向、生成沼3フレーム、生成草／土境界14形状、生成草／砂漠境界14形状、生成草／沼静止境界14形状、草／沼境界14形状と全面沼の3コマ、町・城・洞窟の入口3種と各接続調整派生です。生成水際は4近傍の中央接続と同じ角文脈での全辺を検査済みです。統合版では静止橋と直線岸の水4位相の辺接続を確認しました。橋下の水は静止です。草／土・草／砂漠・草／沼静止境界は四隅指定の手動配置用です。統合candidateは各172枚で制作済みです。正式採用と既存マップ切替、記載した接続制約への対応は未実施です。
4. 形状・フレーム不足: 代表画像はありますが、角、分岐、端部、接続先、動作差分が揃っていません。
5. 任意の追加: 最小構成の完成には必須ではない装飾、表情、天候などです。

以下の `セット名/素材名` は制作台帳上の素材キーです。未制作分の数値 `tile_id` はまだ割り当てません。既存セットの数値IDを振り直す指示でもありません。コードブロックの `{…}` は展開する方向やフレームの範囲を示します。

## 2. フィールド統合candidateと残る接続範囲

### 2.1 基本地形と入口

比較の生成版16題材に不足していた次の4素材は、`overworld-generated-r001` に32px原稿・16px派生のcandidateとして制作済みです。新方式で未制作とは数えません。全種の同種反復、縦橋の上下接続と左右水面色を確認しています。橋端部4方向は後続の生成橋端部r001でcandidate制作済みです。沼アニメーションも後続の生成沼アニメーションr001で3フレームを制作済みです。正式採用、異種地形境界は別の作業です。

```text
overworld_generated/desert
overworld_generated/swamp
overworld_generated/bridge_vertical
overworld_generated/barrier
```

入口3種の候補対応を整理しました。用途と元画像・IDの対応は [生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md) とusage-map.jsonへ記録しています。正式採用とゲーム上の遷移設定は別です。

```text
overworld_generated/town_entrance
  3棟の町記号を新規生成。比較cottageは単独民家の用途として保持

overworld_generated/castle_entrance
  比較castleを流用し、草地外周を32pxで7画素・16pxで1画素調整

overworld_generated/cave_entrance
  比較caveを両寸法ともバイト単位で再利用
```

32px・16px各6枚には入口3枚、草地A/B、比較用の民家を含みます。新原画は町1枚です。全12PNGと草地との辺接続、16pxでの見分け、素材管理・編集画面での受け渡しを確認しました。これらは不透明な1マス記号で、内部の町・城・ダンジョン部材や道路へ直接つなぐ入口形状を制作したことにはなりません。

生成版の草原、森、山、水、横橋も、存在する比較候補を起点にします。既存候補の読みやすさや繰り返しが不足する場合は、そのキーの改版として記録します。

### 2.2 水面と水際

旧AIPaint版は16形状×4フレームが揃っています。新しい生成版は `overworld-shoreline-generated-r001` に静止f0があり、続く `overworld-shoreline-animation-generated-r001` にf1〜f3の48枚を追加しました。アニメーション版は水際15形状と全面水1形状×4フレーム、32px/16pxのcandidateです。各Manifestに4近傍autotileを1定義、animationを16定義登録しました。比較バッチの単独waterと水際静止バッチは保持しています。

新方式でも当面は、既存エディターが扱う4近傍16形状を基準にします。北1、東2、南4、西8で、その方向に水が隣接する場合にビットを立てます。

```text
overworld_generated/shore_00_f{0,1,2,3}
overworld_generated/shore_01_f{0,1,2,3}
overworld_generated/shore_02_f{0,1,2,3}
overworld_generated/shore_03_f{0,1,2,3}
overworld_generated/shore_04_f{0,1,2,3}
overworld_generated/shore_05_f{0,1,2,3}
overworld_generated/shore_06_f{0,1,2,3}
overworld_generated/shore_07_f{0,1,2,3}
overworld_generated/shore_08_f{0,1,2,3}
overworld_generated/shore_09_f{0,1,2,3}
overworld_generated/shore_10_f{0,1,2,3}
overworld_generated/shore_11_f{0,1,2,3}
overworld_generated/shore_12_f{0,1,2,3}
overworld_generated/shore_13_f{0,1,2,3}
overworld_generated/shore_14_f{0,1,2,3}

全面水、mask 15に共用
overworld_generated/water
overworld_generated/water_frame_01
overworld_generated/water_frame_02
overworld_generated/water_frame_03
```

必要枠は64枚で、生成水際アニメーションr001に全枠が揃いました。`shore_00_f0`〜`shore_14_f0` と `water`（mask 15のf0）の16枚は静止版と画素が一致し、新規制作はf1〜f3の48枚です。今回の水面は波を保持する新しい原画からの候補で、比較版のwaterを自動差し替えません。これは新方式一組の数量であり、旧64枚は保持しています。各コレクションに含む表示補助の `grass_context` は既存草地の再利用で、この64枠に数えません。

岸と外周が固定され、全位相組合せで中央の通水部と同じ角文脈の全辺が接続することを確認しました。各形状は180ms×4コマのループで、16pxでも4枚が互いに異なります。素材管理での全コマ表示と自動再生、編集画面での再生を確認済みです。斜めの内角まで必要になった場合は47タイル方式などを別途検討し、16形状で全配置を保証したとは記録しません。

沼は [生成沼アニメーションr001](./overworld-swamp-animation-generated-r001.md) で静止画を含む3フレームが揃いました。`swamp` は生成補完r001のf0と画素一致し、`swamp_frame_01 / swamp_frame_02` の2枚を追加しました。32px/16px各3枚を独立candidateコレクションに登録しています。

```text
overworld_generated/swamp
overworld_generated/swamp_frame_01
overworld_generated/swamp_frame_02
```

新方式の沼は各300ms、3コマ900msでループします。土・草・外周を固定し、16pxでも3コマの差と3つの水たまりの動き、全9位相組合せの反復辺を確認しました。GIFと素材管理・編集画面の再生検証を保持しています。旧版の沼3枚を新方式の完成数に足さず、元の静止候補と旧AIPaint版も保持しています。

### 2.3 道の角、分岐、端

比較素材には縦、横、北東の角、十字の4形状があります。新しい `overworld-road-generated-r001` で、次の不足12形状を32px/16pxのcandidateとして制作しました。角のsuffixは道が出ていく方向を表します。

```text
overworld_generated/path_isolated    mask 00

overworld_generated/path_end_n       mask 01
overworld_generated/path_end_e       mask 02
overworld_generated/path_end_s       mask 04
overworld_generated/path_end_w       mask 08

overworld_generated/path_corner_se   mask 06
overworld_generated/path_corner_nw   mask 09
overworld_generated/path_corner_sw   mask 12

overworld_generated/path_t_nes       mask 07
overworld_generated/path_t_new       mask 11
overworld_generated/path_t_nsw       mask 13
overworld_generated/path_t_esw       mask 14
```

```text
比較候補にある4形状
path_corner_ne   mask 03
path_vertical    mask 05
path_horizontal  mask 10
path_cross       mask 15
```

比較版4形状は道幅と中心位置が揃っていなかったため、元画像を保持し、新セットに接続調整版を収録しました。孤立路・北端・北東南T字の原画を3枚生成し、比較版4形状とともに縮小・減色・接続補正・回転を行っています。16枚の独立生成ではありません。

道路16形状を各寸法の4近傍autotileに登録し、画像上の出口方向と、向かい合う出口の有無が一致する組合せの全辺を検査しました。全16形状を含む配置と、素材管理でのPNG画素一致・編集画面への受渡しも確認済みです。草地1枚は表示補助の再利用です。比較版4枚との混在接続は保証せず、新セットを一組として扱います。橋端部と道の接続は [生成橋端部r001](./overworld-bridge-generated-r001.md) で直線岸・静止f0のcandidateを制作済みです。

### 2.4 橋の中間部と端部

比較候補には横橋、生成補完r001には縦橋中間部があり、旧overworldには横橋と縦橋があります。生成橋端部r001で端部4方向を揃えました。32px/16pxの各14枚は新規端部4枚、横橋の接続調整版1枚、既存配置補助9枚です。比較版16px横橋の左右辺にあった1箇所の差は、今回の32px派生8画素を調整して解消しました。元の比較版は保持しています。

```text
overworld_generated/bridge_horizontal    比較候補あり・原版保持
overworld_generated/bridge_horizontal_connected  生成橋端部r001・連続配置用派生
overworld_generated/bridge_vertical      生成補完r001 candidateあり・中間部

overworld_generated/bridge_end_w         西岸端・生成橋端部r001 candidate済
overworld_generated/bridge_end_e         東岸端・生成橋端部r001 candidate済
overworld_generated/bridge_end_n         北岸端・生成橋端部r001 candidate済
overworld_generated/bridge_end_s         南岸端・生成橋端部r001 candidate済
```

中間部2方向と端部4方向の基本枠はcandidateで揃いました。道路16形状の対応出口、直線岸、川幅3/5/7マス（両岸を含む）の縦横配置を検証済みです。1マス幅の川を独立した橋チップで渡す構成にする場合は、両岸を同時に表す次の2種も追加候補です。

```text
overworld_generated/bridge_single_horizontal
overworld_generated/bridge_single_vertical
```

今回の候補は生成水際の岸厚8px/32px原稿、生成道路の接続幅、各既存橋の幅に合わせています。直線岸・静止f0以外の角の岸、1マス橋は後続なので、橋の最終PNG総数は固定しません。橋の上下を水面アニメーションにする場合は、橋が静止したまま水だけが動く構成を決めてからフレーム数を算出します。

### 2.5 地形どうしの境界

比較版の `grass_a / grass_b / dirt / water` は、地面本体の候補です。草／土の境界14形状は [生成草／土境界r001](./overworld-grass-dirt-generated-r001.md) でcandidate制作済みです。各17枚は境界14枚・接続調整した全面土1枚・既存草地A/Bの2枚で、32px原稿と16px派生を独立2コレクションに登録しました。草／砂漠境界14形状を生成 → ドット化で制作しました。32px・16px各17枚は境界14枚、全面砂漠の接続調整1枚、既存草地A/Bの2枚です。四隅指定の手動配置用candidateとして独立2コレクションを追加し、この時点で素材管理は22コレクションでした。草／沼の静止境界14形状を生成 → ドット化で制作しました。各寸法17枚は境界14枚、全面沼の接続調整1枚、既存草地A/Bの2枚です。32px原稿・16px派生を独立2コレクションへ登録し、この時点で素材管理は24コレクションでした。詳細は [生成草／沼静止境界r001](./overworld-grass-swamp-generated-r001.md) を参照します。草／沼の境界14形状と接続用全面沼を300ms×3コマへ展開しました。各寸法47枚は、境界の追加28枚、既存沼位相の接続調整2枚、静止f0・草地の再利用17枚です。32px原稿・16px派生の独立2コレクションを追加し、この時点で素材管理は26コレクションでした。詳細は [生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md) を参照します。町・城・洞窟の入口候補を整理しました。町は3棟の新規生成、城は比較版の草地外周だけ調整、洞窟は比較版を再利用しています。32px・16px各6枚は入口3枚・草地A/B・比較用の民家です。独立2コレクションを加え、この時点で素材管理は28コレクションでした。生成フィールド統合時点で30コレクションでした。町の最低部材追加時点で32コレクションとなり、室内追加時点で34コレクションとなり、城内追加時点で36コレクションとなり、ダンジョン追加時点で38コレクションとなり、主人公追加時点で40コレクションとなり、村人追加時点で42コレクションとなり、兵士追加時点で44コレクションとなり、商人追加時点で46コレクションとなり、僧侶追加時点で48コレクションとなり、[物体r001](./objects-generated-r001.md) 追加時点では50コレクションでした。その後、5地域の最小構成・補足配置と動作・地形差分を検証し、城内壁差分追加時点で74コレクションとなり、今回の室内間仕切り追加後は76コレクションです。

```text
overworld_generated/transition_grass_dirt    candidate制作済み（境界14、全面2状態、草地B補助）
overworld_generated/transition_grass_desert  candidate制作済み（境界14、全面2状態、草地B補助）
overworld_generated/transition_grass_swamp   静止candidate制作済み（境界14、全面2状態、草地B補助）
overworld_generated/transition_grass_swamp_f1_f2  candidate制作済み（境界14×追加2位相、全面沼2位相は既存から接続調整）
overworld_generated/transition_grass_water   水際セットとしてcandidate制作済み
```

`transition_grass_water` は水際セットと同じ対象です。別に64枚を発注しません。草／土は四隅の材質をNW1・NE2・SE4・SW8で表すcorner-maskの16状態です。0が全面草、15が全面土、1〜14が境界です。共有する角の材質が一致する辺は全画素が接続します。対角mask5/10は土領域を分離し、中央の草を接続します。現行のN/E/S/W近傍を使うbitmask-4ブラシとは異なるため、autotilesは空で手動配置用です。自動cornerブラシの実装は後続とします。

草地A/Bは既存画素を保持しています。土は比較版の外周2pxだけを揃えた別候補 `dirt_connected` を使い、比較版自体は保持しました。両寸法で16状態の領域接続と、全対応辺・草地B混在・24×18配置の46,368回の画素照合を確認しました。16pxでは草地A/Bが同一画素になります。

[生成草／砂漠境界r001](./overworld-grass-desert-generated-r001.md)も四隅16状態です。全面砂漠32pxの外周16画素を調整し、16pxは既存砂漠と画素一致します。全対応辺・草地B混在・24×18配置の46,368画素を照合しました。明るい砂色と砂丘の筋で土と区別できます。統合済みの範囲は [生成フィールド統合r001](./overworld-integrated-generated-r001.md) を参照します。3種地形の交点と自動cornerブラシは未対応です。

草原と森、草原と山の境界は、森・山を独立した記号として置くか、連続した地形面としてつなぐかで必要部材が変わります。次を未確定項目として残し、一律に16枚ずつ必要とは数えません。

```text
overworld_generated/transition_grass_forest
overworld_generated/transition_grass_mountain
```

同種の3×3繰り返し、草原AとBの混在、異種の境界、角、道から橋への接続を、それぞれ配置サンプルで確認します。

## 3. P0: 町・室内・城内・ダンジョン

初回棚卸しでは4地域の部材セットが未制作でした。現在は町の最低18用途をcandidate制作済みです。室内13用途もcandidate制作済みです。城内12用途もcandidate制作済みです。ダンジョン9用途もcandidate制作済みです。4地域の最低52用途、最小人物・物体と配置検証が揃い、素材P0は最小candidateの表示範囲で確認済みです。gameplay設定と正式採用は別工程です。比較用の家・城・洞窟の入口記号は内部部材に数えません。

制作計画の最低項目は町18、室内13、城内12、ダンジョン9、合計52項目です。この52は素材の設計項目数です。壁・屋根の形状展開、共用素材、複数マスの家具、アニメーションによってPNG枚数が変わるため、未制作PNGの総枚数としては使いません。

### 3.1 町: 最低18項目（candidate制作済み）

[町の最低部材r001](./town-generated-r001.md) に全18用途の対応、各158PNG、壁・屋根の組み立て、扉2状態、水16ループ、4自動接続、町内配置と検証を保存しました。矩形建物の南向き正面を手動で組む範囲です。

```text
town/grass
town/dirt_road
town/stone_road
town/water
town/bridge
town/house_wall
town/house_roof
town/house_roof_edge
town/house_door_closed
town/house_door_open
town/fence
town/tree
town/flower
town/well
town/sign
town/shop_sign
town/inn_sign
town/healer_sign
```

道は必要な分岐・角・端の形状を、壁・屋根は建物の幅と高さを変えて組める辺・角・中央を揃えます。水を置く町では水際16状態が必要です。フィールドの水を共用する場合は、配色と縮尺を確認して参照先を明記します。

追加候補は次の6項目です。

```text
town/barrel
town/crate
town/lamp
town/bench
town/small_garden
town/stone_border
```

### 3.2 室内: 最低13項目（candidate制作済み）

[室内の最低部材r001](./interior-generated-r001.md) に各72枚、壁8形状×床2種、扉2状態×床2種、家具7用途と5室の配置、英日プロンプト・変換・検証を保存しました。

```text
interior/wood_floor
interior/stone_floor
interior/wall
interior/wall_edge
interior/counter
interior/shelf
interior/table
interior/chair
interior/bed
interior/fireplace
interior/door_closed
interior/door_open
interior/rug
```

今回の壁は北面と他の切断面で絵が異なる矩形用8形状です。現行の中心セルbitmask-4にそのまま割り当てず、配置規則を保存しました。後続バッチで同一床の間仕切り16状態と暖炉アニメーションをcandidate制作済みです。主人公・NPC歩行バッチで家具や扉・階段との実寸比較も実施済みです。旧外周の自動化、多方向扉、通過・遮蔽判定は別工程です。

追加候補は次の7項目です。

```text
interior/cupboard
interior/pot
interior/barrel
interior/crate
interior/bookshelf
interior/window
interior/plant
```

### 3.3 城内: 最低12項目

```text
castle/stone_floor
castle/stone_floor_variant
castle/wall
castle/wall_edge
castle/pillar
castle/door_closed
castle/door_open
castle/stairs_up
castle/stairs_down
castle/throne
castle/carpet
castle/railing
```

上記12用途は [城内r001](./castle-generated-r001.md) として32px・16px各72枚をcandidate制作済みです。壁16形状は4近傍autotileへ登録しました。床2種・扉2状態、柱1×2、玉座と上下階段2×2、横延長の手すり3×1、縦横延長の絨毯3×3を含みます。物体は床2種ごとに合成しています。壁四隅の床色目地、東西壁用の手動扉、床別組み立て、静止画の制約があります。通行・階段遷移・正式採用は後続です。

追加候補は次の5項目です。

```text
castle/brazier（透過1セルのbrazier-generated-r001としてcandidate制作済み）
castle/banner
castle/statue
castle/window
castle/bookshelf
```

### 3.4 ダンジョン: 最低9項目

```text
dungeon/dungeon_floor
dungeon/dungeon_floor_variant
dungeon/wall
dungeon/wall_edge
dungeon/door_closed
dungeon/door_open
dungeon/stairs_up
dungeon/stairs_down
dungeon/barrier
```

上記9用途は [ダンジョンr001](./dungeon-generated-r001.md) として各52枚をcandidate制作済みです。壁と結界は独立した4近傍16状態です。通路・部屋・T字・行き止まりの38×30配置を確認しました。床2種、東西壁用の手動扉、床別2×2階段を含みます。結界は静止画で、通行・ダメージ・遷移は未設定です。

追加候補は次の7項目です。

```text
dungeon/pit
dungeon/crack
dungeon/rubble
dungeon/pillar
dungeon/water_pool
dungeon/moss_floor
dungeon/bones
```

4地域の追加候補は合計25設計項目です。最低1マップずつのcandidate表示素材は制作済みで、追加25を必須の不足PNG数へ加算しません。城内篝火は既存brazierを共用済み。他の部材は棚・窓・柱・地形差分などの共用と追加設計を確認してから枚数を決めます。

## 4. P0: 主人公とNPC

### 4.1 主人公

主人公は [歩行r001](./hero-generated-r001.md) として4方向×2歩行フレーム、各寸法8枚をcandidate制作済みです。足元基準・透過・4ループ・5地域の実寸比較を確認しました。操作・衝突・正式採用は後続です。

```text
characters/hero_down_0
characters/hero_down_1
characters/hero_left_0
characters/hero_left_1
characters/hero_right_0
characters/hero_right_1
characters/hero_up_0
characters/hero_up_1
```

向きと足運び以外で体格、服、装備、顔、影の位置が変わらないようにします。画像生成 → ドット化では、各方向を同じキャラクターの連続原稿として作り、ドット化後の輪郭位置も揃えます。

### 4.2 移動するNPCの最小4系統

```text
characters/villager_{down,left,right,up}_{0,1}
characters/soldier_guard_{down,left,right,up}_{0,1}
characters/merchant_{down,left,right,up}_{0,1}
characters/priest_healer_{down,left,right,up}_{0,1}
```

1系統8フレームで、最小4系統は32フレームです。主人公と合わせた最小歩行枠は40フレームになります。村人は [村人歩行r001](./villager-generated-r001.md) としてvillager_maleを割り当て、各寸法8枚をcandidate制作済みです。兵士も [兵士歩行r001](./soldier-generated-r001.md) としてsoldier_guardの各寸法8枚をcandidate制作済みです。商人も [商人歩行r001](./merchant-generated-r001.md) としてmerchantの各寸法8枚をcandidate制作済みです。僧侶・治療役も [僧侶・治療役歩行r001](./priest-generated-r001.md) としてpriest_healerの各寸法8枚をcandidate制作済みです。最小NPC4役32枠と主人公8枠、各寸法40歩行枠が揃っています。全10コレクションのManifest・アニメーション・実PNG寸法を [充足検証](../assets/characters/priest-generated-r001/evidence/minimum-roster-validation.json) で確認しました。追加NPCの女性村人も[女性村人r001](./villager-female-generated-r001.md)として各寸法8枚をcandidate制作・検証済み。老人も[老人r001](./elder-generated-r001.md)として各寸法8枚をcandidate制作・検証済み。魔術師も[歩行r001](./mage-generated-r001.md)として各寸法8枚をcandidate制作済み。子供も[歩行r001](./child-generated-r001.md)として各寸法8枚をcandidate制作済み。9人物・各寸法72歩行枠、32/16px計144PNGになりました。特殊動作は別工程です。

`villager` は村人系の制作枠です。制作計画の `villager_male` または `villager_female` の最初の原稿を割り当てる場合、汎用村人をさらに別の必須素材として重複発注しません。

村人の別意匠や追加職種は、次の系統です。採用した系統ごとに同じ4方向×2フレームを用意します。

```text
characters/villager_male    candidate制作済み
characters/villager_female  candidate制作済み
characters/elder           candidate制作済み
characters/mage            4方向×2コマ・32px/16px各8枚 candidate制作済み
characters/child           4方向×2コマ・32px/16px各8枚 candidate制作済み
```

### 4.3 静止・特殊NPC

```text
characters/king
characters/princess
characters/innkeeper
characters/shopkeeper
characters/quest_npc
```

[10.58の制作範囲](./static-special-npc-scope-r001.md)で、専用原稿が必要なのは王・姫の2役、既存人物を使うのは宿屋主人・店主・汎用の依頼人の3役としました。王の正面1コマは[王の正面静止原稿](./king-generated-r001.md)として両寸法で制作済みです。[姫の正面静止原稿](./princess-generated-r001.md)も両寸法で制作済みです。共用3役は新作枚数に加えません。

10.61で[主人公の特殊動作の制作範囲](./hero-actions-scope-r001.md)を決めました。両足を接地した[主人公の待機4方向](./hero-idle-generated-r001.md)（計8PNG）は候補制作済みです。10.63で[主人公の道具使用4方向](./hero-item-use-generated-r001.md)（32px・16px各4枚）を候補登録しました。マップの被弾表示と敵側の命中演出は既存素材を共用します。以下は用途の一覧です。

```text
characters/hero_idle
characters/hero_attack
characters/hero_item_use
characters/hero_hurt
```

## 5. P0: マップ上の物体とイベント表示

[物体r001](./objects-generated-r001.md) で宝箱閉・開、転移マーカー、汎用イベント物体の新規4枠を各寸法でcandidate制作しました。最低12用途は [role-mapping.json](../assets/objects/objects-generated-r001/role-mapping.json) に対応付け済みです。町看板4用途・地域別扉2用途・階段2用途は再利用8用途であり、新作枚数へ含めません。各寸法20参照バリエーションについて、元Manifest・ID・PNG・寸法・背景の有無・1セルまたは2×2組立を記録しました。報酬・開封済み状態・転移先・イベント発火は未実装です。

```text
objects/chest_closed
objects/chest_open
objects/sign_generic
objects/door_closed
objects/door_open
objects/stairs_up
objects/stairs_down
objects/warp_marker
objects/shop_sign
objects/inn_sign
objects/healer_sign
objects/quest_object_generic
```

町の店舗看板や各地域のドア・階段と同じ絵を共用する場合、用途ごとの参照を明記し、同じPNGを別の未制作素材として二重集計しません。開閉する宝箱とドアは、最低でも閉・開の2状態を必要とします。開く途中のアニメーションは別枠です。

`npc` は人物素材を、`boss` は既存モンスター画像または専用マップ用記号を参照できます。モンスター40体をボス表示用として新規制作し直す必要はありません。`quest_flag` は状態データであり、全フラグに固有画像が必須という意味ではありません。

## 6. P1: 形状、動作、地形差分の追加

### 6.1 壁・道のオートタイル

```text
castle/wall_mask_{00..15}
dungeon/wall_mask_{00..15}
interior/wall_mask_{00..15}
town/road_mask_{00..15}
```

城内・ダンジョン・室内の壁は各16状態を基準にします。城内・ダンジョンの基本壁は16状態candidateで充足。町も土道・石道それぞれ16状態candidateを登録済みです。室内は壁面1+周囲8×床2種の17部材を手動配置用に保持し、同一床内の間仕切りを木床・石床別の4近傍16状態candidateとして追加しました。第3節の `wall / wall_edge` や `dirt_road / stone_road` の展開対象なので、別物として最低52項目へ単純加算しません。

[P1範囲確認r001](./p1-scope-r001.md)に全72Manifestの基準照合と対象PNGの実画素確認を保存しました。その後、[城内壁差分r001](./castle-wall-variation-generated-r001.md)を地域差分の拡張として制作し、[室内壁の方式確定](./interior-wall-scope-r001.md)を経て[間仕切り16状態r001](./interior-wall-autotile-generated-r001.md)を木床・石床別に制作しました。旧外周の自動化・厚壁・異rule接続は含みません。[P1最低条件の再確認](./p1-minimum-ui-scope-r001.md)で、各接続・配置制約を明示した最低candidate条件の充足を確認しました。

### 6.2 動く物体

```text
objects/brazier_f{0..3} candidate制作済み（各寸法4枚、150ms×4）
objects/torch_f{0..3} candidate制作済み（各寸法4枚、150ms×4）
interior/fireplace_f{0..3} candidate制作済み（床別2×2、150ms×4）
effects/warp_f{0..3} candidate制作済み（光のみ1セル、200ms×4）
```

篝火・たいまつ・暖炉は各3〜4フレーム、ワープは4〜8フレームが制作計画の範囲です。マップ用warpと戦闘・演出用warpを共用するなら、後のeffect一覧と重複発注しません。

松明は [torch-generated-r001](./torch-generated-r001.md) で各4枚を制作・検証済みです。暖炉も [fireplace-generated-r001](./fireplace-generated-r001.md) で床別2×2・4コマを検証済みです。篝火も [brazier-generated-r001](./brazier-generated-r001.md) で各4コマを検証済みです。ワープ光も [warp-generated-r001](./warp-generated-r001.md) で各4コマ・800msループを制作・検証済みです。8コマ拡張や別の戦闘演出は今回の範囲外です。

### 6.3 同じ地形の見た目違い

制作計画の数は基本画像を含む総数です。新方式の比較候補をそのまま採用する場合の目安を記します。

```text
grass              目標3〜5種 / 各4ID（32px4種類・16px3種類） / 最低3種類達成・追加任意
forest             目標2〜4種 / 各2種類 / 最低2種類達成・追加任意
desert             目標2〜3種 / 各2種類 / 最低2種類達成・追加任意
mountain           目標3〜5種 / 各3種類 / 最低3種類達成・追加任意
stone_floor        目標2〜4種 / 各3種類（城内2相互接続・室内1別系統） / 最低数達成
wood_floor         目標2〜3種 / 各2種類（既存室内+節/木目差分） / 最低数達成
dungeon_floor      目標3〜5種 / 各3種類（既存2種+割れ目/摩耗差分、相互接続） / 最低数達成
wall_damage        ダンジョン・城内それぞれ16形状×2寸法 / candidate制作済み / 町・室内は別設計
wall_moss          ダンジョン・城内それぞれ16形状×2寸法 / candidate制作済み / 町・室内は別設計
```

[床棚卸しr001](./floor-inventory-r001.md) で基本床12PNGの実画素を確認しました。同じ原画からの別切出し・色調整でも完成画素が異なる城内床2種は数え、家具・階段等との合成チップは床の種類数に加算しません。石床3種すべてが同じ部屋で継ぎ目なく混在できるという意味ではありません。

単独の `tree` を森林地形の差分1種として、`rock` を山地形の差分1種として自動計上しません。壁の損傷・苔は全16形状へ展開するか、上に重ねる素材にするかで必要数が変わります。[壁棚卸しr001](./wall-inventory-r001.md)で基本壁116PNGと窓付き壁6PNGを検証しました。棚卸し時点の町9部材・室内17部材は手動配置で、当時の全16状態の壁autotileは城内・ダンジョンでした。その後、室内は同一床用の間仕切りを木床・石床各16状態で追加しました。[ダンジョン壁差分r001](./dungeon-wall-variation-generated-r001.md)で共通中央だけを変更した損傷・苔を各16形状へ合成しました。基本・損傷・苔は各rule内だけ自動接続し、異なるruleは対応maskの手動配置です。[城内壁差分r001](./castle-wall-variation-generated-r001.md)も共通中央のみを変更し、損傷・苔を各16形状制作済みです。室内間仕切りの基本16状態は制作済みです。町・室内の差分、窓/扉合成は別工程です。P1最低candidate条件は制約付きで充足していますが、任意拡張・正式採用・ゲーム適用の完了とは区別します。

## 7. P2: UI素材

UI最低5項目は[UI最低5用途r001](./ui-basic-generated-r001.md)でcandidate制作・検証済みです。枠9部材＋記号4枚、各13枚/32px・16pxの計26PNG、独立2コレクションです。

```text
ui/window_frame_9slice
ui/cursor
ui/menu_arrow_up
ui/menu_arrow_down
ui/selection_marker
```

`window_frame_9slice` は9領域を持つウィンドウ枠1系統で、初回は9枚の分割PNGとして保存済みです。右cursor・上矢印・下矢印・中空マーカーも制作済みです。原画は枠/右cursor/上矢印/マーカーの4題材、下矢印は反転派生です。現行エディタのCSS/Canvas選択表示は置換しません。点滅やゲームUIへの適用は後続です。

追加の状態アイコン6用途は[10.48の制作記録](./ui-status-icons-generated-r001.md)でcandidate制作・検証済みです。32px原稿/16px派生・各6枚・計12PNG、共通16色・余白4/2px・原画6点を保持。全12保存/編集書出し・96合成一致を確認しました。既存UI最低5用途の不足として再計上しません。

```text
ui/status_poison
ui/status_sleep
ui/status_silence
ui/status_curse
ui/status_buff
ui/status_debuff
```

道具・武器・防具アイコンは、実際の品目一覧と表示方式を決めてから必要数を算出します。[10.49のコード確認](./content-inventory-r001.md)では宝箱item_id・扉magic_key・shop_idの参照を確認しましたが、全品目表とicon対応は未確定です。総数は記入せず、固定100件制限は解消済みです。静止・特殊NPCの共用/専用範囲は[10.58](./static-special-npc-scope-r001.md)で確認しました。

## 8. P2: 戦闘背景とエフェクト

### 8.1 戦闘背景

[初回3題材r001](./battle-background-basic-generated-r001.md)と[残り4題材r001](./battle-background-remaining-generated-r001.md)で、最低7題材をcandidate制作・検証しました。640×480原稿/320×240派生、計14PNG。各バッチ共通32色・全面不透明で、初回3題材を再減色していません。旧設計色帯fixtureは素材数へ加算しません。

| 題材 | 状態 | バッチ |
|---|---|---|
| field | candidate制作・検証済み | basic-generated-r001 |
| forest | candidate制作・検証済み | basic-generated-r001 |
| cave_dungeon | candidate制作・検証済み | basic-generated-r001 |
| desert | candidate制作・検証済み | remaining-generated-r001 |
| mountain | candidate制作・検証済み | remaining-generated-r001 |
| swamp | candidate制作・検証済み | remaining-generated-r001 |
| castle_interior | candidate制作・検証済み | remaining-generated-r001 |

初回3題材の240配置/UI有無480描画に続き、今回4題材の320配置/UI有無640描画、全8PNG保存・編集書出しを検証しました。モンスター本体と背景は別計上です。7題材の比較画像を保存し、中央の人物領域・接地帯・下部UIの配置を保持。沼の敵の足元は乾いた平地です。遭遇地域との紐付け・戦闘処理・正式採用は未実施です。

### 8.2 エフェクト

[戦闘effect初回3用途r001](./battle-effect-basic-generated-r001.md)で打撃・炎・回復を各4コマ・64px/32px、計24PNGのcandidateへ制作しました。共通15色・二値透過、時間400/480/640ms、非ループ。[属性3用途r001](./battle-effect-elements-generated-r001.md)で氷・雷・毒も各4コマ・64px/32pxのcandidate制作済みです。[強化・弱化r001](./battle-effect-status-generated-r001.md)も各4コマ・64px/32px、計16PNGをcandidate制作済みです。10.45で[全身ワープ・レベルアップの範囲](./battle-effect-fullbody-scope-r001.md)も検証済みです。10.46で[全身ワープ・レベルアップ](./battle-effect-fullbody-generated-r001.md)各6コマ・160px/80px・計24PNGもcandidate制作済みです。

| 用途 | 現状 |
|---|---|
| physical_hit | 初回r001 candidate制作・検証済み。slashは追加用途として別 |
| fire | 初回r001 candidate制作・検証済み |
| ice | 10.42 candidate制作済み、各4コマ・64px/32px |
| lightning | 10.42 candidate制作済み、各4コマ・64px/32px |
| heal | 初回r001 candidate制作・検証済み |
| poison | 10.42 candidate制作済み、各4コマ・64px/32px |
| buff | candidate制作済み、各4コマ・64/32px、可視下端基準で上昇・640ms |
| debuff | candidate制作済み、各4コマ・64/32px、中心基準で下降・480ms |
| warp | 全身用candidate制作済み、各6コマ160/80px・720ms。map光4コマ・800msループと別マーカーは保持 |
| level_up | candidate制作済み、各6コマ160/80px・840ms、全身周囲の星が上昇 |

戦闘最低10用途が全てcandidate制作・検証済みです。4バッチ・8collection・計88PNGで、map光は別計上です。通常は3〜6フレームの小セット、warpは4〜8フレームを基準とし、同じ足元の光を使う場合は既存warpを共用します。打撃と斬撃を両方作る場合は用途数を増やしたことを台帳に記録します。素材管理/編集画面の非ループ終端保持、専用previewの消去/反復、ゲームの発火・状態処理は別の責務です。

## 9. P3: 任意の仕上げ

以下は任意の仕上げです。松明以外は未制作で、P0/P1の完成前に必須化しません。

```text
effects/weather_rain
effects/weather_snow
effects/weather_fog
effects/screen_vignette
effects/water_reflection
objects/animated_flag
objects/animated_torch  第6節と共用、candidate制作済み
objects/special_quest_object
battle/boss_arena_decoration
illustration/opening_key_visual
illustration/ending_key_visual
characters/portrait_dialogue
```

`animated_torch` は第6節のたいまつと同じ用途であれば共用します。人物の立ち絵・表情は登場人数と演出に依存するため、全員分の必要枚数は未確定です。

## 10. 次に制作する順番と完了の記録

1. フィールドの最低地形、水際16形状×4コマ、道路16形状、直線岸の橋端部、沼3コマ、草／土・砂漠・沼の境界、入口3種と統合candidateは制作済みです。
2. 町・室内・城内・ダンジョンの最低52用途、主人公8枠とNPC最小4役32枠、物体12用途はcandidate制作済みです。5地域の最小構成・補足配置も表示検証済みです。
3. P1の地形・床7系統の最低数、水・沼・松明・暖炉・篝火・ワープの必要フレームはcandidateで充足しています。室内間仕切りも木床・石床各16状態candidateを制作済みです。
4. ダンジョン・城内の壁損傷・苔はそれぞれ各16形状を制作済みです。室内間仕切りの各寸法56枚（新規32・再利用24）も制作・表示検証済みです。町・室内の差分と窓/扉合成は別設計で進めます。
5. P1最低candidate条件を接続・配置制約付きで充足と判定しました。P2 UI最低5用途（各13枚）はcandidate制作済みです。戦闘背景7題材もcandidate制作・検証済みです。制作計画10.40で範囲を検証し、10.41で打撃・炎・回復を各4コマcandidate制作済みです。10.42で氷・雷・毒も制作・検証済みです。10.43で範囲を確認し、10.44で強化・弱化もcandidate制作・検証済みです。10.45で全身ワープ・レベルアップの被覆・配置・再生も検証済みです。10.46で全身ワープ・レベルアップもcandidate制作し、最低戦闘10用途が揃いました。10.47の範囲確認に続き10.48で追加状態アイコン6用途もcandidate制作済みです。10.49で92コレクション・残課題・品目参照を再照合し、女性村人を次に選定しました。10.50で女性村人4方向×2コマ・32/16px計16PNGをcandidate制作済み。10.51で老人elderの範囲を定義し、10.52で32/16px計16PNGをcandidate制作・検証済み。10.53で魔術師mageの外形・持物なし・寸法・歩行条件を定義済み。10.54で魔術師16PNGを制作・登録しました。10.55で子供の範囲を定義し、10.56で16PNGを制作・登録しました。10.57で固定100件制限を解除し、検索とページ切替を追加しました。10.58で専用2役・共用3役を定義し、10.59で王の2寸法を候補登録しました。[姫の正面静止原稿](./princess-generated-r001.md)も候補登録しました。マップ用warpは小さな足元光として保持し、新規全身ワープと別計上します。実際の転移・消失処理は未実装です。任意の仕上げを必須素材に混ぜません。

画像ファイルが存在したら制作済み候補として記録します。実用セットの完了は、原稿と変換条件が追跡でき、必要な形状・フレームが揃い、ManifestとAtlasが検証を通り、原寸または整数倍の配置で読めることを確認した段階で記録します。正式採用と旧素材の差し替えは、対象キーと実際の参照変更を別に記録します。

この一覧から、未制作PNGの全体総数は確定しません。確定しているのは、旧フィールド86枚、比較16題材×2方式×2解像度、生成補完4題材×2解像度、生成水際16形状×4フレーム×2解像度（静止版f0は再利用）、生成道路16形状×2解像度（新規形状枠12と接続調整版4）、生成橋端部4方向×2解像度と横橋接続調整派生、生成沼3フレーム×2解像度（f0再利用・追加2フレーム）、生成草／土境界14形状×2解像度と全面土接続調整派生、生成草／砂漠境界14形状×2解像度と全面砂漠接続調整派生、生成草／沼静止境界14形状×2解像度と全面沼接続調整派生、草／沼境界追加28フレーム×2解像度と全面沼追加位相の接続調整派生、入口3種×2解像度（町は新規・城は外周調整・洞窟は再利用）、4地域最低52項目と追加候補25項目、最小歩行40フレームなどです。地形の形状展開、共有物体、複数マス部材、追加NPCによる重複や増分を確定してから、次の制作バッチごとに実枚数を算出します。

## 11. 棚卸しの根拠

1. [旧フィールドManifest](../assets/tilesets/overworld/manifest.json)、[制作状態](../assets/tilesets/overworld/production.json)、[86枚の制作記録](./overworld-tileset-r001.md)。
2. [今回の制作方式比較](./map-chip-method-comparison.md)と `assets/tilesets/method-comparison-r001/` 直下の4セットのManifest。
3. [既存モンスターManifest](../assets/monsters/manifest.json)、[高精細Manifest](../assets/monsters/rendered/manifest.json)。
4. [素材制作計画](./asset-production-plan.md)の地域、キャラクター、物体、UI、背景、エフェクトの各項目。
5. 初回棚卸しの基準masterのGit treeでは、`assets/tilesets/town/`、`interior/`、`castle/`、`dungeon/`、`assets/characters/`、`assets/objects/`、`assets/ui/`、`assets/effects/`、`assets/battle/backgrounds/` に素材ファイルがないことを確認しました。比較セットの別保存を、これらの地域別セットの完成としては扱っていません。

6. [生成補完r001の制作・検証記録](./overworld-generated-r001.md)と、32px/16pxのManifest、原画・変換記録・画素/ブラウザ検証。

7. [生成水際r001の制作・検証記録](./overworld-shoreline-generated-r001.md)。静止f0の16形状と岸マスクを保持します。

8. [生成水際アニメーションr001の制作・検証記録](./overworld-shoreline-animation-generated-r001.md)。追加48枠を制作し、水系64枠が候補として揃いました。4近傍のアニメーション完成と斜め内角の対応を混同しません。

9. [生成道路r001の制作・検証記録](./overworld-road-generated-r001.md)。不足12形状と比較版4形状の接続調整版を合わせ、道路16形状が候補として揃いました。

追加根拠: [生成橋端部r001 制作・検証記録](./overworld-bridge-generated-r001.md)（4方向、道路・橋・直線岸接続、川幅3/5/7マス）。

追加根拠: [生成沼アニメーションr001 制作・検証記録](./overworld-swamp-animation-generated-r001.md)（追加2フレーム、f0固定、900msループ、全位相の反復接続）。

追加根拠: [生成草／土境界r001 制作・検証記録](./overworld-grass-dirt-generated-r001.md)（四隅16状態、境界14形状、手動配置、全対応辺の接続）。

追加根拠: [生成草／砂漠境界r001](./overworld-grass-desert-generated-r001.md)（四隅16状態、境界14形状、土との判別、全面砂漠の接続調整）。

追加根拠: [生成草／沼静止境界r001](./overworld-grass-swamp-generated-r001.md)（静止14形状、全対応辺46,368画素、草・土・水面との判別、全面沼外周の接続調整、水面・固定マスク）。追加位相f1/f2と境界ループは [生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md) で制作済みです。

追加根拠: [生成フィールド統合r001](./overworld-integrated-generated-r001.md)（各172枚、出典ID対応、31アニメーション、2自動接続、静止橋と隣接水全位相、2,112,384画素の接続検査）。

追加根拠: [町の最低部材r001](./town-generated-r001.md)（18用途、各158枚、原画14枚と英日プロンプト、部材合成、建物・扉状態・道路・柵・水位相の接続、実画面検証）。標準名 `town/` の有無と、独立candidate `town-generated-r001/` の制作状況を区別します。

追加根拠: [追加状態アイコン6用途r001](./ui-status-icons-generated-r001.md)（原画6点、32/16px計12PNG、catalog92件、96合成・全保存/編集書出し検証）。

追加根拠: [素材の再棚卸しr001](./content-inventory-r001.md)（92collection・2,441画像参照・歩行80PNG、当時の次バッチは女性村人16PNG、品目一覧と地域追加数は未確定）。
