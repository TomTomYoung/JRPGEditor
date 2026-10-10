# 素材の再棚卸しと次バッチ選定 r001

更新日: 2026-10-10 (JST)

基準: PR #98反映後のmaster `c886eb66755dbc7bdce72220979840eeb4f57581`

制作計画10.49の棚卸しを実施し、次の10.50を **女性村人（villager_female）の4方向歩行** に決定しました。現在のcatalogは92件のままです。今回は原画生成0・production PNG追加0で、比較画像4枚は既存人物だけを並べた検証資料です。

保存先: [`assets/production/content-inventory-r001/`](../assets/production/content-inventory-r001/)

## 現在の登録と充足

| 確認対象 | 基準masterの状態 |
|---|---|
| カタログ | 92 collection。91 tileset＋monster 1 collection |
| tileset登録枠 | 2,310。派生寸法・再利用・履歴バッチを含む登録枠数で、独立した新作数ではない |
| monster | 40体、表示参照は全てapproved_path |
| animation / autotile | 登録定義257 / 41。寸法違い・履歴・再利用を含む |
| 画像参照 | source/Atlas/採用monsterの2,441固有パスが基準Git treeに存在 |
| P0最低素材 | フィールド・4地域最低52用途、主人公＋NPC最小4役、物体12用途をcandidate制作済み |
| P1最低素材 | 地形・床の最低種類数、必要アニメーション、壁・道路・水の接続方式を制約付きで充足 |
| UI | 最低5用途26PNG、追加状態6用途12PNGをcandidate制作済み |
| 戦闘 | 背景7題材14PNG、effect最低10用途88PNGをcandidate制作済み |

[catalog検証](../assets/production/content-inventory-r001/evidence/catalog-validation.json)には92件全てのManifest・production・sample・登録枠・代表枠・animation/autotile数を保存しました。全91 tilesetのスキーマ検証と意味往復、全sampleの参照整合を確認しています。tilesetは全91件candidate / user_approved=falseです。制作済み候補と正式採用・ゲーム適用を区別します。

画像参照の存在は、切り詰めなしで取得した基準treeとの照合です。全2,441画像の画素を再検証したという意味ではありません。今回実デコードしたのは歩行人物の80 source PNGと10 Atlasです。地形の全辺接続や戦闘合成の品質は各制作記録の検証範囲を引き継ぎます。

## 残課題の整理

[機械可読の残課題](../assets/production/content-inventory-r001/backlog.json)を保存しました。

| 区分 | 状態と次の扱い |
|---|---|
| 移動NPC | 男性村人・兵士・商人・僧侶を制作済み。女性村人を次に制作し、老人・魔術師・子供は後続 |
| 静止・特殊人物 | 王・姫・宿屋・店主・quest_npcの専用人物は未制作。既存人物の共用可否と方向数を決めるまで総PNG数を確定しない |
| 主人公の特殊動作 | idle・attack・item_use・hurtは後続。歩行8枠を未制作へ戻さない |
| 地域の追加候補 | 町6・室内7・城内5・ダンジョン7＝25設計項目。城内brazierは既存透過篝火で充足。残りは用途・共用・形状展開の設計が必要 |
| 品目アイコン | 道具・武器・防具の品目表と表示方式が未確定。発注総数は未定 |
| 任意の仕上げ | 天候、画面演出、旗、固有quest物体、背景装飾、キービジュアル、会話立ち絵など。最低構成へ加算しない |
| 実装・適用 | 移動AI・会話・サービス、状態処理、発火、通行・遮蔽、正式採用・実マップへの適用は別工程 |

町の窓と室内の棚、城内の柱、ダンジョン床の割れや壁の苔は既に存在します。しかし、別地域の窓・専用本棚・床苔などへ自動的に同一用途として計上しません。既存棚や柱を共用するなら、床合成・占有セル・見え方を確認して対応先を記録します。25項目を25枚の不足PNGと解釈しません。

## 女性村人を次に選ぶ根拠

制作計画3.2の優先順は、男性村人・女性村人・兵士・老人・商人・僧侶・魔術師・子供です。最低4役を先に制作した現在、最初の未制作項目は女性村人です。汎用villager枠は既に男性村人へ割り当て済みなので、別の必須villagerを重複発注しません。

アプリ・ビルド用のHTML/JS/MJS/JSON 41ファイルを基準blobと照合して[品目関連の定義を検索](../assets/production/content-inventory-r001/evidence/item-definition-search.json)しました。`index.html`には宝箱の自由文字列`item_id`、扉の`requires_item: magic_key`、店の自由文字列`shop_id`があります。このコードと登録catalogには、網羅的な道具・武器・防具の一覧やicon対応表を確認できません。鍵への1参照を全品目一覧とみなさず、既に寸法・歩行・consumerが揃う人物を先行します。

## 次工程10.50の制作契約

正本は [next-batch.json](../assets/production/content-inventory-r001/next-batch.json) です。まだ生成原画・女性村人のproduction PNG・登録Manifestはありません。

| 項目 | 決定内容 |
|---|---|
| バッチ | assets/characters/villager-female-generated-r001/ |
| 原画 | 組込み画像生成→ドット化。同一人物の4列×2行シート1題材。全生成版と英日プロンプトを保持 |
| 配列 | 列はdown/left/right/up、行は位相0/1。ID0,1=down、2,3=left、4,5=right、6,7=up |
| 寸法・枚数 | 32px原稿8枚＋完成32pxからBOX16px派生8枚、計16PNG |
| 足元anchor | 32px(16,30)、16px(8,15)。最下端の人物画素はy29/y14 |
| 可視範囲 | 32px [4,2,28,30)、16px [2,1,14,15)。幅・高さは上限、足元を固定 |
| 色・透過 | 全8コマ共通16色以内、alpha0/255、透明RGB0、ディザなし |
| 見た目 | 成人、濃茶のまとめ髪、帽子なし。落ち着いた赤紫の普段着・生成りの前掛け・茶色の靴 |
| 動き | 各方向180ms×2＝360msの4ループ。足・裾の差を16pxでも残し、頭・胴の不意の揺れを抑える |
| Atlas/sample | 4×2。32px Atlas128×64、16px Atlas64×32。全8 IDを含む |
| 登録 | 独立candidate2件、user_approved=false。制作後catalog92→94件 |

衣装・体格・髪を全方向で統一し、後ろ姿には前掛けの胸当てを描きません。王冠・鎧・杖・荷袋など既存役柄の識別要素を持たせません。髪や顔の細部だけに識別を頼らず、前掛けと裾の大きな形を使います。

原画の格子と全8体のalphaを測って共通縮尺を固定し、各コマの足元を同じanchorへ置きます。コマごとの縦横変形はせず、必要な位置・輪郭補正は全画素のbefore/afterを保持します。最終palette・切出し座標は、原画取得後に確定して保存します。

## 既存人物とconsumerの確認

[歩行画素の検査](../assets/production/content-inventory-r001/evidence/walking-pixels.json)では、既存5人物×2寸法×8コマ＝80PNGの二値alpha、透明RGB0、16色以内、足元y29/y14、10 Atlasとの全切出し一致を確認しました。40方向ペアすべての下半身に画素差があり、最小差は14画素です。

以下は既存人物の32px・位相1です。上から主人公・男性村人・兵士・商人・僧侶、左からdown・left・right・up。女性村人はまだ含みません。

![既存5人物の4方向](../assets/production/content-inventory-r001/evidence/roster-32-phase1.png)

次バッチのManifest/sampleはメモリ内だけで2寸法を構築し、各8枠・代表4件・4ループ・autotile0・意味往復を検査しました。0/179/180/359/360ms等の80時間境界も一致しました。これを未制作の女性村人の識別性・歩行品質の合格とはしません。

`validateCatalog`の上限は100件です。現在92件で空き8件、次の2件追加後94件で空き6件。100件を受理し101件を拒否する境界を実コードで検査しました。今回は上限やcatalogを変更しません。後続の人物・素材拡張が上限を超える前に、履歴保持を含めた登録方式を別途決める必要があります。

制作時には既存5人物、5地域の床・開扉・階段と比較し、全16PNG保存/編集書出し、全方向の歩行、透過の残像、原寸/整数倍での識別を確認します。NPC移動AI・会話・サービス・通過判定を素材制作へ混ぜません。

## 再現と確認

[基準入力416ファイル](../assets/production/content-inventory-r001/evidence/dependencies.json)をGit blob/SHA256で照合。更新する4文書とcatalogの基準本文はsnapshotに保持しています。[Pythonの9出力](../assets/production/content-inventory-r001/evidence/reproduction.json)とNodeのcatalog検証報告を再実行・比較できます。

```sh
python assets/production/content-inventory-r001/scripts/reproduce.py --check
node assets/production/content-inventory-r001/scripts/verify_inventory.mjs --check
node --test test/asset-library.test.mjs test/tileset-validation.test.mjs test/tileset-animation.test.mjs
node test/p0-static-check.mjs
```

Python3・Pillow/NumPyとNodeを使用します。[関連Node30件と静的検査](../assets/production/content-inventory-r001/evidence/verification-summary.json)が成功しました。全体CIの対象head・run・結果は今回のPR本文へ記録します。次は10.50の原画制作と実素材検証です。
