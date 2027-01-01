# DQ1Editor documentation

2027年1月1日更新（JST）　対象ブランチ `master`

## 初めて使う方へ

[Studio](../studio.html) 上部の「短編『あしたの消印』」から５地図の作品を開けます。[素材の使い方と短編の起動方法](./studio.md#あしたの消印)も参照してください。

地図をつないで短い冒険を作るなら、[Studio 第6版の使い方](./studio.md)から始めてください。見本「風見の町と潮の鐘」では、橋を架けたときの道の変化を確認し、その場で町から洞窟まで歩けます。

| やりたいこと | 開く画面 | 操作の目印 |
|---|---|---|
| 町・フィールド・洞窟をつなぐ | [Studio](../studio.html) | 「２地点をつなぐ」「全地図の接続図」 |
| 会話や依頼を作る | [Studio](../studio.html) | 「マス」で人物を反映し、「会話の分岐を編集」 |
| 依頼を達成して帰れるか試す | [冒険全体の攻略検証](./studio.md#冒険全体の攻略検証) | 「検証」→「攻略手順を探す」 |
| 敵や装備を調整する | [Studio](../studio.html) | 「戦闘データ」で編集し、「検証」で経路を比較 |
| 既存の地図をJSONやYAMLで編集する | [従来の地図編集](../index.html) | 「マスを選ぶ」「絵を塗る」 |
| 画像のレイヤーやタイルの配置を編集する | [画像編集](../editor.html)・[部品編集](../tileset.html) | [従来画面の案内](../start.html) |

Studioの編集を再開するときは、**「保存」で書き出した作品JSON**を使います。遊ぶ人には「ゲーム出力」で作った単体HTMLを渡せます。GitHub上のHTMLリンクはソースを表示します。[手元での起動方法](./studio.md#起動方法)を参照してください。

## 現在地（2027-01-01）

[PR #143](https://github.com/TomTomYoung/DQ1Editor/pull/143) でStudioを追加しました。既存画面も利用できます。画面間で編集中の内容は自動同期されません。対応する形式と引き継げる項目は[保存と従来版とのやり取り](./studio.md#保存と従来版とのやり取り)にまとめました。

[全体進捗](./project-status.md)で実装済みの機能と検証結果を、[残作業](./TODO.md)で未対応の範囲を確認できます。

### 素材の制作状況

主要5地域の候補素材、人物9種・計144歩行PNG、UI基本5用途と状態アイコン6用途、戦闘背景7題材、戦闘エフェクト10用途を制作済みです。素材管理は108コレクションで、固定100件制限は解除済みです。正式採用・ゲーム適用とTrack A/Cの残作業は別に管理します。[10.58の範囲確認](./static-special-npc-scope-r001.md)を終え、[王の正面静止原稿](./king-generated-r001.md)を10.59で候補登録しました。[姫の正面静止原稿](./princess-generated-r001.md)も候補登録しました。

素材工程10.61で[主人公の特殊動作の制作範囲](./hero-actions-scope-r001.md)を決定しました。10.62で[主人公の待機4方向](./hero-idle-generated-r001.md)（32px・16px各4枚）を候補登録しました。10.63で[主人公の道具使用4方向](./hero-item-use-generated-r001.md)（32px・16px各4枚）を候補登録しました。

## 最初に読む文書

作業を引き継ぐときは[引き継ぎ](./HANDOFF.md)、[現状仕様](./current-spec.md)、[開発進捗](./progress.md)の順に確認してください。素材の制作順と採用状況は[素材制作計画](./asset-production-plan.md)にまとめています。

2026-10-04以降の主な素材制作方式は「画像生成 → ドット化」です。[両方式の比較と制作手順](./map-chip-method-comparison.md) と [不足素材一覧](./asset-missing-list.md) を合わせて確認します。今回の生成版とAIPaint直接作画版は、どちらも32px版・16px派生版を保持しています。

以下の段落は2026-10-06時点の制作履歴です。56件・次はワープという記述は当時の状態で、現在の件数・次工程は冒頭を参照します。

2026-10-06 (JST) に [PR #69](https://github.com/TomTomYoung/DQ1Editor/pull/69) のmaster反映を確認しました。基準commitは `93f3d40102bb6cab3ab7603706f1fb2142151cb6` です。器付き篝火を画像生成→ドット化で32px原稿・16px派生の各4枚として制作しました。器・支持部を固定した150ms×4コマの600msループです。[篝火r001](./brazier-generated-r001.md) を参照します。素材管理は56コレクションです。素材P0の表示判定を保持し、次はワープ4フレームです。照明・ダメージ・接触・ゲームへの適用・正式採用は別工程です。

---

## ドキュメント一覧

[Studio 第6版](./studio.md) — 起動、仲間、移動演出、アイテム、試し歩き、経路比較、保存と配布

[物体r001](./objects-generated-r001.md) — 新規4枠・再利用8用途、宝箱状態差分、5地域比較

[僧侶・治療役歩行r001](./priest-generated-r001.md) — 生成りの長衣と紫の肩布、4方向8枠、5人物比較、最小40歩行枠の充足確認

[商人歩行r001](./merchant-generated-r001.md) — 帽子・深緑の服・左腰の革袋、4方向8枠、4人物と5地域の比較

[兵士歩行r001](./soldier-generated-r001.md) — 兜・胸当ての兵士4方向8枠、3人物と5地域の比較

[村人歩行r001](./villager-generated-r001.md) — 男性村人4方向8枠、主人公と5地域の比較

[主人公歩行r001](./hero-generated-r001.md) — 4方向8フレーム、透過、4ループ、5地域の実寸比較

[ダンジョンの最低部材r001](./dungeon-generated-r001.md) — 9用途、壁・結界16状態、床別階段、原画・変換・検証記録

[城内の最低部材r001](./castle-generated-r001.md) — 12用途、壁16状態、床別物体、原画・変換・検証記録

[室内の最低部材r001](./interior-generated-r001.md) — 13用途、原画12枚、手動の部屋・家具配置、変換・検証記録

[町の最低部材r001](./town-generated-r001.md) — 18用途、建物の組み立て、原画・英日プロンプト・検証記録

- [HANDOFF.md](./HANDOFF.md) — 作業引継ぎ入口
- [progress.md](./progress.md) — 現在の到達点、完了済み、残課題、優先順位
- [current-spec.md](./current-spec.md) — Studio、地図、画像、部品、統合形式、モンスター閲覧の仕様
- [gui-inventory.md](./gui-inventory.md) — Studioと従来5画面の操作対象、変更範囲、注意点
- [asset-production-plan.md](./asset-production-plan.md) — ゲーム用素材の制作方針と順序
- [map-chip-method-comparison.md](./map-chip-method-comparison.md) — 生成からのドット化とAIPaint直接作画の比較・再制作手順
- [asset-missing-list.md](./asset-missing-list.md) — 既存素材・新方式の不足・未制作素材の台帳
- [unified-editor-design.md](./unified-editor-design.md) — gameplay / visual統合データモデル
- [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md) — Track C: map chip / tileset / atlas editor仕様
- [codex-track-c-instructions.md](./codex-track-c-instructions.md) — Track C hardening指示
- [codex-image-mode-instructions.md](./codex-image-mode-instructions.md) — image/unified editor作業指示
- [monster-asset-pipeline.md](./monster-asset-pipeline.md) — monster生成・レビュー・approved運用
- [monster-roster.md](./monster-roster.md) — 40体production roster
- [monster-review-2026-09-04.md](./monster-review-2026-09-04.md) — monster一次レビュー履歴
- [monster-rendered-640.md](./monster-rendered-640.md) — **高精細rendered版。40/40完了**
- [monster-large-640.md](./monster-large-640.md) — approved pixel-artからの640派生
- [monster-revision-workflow.md](./monster-revision-workflow.md) — r002+差し替えworkflow

---

## 現在の大きな状態

### Track A — unified editor

```text
gameplay actual apply   完了
visual actual apply     完了
visual map/cell JSON v2 non-destructive round-trip   実装済み
unified import/export UX整理   実装済み
旧形式入力・非同期ファイル切替のブラウザ回帰試験   追加済み
```

### Track B — monster asset pipeline

```text
pixel-art approved        40 / 40
large/640                 40 / 40
rendered high-detail      40 / 40
current revision          r001 × 40
r002+                     0
```

monster高精細素材制作は完了しました。

`assets/monsters/rendered/manifest.json`:

```text
count = 40
```

最終manifest更新commit:

```text
55e775af4a2255c6dac0c7b9dc2c7b6d31b23eef
```

Node tests workflow run #139 (`34226508045`) success。

### Track C — tileset / map chip / atlas editor

C0〜C7の主要機能に加え、空白追加・複製・画像の切り出しは、Manifestに記録した最終発行IDの続きから採番します。削除は明示選択された全マップで参照が0件のときだけ可能です。アトラスではドラッグ移動、寸法変更、行・列の追加に対応しました。 [完全に透明なセルの除外](./tileset-atlas-editor-spec.md#透明セルの除外)も切り出し時に選べます。 [隣接タイルの継ぎ目プレビュー](./tileset-atlas-editor-spec.md#隣接タイルの継ぎ目プレビュー)では周囲8方向を指定できます。 [アトラスの空き枠](./tileset-atlas-editor-spec.md#アトラスの空き枠)を選んだ配置にも対応しました。 [複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)ではドラッグ・移動量指定・空き枠への配置を使えます。 詳細は[タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)を参照してください。

---

## 素材制作の到達点と次工程

[10.58で5役の範囲を定義](./static-special-npc-scope-r001.md)しました。10.59で[王の正面静止原稿](./king-generated-r001.md)を制作しました。10.60で[姫の正面静止原稿](./princess-generated-r001.md)も制作しました。以下に過去の制作順と既存素材の詳細を保持します。

旧AIPaintフィールド16px素材は86枚、水際とアニメーションまであります。今回の比較16種類は2方式・2寸法の4セットとして、[method-comparison-r001](../assets/tilesets/method-comparison-r001/) に保持します。

生成版で制作済みの範囲は、[基本4種](./overworld-generated-r001.md)、[水際の静止16形状](./overworld-shoreline-generated-r001.md)、[水際16形状×4フレーム](./overworld-shoreline-animation-generated-r001.md)、[道路16形状](./overworld-road-generated-r001.md)、[橋端部4方向](./overworld-bridge-generated-r001.md)、[沼3フレーム](./overworld-swamp-animation-generated-r001.md)、[草／土境界14形状](./overworld-grass-dirt-generated-r001.md)、[草／砂漠境界14形状](./overworld-grass-desert-generated-r001.md)、[草／沼静止境界14形状](./overworld-grass-swamp-generated-r001.md)、[生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md)、[生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md)、[生成フィールド統合r001](./overworld-integrated-generated-r001.md)です。各バッチに32px原稿・16px派生、原画、英日プロンプト、変換・検証記録を保持しています。

統合版では静止橋と直線岸の水全4位相との辺接続を検証しました。橋下の水は静止のままです。草／土・草／砂漠・草／沼境界は四隅の材質を指定する手動配置用で、現行のN/E/S/W自動接続ブラシへは登録していません。詳しい制約と各コレクションの内訳は [素材管理画面](./asset-library.md) と各制作記録を参照してください。

当時の制作対象（制作済み、再制作指示ではありません）:

```text
townの最低部材（建物の壁・屋根・開閉扉、道路・水際、井戸・看板・サービス表示）
```

旧AIPaintフィールドにある最低構成:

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

当時の後続工程（最小マップ検証、UI、戦闘背景・最低10エフェクトまで制作・検証済み）:

```text
town / interior / castle / dungeon の最低部材はcandidate制作済み。追加装飾・正式採用は後続
hero 4方向×2歩行frame はcandidate制作済み。villagerもcandidate制作済み。soldier_guardもcandidate制作済み。merchantもcandidate制作済み。priest_healerもcandidate制作済み。最小40歩行枠が揃い、物体12用途も対応付け済み。次は5地域の最小構成マップ検証
NPC
chest / sign / door / stairs / service sign
UI / effect
battle backgrounds
```

corner型自動ブラシ、4近傍水際では扱えない斜め内角、角の岸・1マス橋・橋下の水アニメーションは別の残課題です。これらや正式採用まで完了した扱いにはしません。

制作方針は [asset-production-plan.md](./asset-production-plan.md)、現在の具体的な欠落は [asset-missing-list.md](./asset-missing-list.md) を正本とします。

---


## 現在の主要UI

### `studio.html`

作品単位で複数の地図、仕掛け、分岐会話、戦闘データを扱います。試し歩きには編集とは別の履歴があります。[見本の手順](./studio.md#はじめの５分)と[戦闘と経路の調整](./studio.md#戦闘と経路の調整)で操作を確認できます。

### `index.html`

DQ1風 gameplay / logical map editor。

- tile / terrain / passable
- encounter
- event
- start position
- YAML / JSON
- unified v2 export / import apply

### `editor.html`

visual / layer / pixel / image / monster editor。

- CELL / TOOL layers
- raster / grid / text
- affine / filters / opacity / blend
- image mode / palette / selection / transforms
- Monsters browser
- unified v2 export / visual import apply
- [visual専用マップ／セルJSON v2の保存・復元](./visual-document-v2.md)（v1読込対応）

### `tileset.html`

Track C専用tileset / map chip / atlas editor。

- Tile Library
- image slicer
- manifest / atlas import-export
- chip pixel editor
- compact packing
- ZIP bundle
- animation
- explicit bitmask-4 autotile

### `unified-preview.html`

read-only unified preview / migration inspection。

### `assets.html`

108コレクションの閲覧、セット名・ID検索、種類絞り込み、25件ずつのページ切替、原稿・PNG・Atlas・配置見本の確認、アニメーション再生、個人メモ、チップ編集画面への受け渡しを行います。[素材管理画面](./asset-library.md) に登録内容と検証範囲を記載しています。

---

## asset構成

現在:

```text
assets/monsters/
  generated/
  approved/
  revisions/
  large/640/
  rendered/640/
```

制作用途別の構成（各generatedバッチの実パスはcatalogから参照）:

```text
assets/tilesets/
  overworld/
  town/
  castle/
  dungeon/
  interior/

assets/characters/
assets/objects/
assets/ui/
assets/effects/
assets/battle/backgrounds/
```

---

## 基本テスト

PR #143でNode 274件とブラウザー187件が成功しました。[内訳と実行記録](./project-status.md#最新の検証)および[Studio単体の検証手順](./studio.md#開発)を参照してください。

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

## 重要な境界

Studioで「通行・ダメージも設定」を選ぶと、地形を塗るときに通行可否と地形ダメージも設定されます。以下は従来の編集画面と素材管理での区分です。

- gameplay semanticsとvisual assetを互いから推測しない
- `tile_id` とatlas物理位置を混同しない
- `large/640` と `rendered/640` を混同しない
- rendered差し替えはapproved revision昇格ではない
- monster素材40体は完成済み
- map chip制作とTrack C editor hardeningは別作業

詳細は [progress.md](./progress.md) と [asset-production-plan.md](./asset-production-plan.md) を参照します。
