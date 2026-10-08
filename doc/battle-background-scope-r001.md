# 戦闘背景の制作範囲 r001

確認日: 2026-10-08 (JST)

基準: PR #86反映後のmaster `b897a9957d238ae385a8291a9a7f553cb1d2a29e`

制作計画10.37の調査・配置設計を完了し、初回を**草原・森林・洞窟の3題材、640×480原稿と320×240派生**に確定しました。背景原画は未制作です。今回の色帯・幾何図・PNGは検査fixtureであり、production素材へ登録していません。catalogは78件のままです。

計画・証跡: [`assets/production/battle-background-scope-r001/`](../assets/production/battle-background-scope-r001/)

- [次バッチ定義](../assets/production/battle-background-scope-r001/next-batch.json)
- [配置条件](../assets/production/battle-background-scope-r001/geometry-contract.json)
- [対話式の配置確認](../assets/production/battle-background-scope-r001/preview.html)（HTTPで開く）
- [115依存ファイルの基準記録](../assets/production/battle-background-scope-r001/source-dependencies.json)

## 既存モンスターと表示処理

| 系統 | 確認内容 | 今回の扱い |
|---|---|---|
| `approved/` | 40PNGを実測。48×48が38体、64×64が2体。Manifest/rosterの40 IDと一致 | 全40体を合成基準に使用。PNGを変更しない |
| `large/640/` | 40登録。Manifestの元画像SHA256が採用版40PNGと一致。48pxは13倍＋8px余白、64pxは10倍 | 既存の決定的拡大版。新たな640pxキャラクター原寸とは扱わない |
| `rendered/640/` | 高精細描き起こし40登録と未割当extras2件。ManifestとGit treeの参照先を確認 | 今回のpixel背景の合成に使わない。透明化・縮小・採用版変更は行わない |

large/renderedの640×640はManifestの宣言値です。この調査で全画像を復号したのは採用版40PNGであり、別系統80画像の実寸・alphaを全件検証したという意味ではありません。renderedとlargeの制作由来は[既存正本の基準snapshot](../assets/production/battle-background-scope-r001/source/monster-rendered-640.md.txt)にも保存しました。

[棚卸し結果](../assets/production/battle-background-scope-r001/inventory.json)には採用版の寸法、可視alpha範囲、可視色数、alpha値、SHA256と派生版metadataを記録しています。glass_bat / iron_toad / gale_harpy / salt_drake / mirror_ooze / ember_knightの6体は半透明alphaを含みます。

[36 HTML/srcの表示経路調査](../assets/production/battle-background-scope-r001/consumer-inventory.json)では、素材管理は採用版の`approved_path`を表示し、画像エディタのsource選択はapproved / working / large640でした。rendered640の選択や戦闘背景consumerはありません。`index.html`の`battle_id`はイベントmetadataであり、戦闘画面の描画処理ではありません。

## 寸法・人物・UIの配置

640×480と320×240は今回の制作上の選択です。既存ゲームの確定済みviewportを発見したという意味ではありません。4:3を固定し、完成原稿640×480からBOX320×240へ派生します。背景全体をUI部材の32px/16pxと混同しません。

| 項目 | 320×240 | 640×480 |
|---|---|---|
| 採用版人物 | 原寸48px / 64px | NEAREST整数2倍96px / 128px |
| UI部材 | 16px | 32px |
| 地平線／床壁境界 | y72 | y144 |
| 人物を置く静かな領域 | [96,80,224,160) | [192,160,448,320) |
| 接地の基準となる可視下端 | y152 | y304 |
| 飛行・浮遊の可視下端 | y132 | y264 |
| 下部UI予約領域 | [16,168,304,232) | [32,336,608,464) |
| 左コマンド枠 | 6×4セル | 6×4セル |
| 右メッセージ枠 | 12×4セル | 12×4セル |

![寸法・地平線・人物領域・UIの設計図](../assets/production/battle-background-scope-r001/evidence/layout.svg)

座標は半開区間です。人物は可視alpha範囲の中央を画面中央へ寄せ、下端を基準yへ合わせます。320px側でxを整数へ切り下げた後、640px側は配置も2倍にします。最大0.5px/1pxの左右中心差を記録し、端数座標によるぼかしを避けます。

下端は解剖学的な足の位置や当たり判定ではなく、既存画像の可視alphaの下端です。飛行・浮遊は明示タグの8体を計画上20px上げる規則で、移動属性や戦闘状態を実装しません。[40体×2寸法の配置値](../assets/production/battle-background-scope-r001/placements.json)を保存しています。複数敵の編成は別設計です。

中央と接地帯には、人物を横切る木・岩・柱・強い模様、穴や段差を置きません。洞窟は地平線相当の高さを壁と床の境界へ使います。背景はUIの背後まで全面不透明とし、文字・UI枠・人物・影を焼き込みません。背景→人物→既存UI→実描画の文字の順に合成します。

## 題材の分け方

| 題材 | 制作順 | 構図の要点 |
|---|---|---|
| field | 初回 | 遠景の低い丘と空、中央は平坦な草地 |
| forest | 初回 | 林縁の奥行き、幹や枝は左右・上側へ寄せる |
| cave_dungeon | 初回 | 暗い壁、平らな床、中央に柱・穴・強い光源を置かない |
| desert | 後続 | 遠い砂丘、中央の砂紋を抑える |
| mountain | 後続 | 遠景の稜線、人物足元は平らな岩場 |
| swamp | 後続 | 遠い葦と低い岸、人物を水や草で隠さない |
| castle_interior | 後続 | 奥壁と床、柱・旗・扉を中央から外す |

明るい屋外、左右に物体のある自然、暗い屋内の3条件を先に揃え、配色と人物の見分けやすさを検証します。残る4題材を制作済みに数えず、地形からの自動選択や遭遇表との紐付けも行いません。

## 初回の保存形式と現行エディタの制約

次バッチは `assets/battle/backgrounds/battle-background-basic-generated-r001/`、原画3点、各寸法3枚の計6PNG、独立candidate2コレクションを予定します。背景専用の共通32色以内、alpha255、ditherなし。完成640からBOX320を作り、同じパレットへ減色して補正をすべて記録します。32色の上限は背景だけの条件で、人物/UIを含む合成全体の色数ではありません。

現行validatorは長方形の`tile_size.width/height`を扱えます。全景1枚を1つの長方形tileとして保管し、ID0/1/2をfield/forest/cave_dungeonに割り当てます。Atlasは1列×3行（640×1440 / 320×720）、sampleは1×3セルです。登録後は78→80件、animation/autotile各0、candidate/user_approved=false。tilesetは保存・読込の互換形式であり、地形や反復可能なチップを意味しません。

`battle-layout.json`は`dq1editor-battle-layout-candidate` v1のバッチ専用定義として保存し、ゲームruntimeの新しい対応形式とはしません。

| 表示・操作 | 確認結果 |
|---|---|
| 素材管理gallery | 内部canvasは長方形、CSS`object-fit:contain`で縦横比を保持 |
| 素材管理detail/sample | 全景の縦横比を保持。検査PNGとの画素比較成功 |
| tileset編集のAtlas・pixel canvas | 幅/高さを保持。640×480を扱える |
| tileset編集の一覧サムネイル・反復表示 | 正方形に変形。構図・原寸の確認基準にしない |
| tileset編集のPNG書出し | 640×480 / 320×240の元画素と一致 |
| 90度回転 | 非正方形を拒否し、clean状態を保持 |
| 一般画像エディタの変換 | 幅/高さ512上限。640背景の制作経路には使わない |

今回、これらのCSSや制約を変更していません。長方形fixture2コレクションは検証ブラウザのcatalog応答にだけ一時追加し、リポジトリのcatalogには保存していません。

## 検証結果と限界

| 検査 | 結果 |
|---|---|
| 基準照合 | 115依存ファイル、36 HTML/src、採用版40 PNGと各ManifestのID一致 |
| 配置 | 人物80配置、7題材へ共通適用する560境界ケース、UIと人物の重なり0 |
| 画素合成 | 3色帯×40体×2寸法=240ケース。210はPillow/Chromiumで完全一致 |
| 半透明 | 30ケースは既存半透明画素だけRGB最大1の丸め差。alpha・UI・範囲外の差0 |
| 実画面 | fixture全6PNG保存・全6PNG編集書出し、PNG復号後の全画素一致 |
| 原寸と整数倍率 | 320/640、原寸/2倍、草原/森林/洞窟想定の色帯と小型・浮遊・ボスの画面確認 |
| 再現 | [82出力のバイト再現](../assets/production/battle-background-scope-r001/evidence/reproduction.json) |
| 回帰 | [関連Node75件](../assets/production/battle-background-scope-r001/evidence/node-regression.tap)・[静的検査](../assets/production/battle-background-scope-r001/evidence/static-check.txt)成功 |
| ブラウザ | [Chromium153の証跡](../assets/production/battle-background-scope-r001/evidence/browser-validation.json)、ページ例外0・HTTP失敗0 |

最初の合成比較で半透明画素の丸め差を検出し、採用版6体が非二値alphaを持つことへ切り分けました。元画像のalphaを変えて一致させることはせず、半透明画素内のRGB値1以内に限定した比較条件を記録しています。完全一致の210ケースとは区別します。

![320px配置を整数2倍で確認した画面](../assets/production/battle-background-scope-r001/evidence/browser-layout-320-cave_dungeon.png)

色帯は位置・保存形式・合成経路の検査用です。草原や洞窟の絵を制作したものではありません。図とfixtureの成功を、生成後の背景の構図・質感・人物の視認性の合格には置き換えません。[目視記録](../assets/production/battle-background-scope-r001/evidence/visual-review.json)にもこの境界を記録しています。GitHub全体CIの対象headとrun結果はPR本文へ残します。

## 再実行と次の制作

リポジトリルートで実行します。Python3/Pillow、Node、Playwright/Chromiumが必要です。

```sh
python assets/production/battle-background-scope-r001/scripts/reproduce.py --check
node assets/production/battle-background-scope-r001/scripts/verify_contract.mjs
node --test test/asset-library.test.mjs test/tileset-*.test.mjs test/monster-browser-source.test.mjs test/default-gameplay-assets.test.mjs
node test/p0-static-check.mjs
node assets/production/battle-background-scope-r001/scripts/verify_browser.cjs
```

ブラウザ検証は `/DQ1Editor/` を一時HTTPサーバーで公開します。必要に応じて`DQ1_CHROMIUM`へ実行ファイル、`DQ1_FONT_CSS`へ検証用フォントCSSを指定できます。画像の幾何・文字なし合成はフォントに依存しません。82出力の再現にブラウザの文字入りスクリーンショットは含めません。

次の制作計画10.38では、組込み画像生成による原画3点、実送信英日プロンプト、原画全版・参照、切出し/縮小/パレット/補正履歴、6PNG、Manifest/Atlas/production/sample、専用配置定義、完成背景上での240合成、全6PNG保存/編集書出し、回帰とCIを残します。残り4背景、複数敵編成、rendered640の背景除去や合成、影・effect・状態icon、視差/動画、戦闘ロジック・正式採用は別工程です。
