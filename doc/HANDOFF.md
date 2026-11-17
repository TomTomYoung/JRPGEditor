# DQ1Editor 作業引継ぎ

最終更新: 2026-11-17 (JST)
対象: `master`

この文書を、別セッション・別担当・Codexへ作業を引き継ぐ際の最初の入口とします。

[全体進捗](./project-status.md)に、素材の到達点・エディターの残作業・次工程・最新CIをまとめました。素材の棚卸し対象はPR #106反映後のmaster `5f7302012699e4f51f505520f52aa70ccc774173` です。

過去の子供制作基準はPR [#104](https://github.com/TomTomYoung/DQ1Editor/pull/104) 反映後のmaster `cbd9fe3200389ce2084f9be6d06557286cf6da8c` です。子供制作のCIと反映状況は[PR #105](https://github.com/TomTomYoung/DQ1Editor/pull/105) と[子供制作記録](./child-generated-r001.md)を参照してください。

[子供NPCの4方向歩行r001](./child-generated-r001.md)を制作しました。栗色の短髪、錆橙の上着、短い手足、帽子・持物なし。32px原稿8枚と完成32pxからの16px派生8枚、計16PNGのcandidateです。原画1版・英日プロンプト・変換と全補正を保存し、既存98件を保持して素材管理100件になりました。素材管理の固定100件制限は[10.57](./asset-library-capacity.md)で解消しました。セット検索・種類絞り込み・25件ずつのページ切り替えを追加し、選択したセットだけを読み込む方式と既存ID・個人メモを保持しています。王・姫、主人公の待機・道具使用の両寸法を含む現行登録は108件です。[10.58の範囲確認](./static-special-npc-scope-r001.md)では王・姫を専用、残り3役を既存原稿の共用としました。[王の正面静止原稿](./king-generated-r001.md)を10.59で候補登録しました。[姫の正面静止原稿](./princess-generated-r001.md)も10.60で候補登録しました。

詳細進捗:

```text
doc/progress.md
```

素材制作正本:

```text
doc/asset-production-plan.md
```

素材工程10.61で[主人公の特殊動作の制作範囲](./hero-actions-scope-r001.md)を決定しました。10.62で[主人公の待機4方向](./hero-idle-generated-r001.md)（32px・16px各4枚）を候補登録しました。10.63で[主人公の道具使用4方向](./hero-item-use-generated-r001.md)（32px・16px各4枚）を候補登録しました。

---

## 地図の道具を固定表示（2026-11-18）

地図欄を下へスクロールすると「絵を塗る」などの道具が欄の上に隠れていました。道具一式を地図のスクロール領域から外し、ページ全体をスクロールする狭い画面では上端へ固定します。ブラウザ試験では1440/1051/390幅でスクロールした後、道具が画面内に収まり、実際の画面座標でクリックできることを検証します。locatorの自動スクロールでこの不具合を見逃さないようにしています。

## 初期状態で塗れない不具合の修正（2026-11-18）

標準素材が未読込で選択IDが -1 のまま塗り道具だけ使えていたため、`index.html` 初期表示時に標準素材を自動で読み込むようにしました。自動読込・再試行は編集中の地図を置き換えません。見本の地図を開く操作だけが地図も読み込みます。素材未準備時は塗り・矩形・自動接続を無効にし、状態と再試行を表示します。古い自動読込が後から返っても、ユーザーが開いた素材や地図を上書きしません。

素材一覧を左欄の先頭、道具を地図の直上へ移動しました。縮小表示された素材一覧のクリック座標を補正し、画像外の空白を選べなくしました。新規ブラウザ試験は、見本を開かない起動からの実描画・矩形塗り・保存、素材読込失敗後の編集保持と再試行、標準素材の遅延応答と自分の画像の競合を確認します。

## 初心者向けUI（2026-11-17）

ユーザー指示により、機能追加より先に「何ができ、何を使うと何が変わるか」を明確にしました。利用者向け説明は [はじめに](../start.html) が入口です。

目的別の共通ナビゲーション、各画面の手順と保存範囲、地図の設定項目と画像加工用語の日本語化、部品読込の配置変更、詳細操作の折りたたみを追加しました。ファイル形式・既存のデータ互換性は維持します。

地図画面は「マスを選ぶ」を初期状態にしました。マウス移動だけで対象マスが切り替わる挙動を修正し、フォームに数字を入力しても道具が切り替わらないようにしました。矩形ドラッグの終点更新は維持します。道具と選択マスの設定を各欄の先頭へ移動し、マスを選んでいない間は設定を操作できなくしました。地図を読み替えた後に古いマスへ反映する問題も防ぎます。

仕掛け11種類に、入力項目と保存される設定の説明を付けました。進行状態を無効（false）で保存したマスを再選択すると有効（true）が表示される不具合も修正しています。

画像側の地図／セルの編集用JSONは、従来のテキスト欄への出力に加えてファイルもダウンロードします。1枚画像のJSONは従来どおり欄への出力なので、その違いを説明しています。

ブラウザ検証は `test/beginner-ui-browser.py`。目的別リンク、マス選択、通行・階段の設定と保存／再読込、矩形塗り、数字入力、画像モードへの直行、地図編集用JSONダウンロード、部品ZIP、1440/390表示、無効にした進行状態の再選択・再保存を確認します。既存の素材ブラウザ試験は詳細操作を開いてから実行し、新しい試験が初期の折りたたみ状態を確認します。

ゲームの試遊、会話文・商品表・戦闘データの作成、複数画面の編集データの自動共有は今回追加していません。実装済みとして説明しないでください。

検証: [PR #121](https://github.com/TomTomYoung/DQ1Editor/pull/121)。機能変更head `c39bd0c9119475ea79039044c6ea2581833cd454` の [Actions](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44107310888) でNode187件、初心者操作7件、素材編集46件、画像保存復元14件が成功しました。後続差分は部品未読込時の案内文の表示幅とこの記録です。最終headの再検証と画面キャプチャはPRのChecksから参照できます。

---

## 素材制作方式の原則

2026-10-04のユーザー指示により、今後の主な制作方式は「画像生成 → ドット化」です。生成原画を対象寸法へ縮小・減色して仕上げ、必要な画素修正や接続調整にはAIPaintも使います。

対象にはmap chip、character、NPC、object、UI icon、effect、monsterの新規素材と差し替え素材を含みます。

生成原画、英語プロンプトと日本語訳、切り出し・縮小・減色設定、パレット、変換スクリプト、個別PNG、Manifest/Atlas、検証結果を保持します。AIPaintで作成・修正した場合はcommit SHA、編集原稿、描画ジョブも残します。

今回の比較で作成した生成版とAIPaint直接作画版は両方保持します。保存先は `assets/tilesets/method-comparison-r001/` です。32px原稿と同じ方法で縮小した16px派生を区別します。方式の選択は素材個別の正式採用や既存マップの切替とは別で、比較バッチはcandidateです。

比較・再制作手順は [map-chip-method-comparison.md](./map-chip-method-comparison.md)、現在の不足は [asset-missing-list.md](./asset-missing-list.md) を参照します。旧AIPaint r001の86枚を未制作として数え直しません。

---

## 1. 現在の状態

code上は3トラックです。

```text
Track A: unified editor
Track B: monster asset pipeline
Track C: tileset / map chip / atlas editor
```

現在はmonster素材が一区切りついたため、code trackとは別に **content-production素材制作フェーズ** を進められます。

---

## 2. Track A — unified editor

現在地:

```text
forward adapter
  ↓
unified v2
  ↓
export / preview / migration plan
  ↓
gameplay actual apply   完了
  ↓
visual actual apply     完了
  ↓
visual map/cell JSON v2 non-destructive round-trip   実装済み
unified import/export UX整理   実装済み
```

[マップ／セルの編集用JSON保存](./visual-document-v2.md)を実装しました。v1入力、CELLレイヤーの型・順序・属性・元画素・現在レイヤーを扱い、復元前にPNGを検査します。[統合JSONの編集と再書き出し](./unified-editor-design.md#統合jsonの編集と再書き出し)を実装しました。旧形式入力とファイル切替のブラウザ試験を追加しました。旧画像JSONの平坦配列・二次元配列・空セルを同じように読み込めます。透明セルを除外する切り出しも実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠への移動・複製・空白追加も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。次は選択タイルの整列・均等配置です。

重要:

- gameplayとvisualを互いから推測しない
- import previewだけではstate変更しない
- Applyはatomic
- TOOL / Undo / selection等のruntime-only stateをvisual map/cell永続化へ混ぜない

---

## 3. Track B — monster asset pipeline

production roster:

```text
40体
```

正式pixel-art:

```text
approved            40 / 40
rejected             0
current revision    r001 × 40
r002+                 0
large/640            40 / 40
```

高精細rendered:

```text
rendered high-detail 40 / 40  完了
```

正本:

```text
assets/monsters/manifest.json
assets/monsters/rendered/manifest.json
doc/monster-rendered-640.md
```

asset層:

```text
generated/<batch>/<id>.png
  = working source

approved/<id>.png
  = current accepted pixel-art

revisions/rNNN/<id>.png
  = immutable accepted snapshot

large/640/<id>.png
  = approved pixel-artからの決定的640派生

rendered/640/<id>.png
  = approved spriteをidentity referenceに最初から高精細生成した別系統
```

重要:

- `large/640` と `rendered/640` を混同しない
- rendered差し替えはapproved revision昇格ではない
- r002+へ進めるのはユーザーがpixel-art新版を明示採用した時だけ
- roster未割当extrasをproduction IDへ勝手に割り当てない

extras:

```text
ember_imp_variant.png
plague_moth_shaman.png
```

最終rendered manifest更新commit:

```text
55e775af4a2255c6dac0c7b9dc2c7b6d31b23eef
```

Node tests workflow run #139 (`34226508045`) success。

---

## 4. Track C — tileset / map chip / atlas editor

C0〜C7主要機能は実装済みです。

実装済み:

```text
model / validation / legacy adapter
slicer / deterministic packing / atlas core
tileset.html UI
chip pixel editor
manifest consumer
compact / bundle
animation
explicit bitmask-4 autotile
```

空白追加・複製・画像の切り出しは、Manifestに記録した最終発行IDの続きから採番します。削除は明示選択された全マップで参照が0件のときだけ可能です。アトラスではドラッグ移動、寸法変更、行・列の追加に対応しました。 [完全に透明なセルの除外](./tileset-atlas-editor-spec.md#透明セルの除外)も切り出し時に選べます。 [隣接タイルの継ぎ目プレビュー](./tileset-atlas-editor-spec.md#隣接タイルの継ぎ目プレビュー)では周囲8方向を指定できます。 [アトラスの空き枠](./tileset-atlas-editor-spec.md#アトラスの空き枠)を選んだ配置にも対応しました。 [複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)ではドラッグ・移動量指定・空き枠への配置を使えます。 [タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)に旧Manifest移行時の制約、検査対象の範囲、失敗時の扱いをまとめました。

透明セルを除外する切り出しを実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠操作も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。次は選択タイルの整列・均等配置です。

C0〜C7を作り直しません。

仕様正本:

```text
doc/tileset-atlas-editor-spec.md
```

---

## 5. content-production — 現在の推奨作業

monster40体と旧フィールド16px素材86枚は制作済みです。フィールドはcandidateとしてデフォルトマップから利用でき、素材管理UIもあります。現在は5地域の最低部材、人物9種、UI基本5用途・状態6用途、戦闘背景7題材、戦闘エフェクト10用途をcandidate制作済みです。静止・特殊NPCの共用/専用範囲は[10.58](./static-special-npc-scope-r001.md)で決まり、10.59で[王の正面静止原稿](./king-generated-r001.md)を候補登録しました。[姫の正面静止原稿](./princess-generated-r001.md)も候補登録しました。

正本:

```text
doc/asset-production-plan.md
```

直近の完了:

[室内の最低部材r001](./interior-generated-r001.md): 原画12枚、13用途、32px/16px各72枚。矩形室内5室、床別家具組み立て、北壁の扉2状態を検証しました。暖炉は静止画、animations/autotilesは0です。

```text
overworld-generated-r001: desert / swamp / bridge_vertical / barrier（PR #43 merged）
32px原稿4枚 + 16px派生4枚、独立2コレクション、candidate
overworld-shoreline-generated-r001: 水際15形状 + 全面水1形状の静止f0（PR #44 merged）
32px/16pxの2コレクション、4近傍autotile各1定義、animations 0件
各コレクションの表示17枚 = 新規水系16枚 + 既存草地の表示補助1枚
overworld-shoreline-animation-generated-r001: f1〜f3の48枠を追加し、16形状×4フレームが揃った（PR #45 merged）
32px/16pxの独立2コレクション、各65枚 = 水系64枚 + 既存草地1枚
各16アニメーション、180ms×4、candidate、f0と岸は静止版から維持
overworld-road-generated-r001: 不足12形状 + 比較版4形状の接続調整版 = 道路16形状（PR #46 merged）
32px/16pxの独立2コレクション、各17枚 = 道路16枚 + 既存草地1枚
各4近傍autotile 1定義、candidate、比較版4形状は元のまま保持
overworld-bridge-generated-r001: 橋端部N/E/S/Wの4方向、直線岸と道への静止f0接続（PR #47 merged）
32px/16pxの独立2コレクション、各14枚 = 新規端部4 + 横橋接続調整1 + 既存補助9
原画2枚から反転派生、川幅3/5/7マス、animations/autotiles 0、candidate
overworld-swamp-animation-generated-r001: 沼f1/f2を追加、f0を含む3フレーム（PR #48 merged）
32px/16pxの独立2コレクション、各3枚 = f0再利用1 + 追加2、candidate
各300msの900msループ、animations 1・autotiles 0、土・草・外周固定
overworld-grass-dirt-generated-r001: 草／土の境界14形状 + 全面土接続調整1 + 既存草地2（PR #49 merged）
32px/16pxの独立2コレクション、各17枚、candidate、animations/autotiles 0
NW1/NE2/SE4/SW8の四隅16状態。既存bitmask-4とは別の手動配置用
overworld-grass-desert-generated-r001: 草／砂漠境界14形状 + 全面砂漠接続調整1 + 既存草地2
32px/16pxの独立2コレクション、各17枚、candidate、animations/autotiles 0
四隅指定の手動配置用。全面砂漠32px外周16画素を補正、16pxは既存砂漠と一致
overworld-grass-swamp-generated-r001: 草／沼静止境界14形状 + 全面沼接続調整1 + 既存草地2
32px/16pxの独立2コレクション、各17枚、candidate、animations/autotiles 0
全面沼の変更は32px外周162画素・16px外周36画素。水面・固定マスクを保存
overworld-grass-swamp-animation-generated-r001: 境界追加28 + 全面沼位相調整2 + 静止再利用17
32px/16pxの独立2コレクション、各47枚、15ループ、300ms×3コマ、candidate
f0と水面・固定マスクを保持、全位相412,704画素の辺照合、autotiles 0
overworld-entrance-generated-r001: 町・城・洞窟の入口3種、民家との用途を整理
32px/16pxの独立2コレクション、各6枚 = 入口3 + 草地A/B + 比較民家
町の新原画1、城の外周32px7画素/16px1画素調整、洞窟・草・民家は再利用
overworld-integrated-generated-r001: 32px/16px各172枚、代表94、animations31、autotiles2
元PNG341/344をバイト再利用、森・山の外周調整を保存、保証対象2,112,384画素一致
静止橋と隣接水全4位相を確認。出典344件・重複対応55件・旧候補保持13件
town-generated-r001: 32px/16px各158枚、代表110、animations16、autotiles4
町の18用途、矩形建物の手動組み立て、扉2状態、2×2の木、土道・石道・柵
生成14回/選択13原画、178PNG再利用、1,492,560画素の接続検査
interior-generated-r001: 32px/16px各72枚、13用途、矩形室内・北壁扉・家具は手動配置
castle-generated-r001: 32px/16px各72枚、12用途、壁16形状autotile1、床別物体52部材
城内原画は新規5枚・再利用5枚。接続206,688画素、壁ブラシ全16mask・正逆順を確認
dungeon-generated-r001: 32px/16px各52枚、9用途、壁・結界各16形状、床別階段16部材
hero-generated-r001: 32px/16px各8枚、4方向、180ms×2コマ、透過、5地域比較
villager-generated-r001: villager_male、32px/16px各8枚、4ループ、主人公と5地域比較
soldier-generated-r001: soldier_guard、32px/16px各8枚、4ループ、主人公・村人・5地域比較
merchant-generated-r001: merchant、32px/16px各8枚、4ループ、主人公・村人・兵士・5地域比較
priest-generated-r001: priest_healer、32px/16px各8枚、4ループ、既存4人物・5地域比較
最小人物構成: 主人公8枠 + NPC4役32枠 = 各寸法40歩行枠を実ファイル検証済み
objects-generated-r001: 新規物体4枠、32px/16px、状態差分、再利用8用途の参照、5地域比較
torch-generated-r001: 32px/16px各4枚、150ms×4コマ、支持部固定、5地域比較
brazier-generated-r001: 32px/16px各4枚、150ms×4コマ、器固定、5地域比較
warp-generated-r001: 32px/16px各4枚、200ms×4コマ、光のみ・マーカー別、5地域比較
grass-variation-generated-r001: 各4ID（再利用A/B、新規C/D）、32px4種類・16px3種類、静止・辺照合40,992画素
森林・砂漠・山・木床・ダンジョン床の差分も最低種類数をcandidateで充足
ダンジョン壁と城内壁の損傷・苔: 各地域・各寸法50枚、3壁autotile、candidate
室内間仕切り16状態: 木床・石床各16形状、各寸法56枚、2壁autotile、candidate
UI最低5用途: 枠9部材＋記号4枚、各寸法13枚、独立candidate
戦闘背景初回3題材: 草原・森林・洞窟、640×480/320×240各3枚、独立candidate
戦闘背景残り4題材: 砂漠・山・沼・城内、640×480/320×240各4枚、独立candidate
戦闘背景の最低7題材がcandidateで充足
戦闘effect scope r001: 初回の固定基準点・単発終了/反復の設計履歴を保持
戦闘effect初回3用途: 打撃・炎・回復各4コマ、64px/32px、24PNG、独立candidate
戦闘effect属性3用途: 氷・雷・毒各4コマ、64px/32px、24PNG、独立candidate
強化・弱化scope r001: 基準点・方向・時間の設計検証済み
強化・弱化generated r001: 各4コマ、64px/32px、計16PNG、独立candidate
全身ワープ・level_up scope r001: 全身被覆・80/160px・各6コマ・720/840msを検証済み
全身ワープ・level_up generated r001: 各6コマ160/80px・計24PNG、独立candidate。最低戦闘10用途が充足
追加状態アイコンgenerated r001: 6用途・32/16px各6枚、計12PNG、96合成・全保存/書出し検証済み、candidate
再棚卸し r001: 416入力照合、92件・2,441画像参照、既存歩行80PNGを確認。女性村人を次バッチに選定
女性村人r001: villager_female、32px/16px各8枚、4ループ、既存5人・5地域比較、全保存/編集書出し検証済み
老人elder scope r001: 外観・杖なし・26/13px高・足元・4方向2コマを定義、442入力・既存96PNG・計画中2定義を検査。原画0
老人elderと魔術師mageも各16PNGをcandidate制作済み。子供も16PNGをcandidate制作済み。全9人物・144歩行PNG
素材管理は合計108コレクション（王と姫を各2件含む）
各バッチに原画・英日プロンプト・再現スクリプト・接続/パレット/ブラウザ検証を保存
```

詳細は [生成フィールド補完r001](./overworld-generated-r001.md) 、[生成水際r001](./overworld-shoreline-generated-r001.md)、[生成水際アニメーションr001](./overworld-shoreline-animation-generated-r001.md)、[生成道路r001](./overworld-road-generated-r001.md)、[生成橋端部r001](./overworld-bridge-generated-r001.md)、[生成沼アニメーションr001](./overworld-swamp-animation-generated-r001.md)、[生成草／土境界r001](./overworld-grass-dirt-generated-r001.md)、[生成草／砂漠境界r001](./overworld-grass-desert-generated-r001.md)、[生成草／沼静止境界r001](./overworld-grass-swamp-generated-r001.md)、[生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md)、[生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md)、[生成フィールド統合r001](./overworld-integrated-generated-r001.md) です。水際は全位相の組合せで中央の通水接続と、同じ角文脈での全辺接続を検査済みです。岸と外周は固定し、素材管理と編集画面での再生を確認しました。斜め内角の制約は記録に残しています。道路はセット内の全接続辺と画像上の出口方向を検査し、全16形状を含む配置見本と素材管理での表示を確認しました。比較版道路4枚との混在接続は保証しません。生成補完4チップも両寸法でPNG取得と編集画面への受渡しを確認済みです。橋端部4方向は直線岸・静止f0で制作済みです。道路の対応出口と既存縦橋、接続調整した横橋の両寸法の辺を検査し、川幅3/5/7マスの配置を確認しました。比較版横橋は保持し、連続配置には今回の調整版を使います。沼はf0を保持して追加2フレームを制作し、3コマ再生を素材管理・編集画面で確認しました。16pxで各遷移4〜6画素が変化し、全位相の反復辺は一致します。草／土の境界14形状は四隅の材質で接続します。全対応辺と24×18の配置を両寸法で確認しました。対角mask5/10の土は分離し、中央の草は接続します。全面土は比較版外周2pxを調整した別候補です。現行N/E/S/Wブラシへは登録せず、手動配置用としています。草／沼静止境界も14形状を制作し、対角の沼2領域・草地1領域と全対応辺を検証しました。草／沼境界14形状と全面沼も3コマ化し、全位相の接続と固定領域0変化、素材管理・編集画面での再生を確認しました。corner型自動ブラシ、角の岸、1マス橋、橋下の水アニメーション、正式採用・既存マップへの適用は未実施です。

次の素材制作工程:

```text
固定100件制限の解除・セット検索・25件ページ切替を実装済み。10.58の範囲確認は完了。10.59で王を候補登録。10.60で姫も候補登録。
```

王の制作・検証範囲は[王の正面静止原稿](./king-generated-r001.md)を参照します。町のID・組み立て・原画・接続保証は [町の最低部材r001](./town-generated-r001.md) にあります。通行・接触・遷移先の設定と正式採用は別工程です。

旧AIPaint r001に収録済みの最低構成:

```text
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
```

現在の充足と残課題:

```text
生成フィールド、4地域最低52用途、最小人物40歩行枠、物体12用途、最小構成・補足配置はcandidate制作・表示検証済み
地形・床7系統の最低種類数、水・沼・松明・暖炉・篝火・ワープの必要フレームはcandidateで充足
城内・ダンジョンの基本壁と、町の土道・石道は16状態autotile済み
室内は矩形用の手動配置17壁部材を保持し、同一床用の間仕切り16状態を木床・石床別にcandidate制作済み
ダンジョン・城内の壁損傷・苔はそれぞれ各16形状済み。室内間仕切りも各床16形状済み。P1最低candidate条件を制約付きで充足。UI最低5用途はcandidate制作済み。戦闘背景7題材もcandidate制作済み。戦闘effect氷・雷・毒もcandidate制作済み。強化・弱化もcandidate制作・検証済み。全身ワープ・レベルアップもcandidate制作済み。最低戦闘10用途が充足。追加状態アイコン6用途もcandidate制作・検証済み。女性村人もcandidate制作・検証済み。老人elderと魔術師mageもcandidate制作済み。子供もcandidate制作済み。100件制限は解消済み。静止・特殊NPCの範囲確認10.58は完了。王の正面静止原稿10.59を候補登録。姫も10.60で候補登録済み
町・室内の壁差分、窓/扉合成、多方向扉、角の岸・橋下の水は別工程
追加NPC・特殊動作、地域の追加装飾、追加UI icon、戦闘effect、正式採用・ゲーム適用は残課題
```

map chipは1 chip = 1 source PNGを基本にし、Manifest/Atlasへまとめます。今回の比較4セットは素材管理の独立collectionとして保持します。32pxと16pxを混在させた1セットにまとめません。

生成補完の素材管理IDは `overworld-generated-r001-32` と `overworld-generated-r001-16` です。比較4コレクションを維持し、水際の `overworld-shoreline-generated-r001-32` と `overworld-shoreline-generated-r001-16` を保持しています。水際アニメーションの `overworld-shoreline-animation-generated-r001-32` と `overworld-shoreline-animation-generated-r001-16` を保持しています。道路の `overworld-road-generated-r001-32` と `overworld-road-generated-r001-16` を保持し、橋端部の `overworld-bridge-generated-r001-32` と `overworld-bridge-generated-r001-16` を追加しました。沼の `overworld-swamp-animation-generated-r001-32` と `overworld-swamp-animation-generated-r001-16` を追加し、草／土境界の `overworld-grass-dirt-generated-r001-32` と `overworld-grass-dirt-generated-r001-16` を追加し、草／砂漠境界の `overworld-grass-desert-generated-r001-32` と `overworld-grass-desert-generated-r001-16` を追加し、草／沼静止境界の `overworld-grass-swamp-generated-r001-32` と `overworld-grass-swamp-generated-r001-16` を追加し、草／沼境界アニメーションの `overworld-grass-swamp-animation-generated-r001-32` と `overworld-grass-swamp-animation-generated-r001-16` を追加し、入口の `overworld-entrance-generated-r001-32` と `overworld-entrance-generated-r001-16` を追加し、統合の `overworld-integrated-generated-r001-32` と `overworld-integrated-generated-r001-16` を追加し、町の `town-generated-r001-32` と `town-generated-r001-16` を追加し、室内の `interior-generated-r001-32/16` と城内の `castle-generated-r001-32/16` を追加し、この城内基本部材追加時点では旧overworldとmonstersを含めて36コレクションでした。後続バッチを含む現在は108コレクションです。

推奨asset構成:

```text
assets/tilesets/overworld/
assets/tilesets/method-comparison-r001/
assets/tilesets/town/
assets/tilesets/castle/
assets/tilesets/dungeon/
assets/tilesets/interior/
assets/characters/
assets/objects/
assets/ui/
assets/effects/
assets/battle/backgrounds/
```

---

## 6. gameplay側のvisual対応対象

現行terrain:

```text
grass
forest
desert
mountain
water
swamp
bridge
town
castle
cave
barrier
stairs
floor
wall
```

現行event:

```text
npc
chest
sign
door
stairs / warp
boss
inn
shop
healer
quest_flag
```

P0素材では、この主要semanticsをplaceholderなしで表現できることを目標にします。

---

## 7. 重要な設計境界

```text
tile_id = logical visual reference
atlas rect = physical image location
terrain/passable/event = gameplay semantics
```

これらを混同しません。

- atlas repackでtile IDを振り直さない
- visual画像からterrain/passableを推測しない
- suggested_gameplayは明示適用専用
- content制作とTrack C hardeningを混同しない

---

## 8. 検証

[PR #106](https://github.com/TomTomYoung/DQ1Editor/pull/106) の最終head `49e10138a2f059e1decfb9359258e3d7ab9642a6` で全体Node153件・素材管理ブラウザ23件・子供/魔術師専用検証が成功しました。反映後masterのNode workflowも成功しています。対象headと実行リンクは[全体進捗の検証欄](./project-status.md#最新の検証)へ記録しました。

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster PNGを追加/差し替えた場合はIDAT zlib展開まで検証するmonster asset testsを必ず通します。

以下は各バッチ当時の検証履歴です。「今回」「最新head」はそれぞれの制作時点を指し、現在の結果は上記を参照します。

過去の素材バッチ[PR #80](https://github.com/TomTomYoung/DQ1Editor/pull/80)では、head `13af5caae77debf83088988d3f777fbf51f0bc54` の [Node tests #240](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37593077898)（149件）と [Asset library tests #45](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37593077923)（ブラウザ統合18件）が成功しました。[ダンジョン壁差分の検証記録](./dungeon-wall-variation-generated-r001.md)は同バッチの結果です。P1の過去の棚卸し検証は[P1範囲確認r001](./p1-scope-r001.md)を参照します。室内間仕切りは[制作・検証記録](./interior-wall-autotile-generated-r001.md)に全112PNG保存/書出し、関連Node111件、259ファイル再現を保存しました。過去の[P1/UI範囲確認](./p1-minimum-ui-scope-r001.md)では当時の75 tileset・860PNG・UIのメモリ内定義fixtureを検査しました。今回の[追加状態アイコン範囲確認](./ui-status-icon-scope-r001.md)では、212依存照合・既存89 tilesetの意味往復・72既存PNGのデコード・UI26枚/Atlas一致・次回のメモリ内2定義・24セルの配置を検証しました。寸法図のブラウザ表示、6検査出力再現、関連Node27件・静的検査が成功。続く[状態アイコン制作](./ui-status-icons-generated-r001.md)では223依存・190出力再現・全12PNG保存/編集書出し・96合成のRGBA一致・144ラベル・24 UI条件を検証しました。既存90件を保持しcatalog92件、全91 tileset意味往復、関連Node27件・静的検査成功。全体CIの対象headと結果は今回のPR本文へ記録します。今回の[再棚卸し](./content-inventory-r001.md)では基準入力416件・全91 tileset・2,441画像参照・歩行80PNG/10 Atlasを照合。次バッチのメモリ内2定義・80時間境界・catalog100/101件境界を検査しました。9出力再現・関連Node30件・静的検査成功。最新headの全体CIは今回のPR本文へ記録します。[老人の範囲確認](./elder-walk-scope-r001.md)では442入力・既存96PNG/12 Atlas・全93 tileset・42地域参照を照合。計画中2定義、Node/ブラウザ各80時間境界、40表示条件、Python14出力再現を確認しました。原画0・production PNG追加0、catalog94件保持。Track A/Cの残課題全体の完了を意味しません。

---

## 9. 次に何をするか

2026-10-04に、画像生成からのドット化とAIPaint直接作画を16種類・32px/16pxで比較しました。ユーザーの指示は、比較と各方式の作り方をdocへ格納すること、両方式の今回分を保持すること、今後の主な制作方式を画像生成からのドット化とすること、不足素材を一覧化することです。[比較記録](./map-chip-method-comparison.md) と [不足台帳](./asset-missing-list.md) を引き継ぎます。

2026-09-13に、`doc/TODO.md`の「デフォルトマップ読込」を完了しました。`index.html`の「デフォルトマップ読込」から、repository内のoverworld Manifest、Atlas、30×20 gameplay mapをatomicに読み込めます。

2026-09-13に、5画面のGUI分類・操作対象・state・feedback・危険操作を`doc/gui-inventory.md`へ棚卸ししました。次のGUI改善では、この文書の対象境界と優先順位を基準にします。

2026-09-13に、素材管理画面でcollectionを素早く切り替えた際、先に開始した非同期読込が後の選択を上書きし得る競合を修正しました。`src/latest-request.mjs`が各操作のrequest-localな`AbortSignal`と世代を同期的に確定し、load後とfingerprint後の両方でstale requestを破棄します。browser回帰テストのclick selectorは、状態を示す`body[data-collection]`とbuttonを混同しないよう`#collections`内へ限定します。回帰テストは`python test/asset-library-browser.py`です。

ユーザーが素材制作を続ける場合:

```text
doc/asset-missing-list.md
→ 生成補完4種、水際16形状×4フレーム、道路16形状は制作済みcandidate
→ 町18用途・室内13用途はcandidate制作済み。城内の最低12用途もcandidate制作済み。最小構成・補足配置と松明の表示検証も完了。暖炉もcandidate制作済みで、篝火とワープ光4フレームもcandidate制作・表示検証済み。フィールド統合candidateは制作済み。町・城・洞窟の入口3種もcandidate登録済み。草／沼15ループ、草／沼静止境界14形状、草／砂漠境界14形状、草／土境界14形状、沼3フレーム・橋端部4方向はcandidate制作済み
→ 地形差分の最低数とダンジョン壁の損傷・苔各16形状はcandidate制作済み。城内壁の損傷・苔も各16形状済み。室内間仕切りも木床・石床各16形状済み。P1最低candidate条件を制約付きで充足。UI最低5用途はcandidate制作済み。戦闘背景7題材もcandidate制作済み。戦闘effect氷・雷・毒もcandidate制作済み。強化・弱化もcandidate制作・検証済み。全身ワープ・レベルアップもcandidate制作済み。最低戦闘10用途が充足。追加状態アイコン6用途もcandidate制作・検証済み。女性村人もcandidate制作・検証済み。老人elderと魔術師mageもcandidate制作済み。子供もcandidate制作済み。100件制限は解消済み。静止・特殊NPCの範囲確認10.58は完了。王の正面静止原稿10.59を候補登録。姫も10.60で候補登録済み
制作手順はdoc/asset-production-plan.mdとdoc/map-chip-method-comparison.md
```

code実装へ戻る場合:

```text
unified / visual map/cell → Track A
tileset editor hardening  → Track C
monster revision          → Track B
```
