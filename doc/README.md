# DQ1Editor documentation

最終更新: 2026-10-06 (JST)
対象: `master`

この `doc/` は、現行実装・進捗・作業引継ぎ・monster asset pipeline・tileset / map chip・unified editor開発方針を整理するドキュメントです。

## 最初に読む文書

作業を引き継ぐ場合は最初に:

- [HANDOFF.md](./HANDOFF.md) — 現在地、作業トラック、禁止事項、検証方法
- [progress.md](./progress.md) — 最新進捗と次作業

を確認します。

素材制作へ進む場合は:

- [asset-production-plan.md](./asset-production-plan.md) — **次に作るmap chip / tileset / hero / NPC / object / UI / effectの制作正本**

を参照します。

2026-10-04以降の主な素材制作方式は「画像生成 → ドット化」です。[両方式の比較と制作手順](./map-chip-method-comparison.md) と [不足素材一覧](./asset-missing-list.md) を合わせて確認します。今回の生成版とAIPaint直接作画版は、どちらも32px版・16px派生版を保持しています。

2026-10-06 (JST) に [PR #65](https://github.com/TomTomYoung/DQ1Editor/pull/65) のmaster反映を確認しました。基準commitは `1a428d4fc8791e19e3a7cee861f3f2848bd94731` です。既存候補を組み合わせ、5地域×32px/16pxの表示マップ10枚を配置JSON・合成画像・エディター用JSONとして保存しました。[最小構成マップr001](./minimum-region-maps-r001.md) と [表示ページ](../minimum-maps.html) を参照します。素材管理は50コレクションのままです。40位相のCanvasとエディター往復2,520セルを検証しました。素材P0全体は、砂漠・沼・橋などの複合配置が未検証のため判定保留です。次は計画10.17の地形・状態補足配置を進めます。全素材はcandidateで、gameplayと正式採用は別工程です。

---

## ドキュメント一覧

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
- [current-spec.md](./current-spec.md) — `index.html` / `editor.html` / `tileset.html` / unified / monster browser現行仕様
- [gui-inventory.md](./gui-inventory.md) — 全5画面のGUI階層、操作対象、state、feedback、危険操作の棚卸し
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
visual map/cell JSON v2 non-destructive round-trip   ← 次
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

C0〜C7主要機能実装済み。hardening未完です。

残り:

```text
stable ID allocator永続化
blank tile add
unknown-reference delete safety
atlas drag / resize / row-column append
browser smoke/E2E
```

---

## 次のcontent-production

旧AIPaintフィールド16px素材は86枚、水際とアニメーションまであります。今回の比較16種類は2方式・2寸法の4セットとして、[method-comparison-r001](../assets/tilesets/method-comparison-r001/) に保持します。

生成版で制作済みの範囲は、[基本4種](./overworld-generated-r001.md)、[水際の静止16形状](./overworld-shoreline-generated-r001.md)、[水際16形状×4フレーム](./overworld-shoreline-animation-generated-r001.md)、[道路16形状](./overworld-road-generated-r001.md)、[橋端部4方向](./overworld-bridge-generated-r001.md)、[沼3フレーム](./overworld-swamp-animation-generated-r001.md)、[草／土境界14形状](./overworld-grass-dirt-generated-r001.md)、[草／砂漠境界14形状](./overworld-grass-desert-generated-r001.md)、[草／沼静止境界14形状](./overworld-grass-swamp-generated-r001.md)、[生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md)、[生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md)、[生成フィールド統合r001](./overworld-integrated-generated-r001.md)です。各バッチに32px原稿・16px派生、原画、英日プロンプト、変換・検証記録を保持しています。

統合版では静止橋と直線岸の水全4位相との辺接続を検証しました。橋下の水は静止のままです。草／土・草／砂漠・草／沼境界は四隅の材質を指定する手動配置用で、現行のN/E/S/W自動接続ブラシへは登録していません。詳しい制約と各コレクションの内訳は [素材管理画面](./asset-library.md) と各制作記録を参照してください。

次の制作対象:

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

その後:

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

32コレクションの検索、原稿・PNG・Atlas・配置見本の確認、アニメーション再生、個人メモ、チップ編集画面への受け渡しを行います。[素材管理画面](./asset-library.md) に登録内容と検証範囲を記載しています。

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

次に増やす推奨構成:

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

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

## 重要な境界

- gameplay semanticsとvisual assetを互いから推測しない
- `tile_id` とatlas物理位置を混同しない
- `large/640` と `rendered/640` を混同しない
- rendered差し替えはapproved revision昇格ではない
- monster素材40体は完成済み
- map chip制作とTrack C editor hardeningは別作業

詳細は [progress.md](./progress.md) と [asset-production-plan.md](./asset-production-plan.md) を参照します。
