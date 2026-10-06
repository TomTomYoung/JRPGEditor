# 地形・状態の補足配置 r001

2026-10-06 (JST)。PR #66反映後のmaster `77970603b6f344acc82c0f6fbd4a2e61ba770279` を基準に、計画10.17の不足配置を検証しました。既存candidateだけを使用し、画像生成・元PNG変更・正式採用はありません。素材管理は50コレクションを維持します。

[表示ページ](../minimum-maps.html?set=terrain-state) / [配置一覧](../assets/maps/terrain-state-r001/index.json) / [terrain対応表](../assets/maps/terrain-state-r001/terrain-coverage.json)

## 追加した比較

5地域×32px/16pxの計10マップです。人物5体・物体4枚を地形の上へ透過合成します。開閉扉はループアニメーションとせず、表示ページの選択で明示的に切り替えます。室内・城内・ダンジョンは左右の部屋で床2種を比較します。

| 地域 | セル寸法 | 検証した配置 | 状態・位相 |
| --- | --- | --- | --- |
| フィールド | 24×22 | 砂漠・沼の四隅指定境界、直線岸に接する縦横橋、道、森、山、3入口 | 水4×沼3の12組 |
| 町 | 24×20 | 建物3棟、石道、柵の切れ目、池、店・宿・治療看板 | 扉2状態×水4コマ |
| 室内 | 24×18 | 木床・石床、床別の壁・北扉・ベッド・棚・机・カウンター・暖炉 | 扉2状態×人物2コマ |
| 城内 | 24×18 | 石床2種、接続壁・南扉、床別の上下階段・玉座・柱・絨毯 | 扉2状態×人物2コマ |
| ダンジョン | 24×18 | 床2種、接続壁・南扉・結界、床別の上下階段 | 扉2状態×人物2コマ |

14種の対応は両寸法で実際の配置座標、collection、Manifest、tile IDを保存しています。

| terrain | 対応する補足配置 |
| --- | --- |
| grass / forest / desert / mountain | フィールドの草地・森・砂漠・山 |
| water / swamp / bridge | フィールドの湖・沼・縦横橋 |
| town / castle / cave | フィールドの入口アイコン3種 |
| floor / wall | 室内の2床と対応壁 |
| barrier / stairs | ダンジョンの結界と床別上下階段 |

これは表示上の対応表です。gameplayのterrain値・通行可否を画像から推測して適用する処理はありません。

## 保存と表示

`scenes/*.json` は前回の `dq1editor-display-scene` v1を使い、`state_variants` に扉の閉・開によるセル置換、`floor_regions` に床の範囲、`corner_groups` に四隅配置を追加しました。既存の最小構成JSONも同じページで表示できます。描画順はbase、明示的な扉状態、透過placementsです。

各状態の0 msを `exports/*.visual-v1.json` に保存しています。計18ファイルです。現行エディターの「マップJSON読込」で読み込めますが、再書き出しでは素材参照・重ね順・アニメーションを保持できません。配置JSONが正本です。

フィールドの水は180 ms×4、沼は300 ms×3です。3,600 msの共通周期から、12組すべてが現れる代表時刻を取りました。表示は60 ms刻みで確認できます。橋自体と橋下の水は静止画像で、隣接する動く水との辺だけを検証しています。

## 検証結果

- 再生成96ファイルが一致。22 Manifestの既存validatorとAtlas寸法を確認し、参照元687ファイルのSHA256を保存・照合。
- 独立Pillow合成64PNGが、実HTTP `/DQ1Editor/` のChromium Canvasと全画素一致。
- 全状態の外部隣接辺136万3,200画素が一致。橋端と道・岸・橋中間部、水・沼の全位相、背景込み部材と床を含みます。
- 複数セルの絵の内部辺は同一画素になるとは限らないため、明示した組立範囲だけを外部接続検査から除外。元部材ID・順序を保存しています。部材配置前に指定床との一致も検査します。
- JSON取得36件が元ファイルと一致。18ファイルを現行エディターへ読み込み、再書き出し全8,160セルの画素一致。
- 再生・停止、開閉切替、390px幅のはみ出し0px。対象参照のHTTPエラー・ページ例外0。
- 前回の最小構成も全40位相・全2,520セルを再検証。ローカル既存Node111件と静的検査成功。GitHub全体CIはPRに記録します。

ローカルの部分checkoutにないmonster PNGの404は前回と同じく個別記録します。`DQ1_SPARSE_MONSTERS=1` の指定時だけ、実在しないmonster画像の404を分離します。完全なcheckoutの全体回帰はGitHub CIで確認します。

根拠: [構成・辺の検証](../assets/maps/terrain-state-r001/evidence/build-validation.json)、[ブラウザー検証](../assets/maps/terrain-state-r001/evidence/browser-validation.json)、[参照元](../assets/maps/terrain-state-r001/source-dependencies.json)。

## 前回の町配置の補正

前回の最小構成は屋根3行の直下に壁下端1行を置いていました。建築ルールの最小壁2行に合わせ、壁上端を追加し、扉・看板・道の接続位置を1行調整しました。元チップは変更せず、前回の町JSON・export・4位相画像・実画面を更新しました。新しい補足配置では屋根と正面を一つの明示的な組立として扱います。

## 素材P0の判定

計画11の**最小構成を描画するためのcandidate素材は、表示検証の範囲で充足**と判定します。5地域のManifest/Atlas、主要terrain 14種、主人公4方向とNPC4役、物体12用途、水・壁の基本接続と水アニメーション、placeholderのない地域別表示を、これまでの人物・物体バッチと今回の配置で確認しています。

実ゲームとしてのplayable完了や正式採用を意味しません。移動・衝突・AI・会話・売買・治療・イベント・転移先、素材参照を保持するエディター往復は別工程です。任意形状の保証でもなく、斜め内角、角の岸、1マス橋、橋下水アニメーション、corner型自動ブラシは未対応のままです。

次はP1の松明4フレームを32px原稿・16px派生で候補制作します。生成原画と英日プロンプトを保存し、支持部の固定・炎の位相差・透過重ね・全コマ保存とエディター再生を検証します。

## 再現

PythonはPillow、ブラウザー試験はNode PlaywrightとChromiumを使います。

```sh
python assets/maps/terrain-state-r001/scripts/build.py --check
node assets/maps/terrain-state-r001/scripts/verify.mjs
node assets/maps/terrain-state-r001/scripts/verify_browser.cjs
```

`--check` なしで生成ファイルを再出力します。Chromiumのパス指定は `DQ1_CHROMIUM`、Work環境のPlaywrightは `CODEX_PRIMARY_RUNTIME_NODE_MODULES` です。
