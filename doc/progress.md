# DQ1Editor 開発進捗

最終更新: 2026-10-07 (JST)
対象ブランチ: `master`

## 2026-10-07: 城内壁の損傷・苔candidate

PR #81マージ後のmaster `dbd2f07f6e94d79050de324b2557036f44f98f49` を基準に、[城内壁差分r001](./castle-wall-variation-generated-r001.md) を制作・表示検証しました。既存基本壁16形状と石床2種をバイト保持し、損傷・苔を各16形状へ展開。32px原稿・16px派生は各50枚（新規32・再利用18）、壁autotileは3定義です。素材管理74コレクション。次は室内壁の16状態化に向けた配置方式と制作範囲を確定します。町・室内の壁差分、異rule自動接続、ゲーム適用・正式採用は別工程で、P1全体は未完了です。

組込みimage_genを3回使用し、損傷の初稿・改版と苔の原画を保存しました。初稿の細い亀裂が16pxで弱くなるため、暗い芯を太く再生成。英日プロンプト・変換設定・保護マスク・全補正座標・149ファイル再現を保存。対応辺と混在配置328,416画素、保護範囲は不一致0。実Chromiumで全100PNG保存・編集画面の全100PNG書出し、全96mask選択、各ruleのブラシ本体を検証し、例外・HTTP失敗・390px横溢れ0。関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: P1残項目と壁の展開範囲

PR #80マージ後のmaster `bb12f92d3970339876716fccd12c13e62aa0e477` を基準に、[P1残項目と壁の展開範囲](./p1-scope-r001.md) を確認しました。地形・床7系統の最低種類数、水・沼・松明・暖炉・篝火・ワープの必要フレームはcandidateで充足しています。室内壁の16状態autotileは未制作です。損傷・苔はダンジョン各16形状まで制作済みで、次は城内の損傷・苔を各16形状へ展開します。町・室内の差分は別設計とし、P1全体の完了とはしません。素材管理72コレクションを保持し、ゲーム適用・正式採用は別工程です。

72コレクションの全Manifestを基準Git blobと照合し、71 tilesetの定義検証・意味往復、664PNGとAtlasの一致、931依存ファイルのGit blob/SHA-256、棚卸し結果の再現を確認しました。城内16形状の共通中央は32px480画素・16px120画素で、対応辺と床2種の27,648辺画素は不一致0です。今回の変更は計画・棚卸し証跡のみで、新規画像生成・素材追加・catalog変更はありません。既存バッチのブラウザ結果を今回実行した結果とは扱いません。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: ダンジョン壁の損傷・苔candidate

PR #79マージ後のmaster `3eefb8cc1306f6adcb28fabf01020613b4c763c7` を基準に、[ダンジョン壁差分r001](./dungeon-wall-variation-generated-r001.md) を制作・表示検証しました。既存の基本壁16形状と床2種をバイト保持し、生成原画から損傷・苔を各16形状へ展開。32px原稿・16px派生は各50枚（新規32・再利用18）、壁autotileは3定義です。素材管理72コレクション。次は壁差分の他地域展開とP1残項目の範囲を確認します。異なるrule間は対応maskの手動配置とし、ゲーム適用・正式採用は別工程です。

生成原画2枚・英日プロンプト・変換設定・保護マスク・全補正座標・146ファイル再現を保存。全系統の対応辺と床、48×22混在配置の合計328,416辺画素が一致し、保護範囲の不一致0。実Chromiumで全100PNG保存と編集画面書出し、全96mask選択、選択・反復・混在Canvasを検証しました。各ruleのブラシ本体をNode/Chromiumで全16mask・正逆順・異rule非接続まで確認。390px横溢れ・例外・HTTP失敗0、関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: 壁差分の棚卸しと方式整理

PR #78マージ後のmaster `05c16e339de97685c759c053c991355f2ab2d5a2` を基準に、[壁差分の棚卸しr001](./wall-inventory-r001.md) を実施しました。4地域・8Manifestの708枠から基本壁116PNGと窓付き壁6PNGを確認。専用の損傷・苔差分セットは未登録で、次はダンジョン壁の損傷・苔を各16形状へ展開します。素材管理70コレクションと既存素材・マップは保持し、ゲーム適用・正式採用は別工程です。

原画3系統のメタデータ、167依存ファイル、壁PNGとAtlasの一致、形状別保護マスク、町幅3/5/7・室内3/5/7幅の配置、城内/地下の全対応ポートと床2種、窓置換辺の71,904画素を検証。166ファイル再現、基本壁のRGBA重複0、専用損傷/苔セット0。実Chromiumの8コレクションで122PNG保存・Canvas画素一致・編集画面書出し、壁autotileの全mask選択、390px横溢れ・例外・HTTP失敗0。関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: ダンジョン床差分candidate

PR #77マージ後のmaster `68bf2a1171f6ec49c479a6dcfdcb36bbd32a518f` を基準に、[ダンジョン床差分r001](./dungeon-floor-variation-generated-r001.md) を制作・表示検証しました。既存床2種をバイト保持し、割れ目と摩耗の差分1種を追加。32px原稿・16px派生は各3種類の独立candidateです。素材管理70コレクション、次は壁の損傷・苔差分に向けた棚卸しと方式整理です。階段等との合成・既存マップ適用・通行・正式採用は別工程です。

既存32px床を参照した画像生成編集1回。原画・英日プロンプト・寸法別パレット・外周固定マスクと補正記録、35ファイル再現を保存。32px240画素・16px60画素の外周を固定し、実補正は両寸法0画素。完成素材は元床と各127画素・35画素が異なり、単なる色置換ではないことを検証。全9組合せと24×18混在配置の計40,320辺画素が一致。実Chromiumで全6PNG保存・Canvas画素一致、編集画面受渡しと全6PNG書出し、390px幅、例外・HTTP失敗0。関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: 木床差分candidate

PR #76マージ後のmaster `1fd391d2d77f7b58ff3281d4f17a46ba596de45b` を基準に、[木床差分r001](./wood-floor-variation-generated-r001.md) を制作・表示検証しました。既存wood_floorをバイト保持し、節と木目の差分1種を追加。32px原稿・16px派生は各2種類の独立candidateです。素材管理68コレクション、次はダンジョン床差分の最低3種類です。家具との合成・既存マップ適用・通行・正式採用は別工程です。

既存32px木床を参照した画像生成編集1回。原画・英日プロンプト・寸法別パレット・継ぎ目固定マスクと補正全画素、31ファイル再現を保存。32px348画素・16px113画素の継ぎ目/外周を固定し、補正は各15画素・5画素。完成素材は元と各194画素・40画素が異なり、単なる色置換ではないことを検証。全4組合せと24×18混在配置の計39,840辺画素が一致。実Chromiumで全4PNG保存・Canvas画素一致、編集画面受渡しと全4PNG書出し、390px幅、例外・HTTP失敗0。関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: 床差分の棚卸し

PR #75マージ後のmaster `7d6586cae74ea2e3d1f899f506b5c937bc1457ae` を基準に、[床差分の棚卸しr001](./floor-inventory-r001.md) を実施しました。両寸法とも石床3種類・木床1種類・ダンジョン床2種類。城内石床2種類は相互接続し、室内石床は別の接続系統です。最低数に対する不足は木床1種類・ダンジョン床1種類で、次は木床差分を追加します。素材管理66コレクションを保持し、通行・ゲーム適用・正式採用は別工程です。

6Manifest・392枠から基本床12PNGを集計し、壁・家具・階段等380枠を除外。RGBA重複0、原画3件の出典、自己反復・全36組合せ×2寸法の接続3,456辺画素、地域別混在見本、26ファイル再現を保存しました。室内石床と城内石床の不一致も数値・画像で残しています。新規画像生成・素材追加・既存素材変更はありません。実Chromiumで6コレクションの基本床全12PNG保存、選択・反復・地域配置Canvas、編集画面の全12PNG書出しを検証。ローカル関連Node111件・静的検査成功、GitHub全体CIはPRに記録します。

---

## 2026-10-07: 山差分candidate

PR #74マージ後のmaster `da8d1b82218de3091d5cabfe1b5deff57612e2e9` を基準に、[山差分r001](./mountain-variation-generated-r001.md) を制作・表示検証しました。既存山をバイト保持し、双峰と幅広い稜線の2種を追加。32px原稿・16px派生は各3種類の独立candidateです。素材管理66コレクション、次は石・木・ダンジョンの床差分の棚卸しです。通行・遭遇率・ゲーム適用・正式採用は別工程です。

新規生成2回・稜線の原画編集1回、既存2PNGバイト保持、英日プロンプト、9色減色・BOX縮小・外周固定と変更画素、35ファイル再現を保存。全9組合せと草原A/Bへの接続、24×18混在配置の計41,472辺画素が一致。実Chromiumで全6PNG保存・Canvas画素一致、編集画面受渡しと全6PNG書出し、390px幅、例外・HTTP失敗0を確認。ローカル関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: 砂漠差分candidate

PR #73マージ後のmaster `66155ad3594ebc13a9837fe34dfe2c3c29cd6738` を基準に、[砂漠差分r001](./desert-variation-generated-r001.md) を制作・表示検証しました。既存砂漠をバイト保持し、弧状砂丘1種を追加。32px原稿・16px派生は各2種類の独立candidateです。素材管理64コレクション、次は山差分の最低3種類です。通行・遭遇率・ゲーム適用・正式採用は別工程です。

新規生成1回、既存2PNGバイト保持、英日プロンプト、2色減色・BOX縮小・外周固定と変更画素、30ファイル再現を保存。全4組合せの上下・左右と24×18混在配置の計39,840辺画素が一致。実Chromiumで全4PNG保存・Canvas画素一致、編集画面受渡しと全4PNG書出し、390px幅、例外・HTTP失敗0を確認。ローカル関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: 森林差分candidate

PR #72マージ後のmaster `8a8cd809d21dfa80f9844399fa7f8046476eef16` を基準に、[森林差分r001](./forest-variation-generated-r001.md) を制作・表示検証しました。既存森林をバイト保持し、新規疎林1種を追加。32px原稿・16px派生は各2種類の独立candidateです。素材管理は62コレクション、次は砂漠差分の最低2種類です。通行・遭遇率・ゲーム適用・正式採用は別工程です。

新規生成1回、既存2PNGのバイト保持、英日プロンプト、6色減色・BOX縮小・外周補正と変更画素、30ファイル再現を保存。森林同士全組合せ、既存草原A/Bへの接続と24×18混在配置を検証しました。実Chromiumで全4PNG保存・Canvas画素一致・編集画面受渡しと4PNG書出し、390px幅、例外・HTTP失敗0を確認。ローカル関連Node111件と静的検査成功。GitHub全体CIはPRへ記録します。

---

## 2026-10-07: 草原差分candidate

PR #71マージ後のmaster `9da4f33acde8823de0926e142e05296bef66f891` を基準に、[草原差分r001](./grass-variation-generated-r001.md) を制作・表示検証しました。既存A/Bをバイト保持し、新規C/Dを追加。各寸法4ID、32pxは4種類・16pxはA/B同一のため3種類です。素材管理は60コレクション、次は森林差分の最低2種類です。素材P0の表示判定とゲーム適用・正式採用の別工程を維持します。

新規生成2回、既存4PNGのバイト保持、原画と英日プロンプト、色調整・縮小・外周補正と全変更画素、39ファイル再現を保存しました。全4IDの上下・左右と24×18混在配置の辺40,992画素が一致し、素材管理の全8PNG保存と画素一致、編集画面受渡し・PNG書出しを確認しました。ローカル既存関連Node111件と静的検査が成功しています。GitHub全体CIはPRで確認します。

---

## 2026-10-07: ワープ光4フレームcandidate

PR #70マージ後のmaster `5592d52bb757563ffd192e1f92b84925f1f26be4` を基準とし、まずHANDOFF冒頭のPR・commitを同期しました。続いて光のみの4コマを新規画像生成1回から32px原稿・16px派生へ変換し、200ms×4の800msループとして独立candidateに登録しました。静止転移マーカーは元PNGのハッシュを保持し、素材管理は58コレクションです。[制作記録](./warp-generated-r001.md) に原画・英日プロンプト・設定・53ファイル再現・5地域合成・ブラウザー検証を保存しました。

全8PNG保存、全コマCanvasと時間再生、光のみ／マーカーのみ／重ね表示、編集画面再生、390px幅の表示を確認しました。ローカル関連Node111件と静的検査が成功しています。転移先・発火条件・当たり判定・ゲーム適用・正式採用は別工程です。GitHub全体CIはPRで確認します。

---

## 2026-10-06: 篝火4フレームcandidate

2026-10-06 (JST) に [PR #69](https://github.com/TomTomYoung/DQ1Editor/pull/69) のmaster反映を確認しました。基準commitは `93f3d40102bb6cab3ab7603706f1fb2142151cb6` です。器付き篝火を画像生成→ドット化で32px原稿・16px派生の各4枚として制作しました。器・支持部を固定した150ms×4コマの600msループです。[篝火r001](./brazier-generated-r001.md) を参照します。素材管理は56コレクションです。素材P0の表示判定を保持し、次はワープ4フレームです。照明・ダメージ・接触・ゲームへの適用・正式採用は別工程です。

再生成47ファイル一致、器・支持部固定、透過と余白、全8PNG保存、全コマの選択・反復Canvas、600ms再生、5地域40位相合成と編集画面を検証しました。ローカルNode111件・静的検査成功。GitHub全体CIはPRへ記録します。

## 2026-10-06: 暖炉4フレームcandidate

2026-10-06 (JST) に [PR #68](https://github.com/TomTomYoung/DQ1Editor/pull/68) のmaster反映を確認しました。基準commitは `d4ea46a6b1c51c9ec0f93b22bb0cdd954e07c378` です。木床・石床の暖炉を4フレーム化し、32px/16px各32部材、各8ループを独立candidateとして登録しました。150ms×4コマで2×2部材が同期します。f0は既存暖炉と画素一致し、変更は炉内矩形だけです。[暖炉r001](./fireplace-generated-r001.md) を参照します。素材管理は54コレクションです。素材P0の表示判定を保持し、次は篝火4フレームです。照明・ダメージ・接触・ゲームへの適用・正式採用は別工程です。

再生成129ファイル一致、時間境界160件、床接続3,072画素、全64PNG保存、選択・反復各64件、組立4位相と編集画面の再生を検証しました。ローカルNode111件成功。全体CIはPRへ記録します。

## 2026-10-06: 松明4フレームcandidate

2026-10-06 (JST) に [PR #67](https://github.com/TomTomYoung/DQ1Editor/pull/67) のmaster反映を確認しました。基準commitは `37111d1656a591fec2e5b176b7ade3760b6c7ebf` です。P1の松明を画像生成→ドット化で32px原稿・16px派生の各4枚として制作しました。150ms×4コマの600msループ、固定支持部、5地域への透過合成、全PNG保存と編集画面再生を確認しました。[松明r001](./torch-generated-r001.md) を参照します。素材管理は52コレクションです。最小構成の素材P0表示判定を保持し、次は木床・石床の暖炉4フレームです。全素材はcandidateで、照明・ダメージ・接触・ゲームへの適用・正式採用は別工程です。

透明原画1枚を保存し、16色・支持部固定・二値透過・全4コマを検証しました。46ファイルの再現一致、全8PNG取得、選択・反復Canvas、600msループ、5地域の全位相合成、チップ編集画面、390px幅を確認。ローカル既存Node111件と静的検査成功。GitHub全体CIはPRへ記録します。

## 2026-10-06: 地形・状態の補足配置と素材P0表示判定

2026-10-06 (JST) に [PR #66](https://github.com/TomTomYoung/DQ1Editor/pull/66) のmaster反映を確認しました。基準commitは `77970603b6f344acc82c0f6fbd4a2e61ba770279` です。5地域×32px/16pxの補足配置10枚を追加し、主要terrain 14種、水4×沼3の全12組、床2種と開閉扉を検証しました。[地形・状態の補足配置r001](./terrain-state-maps-r001.md) と [表示ページ](../minimum-maps.html?set=terrain-state) を参照します。全64状態・位相とエディター往復8,160セルが一致しました。最小構成の素材P0はcandidateの表示検証範囲で充足と判定し、実ゲームの移動・イベント・正式採用は別工程とします。素材管理は50コレクションのままです。次はP1の松明4フレームです。

再生成96ファイル、22 ManifestとAtlas、参照元687ファイル、全辺136万3,200画素を検証しました。補足64状態・位相と静止export18件、既存最小構成40位相を実ブラウザーで確認。前回町の壁上段欠落も補正しました。ローカルNode111件・静的検査成功。GitHub CIはPRへ記録します。

## 2026-10-06: 5地域の最小構成表示マップ

2026-10-06 (JST) に [PR #65](https://github.com/TomTomYoung/DQ1Editor/pull/65) のmaster反映を確認しました。基準commitは `1a428d4fc8791e19e3a7cee861f3f2848bd94731` です。既存候補を組み合わせ、5地域×32px/16pxの表示マップ10枚を配置JSON・合成画像・エディター用JSONとして保存しました。[最小構成マップr001](./minimum-region-maps-r001.md) と [表示ページ](../minimum-maps.html) を参照します。素材管理は50コレクションのままです。40位相のCanvasとエディター往復2,520セルを検証しました。素材P0全体は、砂漠・沼・橋などの複合配置が未検証のため判定保留です。次は計画10.17の地形・状態補足配置を進めます。全素材はcandidateで、gameplayと正式採用は別工程です。

再生成63ファイル一致、22 Manifest・372参照元、10マップ×4位相の画素一致、20JSON取得、エディター往復全セル、390px幅を確認しました。ローカルNode111件・静的検査成功。部分checkoutのmonster画像欠落は個別記録し、全体CI結果はPRへ記録します。参照を保持する配置JSONと静止焼き込みの現行v1を分けて保存しました。

## 2026-10-06: 物体4枠と12用途の対応付け

2026-10-06 (JST) に [PR #64](https://github.com/TomTomYoung/DQ1Editor/pull/64) のmaster反映を確認しました。基準commitは `72f2dcbbef103ed37ab7c7a83530e85bf8a88a96` です。宝箱閉・開、転移マーカー、汎用イベント物体を32px原稿・16px派生の各4枚として制作しました。既存の看板・扉・階段8用途の参照を合わせ、物体12用途を対応付けました。詳細は [物体r001](./objects-generated-r001.md) を参照します。素材管理は50コレクションです。最小人物40歩行枠を保持し、この物体バッチ完了時の次工程は5地域の最小構成マップ検証でした。全素材はcandidateで、報酬・開封状態・転移先・イベント発火・正式採用は別工程です。

原画3枚から新規4枠を制作し、再生成44ファイルの一致、24色・二値透過・宝箱下部の一致を確認しました。各寸法20通りの既存参照を検証し、全8PNG保存、選択・反復Canvas、静的配置見本、編集画面、390px幅を確認しました。ローカルNode111件と静的検査は成功しています。GitHub全体CI結果はPRに記録します。

## 2026-10-06: 僧侶・治療役の歩行candidateと最小人物40枠

2026-10-06 (JST) に [PR #63](https://github.com/TomTomYoung/DQ1Editor/pull/63) のmaster反映を確認しました。基準commitは `1c0131e68e10f8f7b5e2c992196561352037288a` です。僧侶・治療役priest_healerの4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。透過・4ループ・既存4人物と5地域の比較を保存し、素材管理は48コレクションです。詳細は [僧侶・治療役歩行r001](./priest-generated-r001.md) を参照します。最小NPC4役と主人公の40歩行枠が各寸法で揃いました。この僧侶バッチ完了時の次工程は物体12用途の参照整理と不足4枠でした。全素材はcandidateで、移動AI・会話・治療サービス・正式採用は別工程です。

初回原画の背面歩行の足が交替しない点を生成編集1回で修正し、修正原画から8コマを切り出しました。16色・二値透過・足元・頭部固定・裾と足の差を確認しています。再生成90ファイルの一致、全PNG保存、4ループの切替境界80件、素材管理・編集画面での全方向再生、最小5人物の全10コレクションを検証しました。ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRに記録します。

## 2026-10-06: 商人の歩行candidate

2026-10-06 (JST) に [PR #62](https://github.com/TomTomYoung/DQ1Editor/pull/62) のmaster反映を確認しました。基準commitは `838dfc5001961239e54aa43934e79a7f9ef463ec` です。商人merchantの4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。透過・4ループ・主人公と村人と兵士および5地域の比較を保存し、素材管理は46コレクションです。詳細は [商人歩行r001](./merchant-generated-r001.md) を参照します。この商人バッチ完了時の次工程は僧侶・治療役の歩行8フレームでした。全素材はcandidateで、移動AI・会話・売買サービス・正式採用は別工程です。

原画1枚から8コマを切り出し、16色・透過・足元・革袋の左右・頭部固定を検証しました。各寸法8PNG、主人公・村人・兵士との比較、5地域への合成、4ループと切替境界80件、全PNG保存、両編集画面の全方向再生を確認しました。ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRに記録します。

## 2026-10-06: 兵士の歩行candidate

2026-10-06 (JST) に [PR #61](https://github.com/TomTomYoung/DQ1Editor/pull/61) のmaster反映を確認しました。基準commitは `3b4354e9117b9cdcaa491a3507d43b3bd3012020` です。兵士soldier_guardの4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。透過・4ループ・主人公と村人および5地域の比較を保存し、素材管理は44コレクションです。詳細は [兵士歩行r001](./soldier-generated-r001.md) を参照します。この兵士バッチ完了時の次工程は商人の歩行8フレームでした。全素材はcandidateで、巡回AI・通行制御・会話・戦闘・正式採用は別工程です。

原画1枚から8コマを切り出し、16色・透過・足元・装備の余白・頭部固定を検証しました。各寸法8PNG、主人公・村人との比較、5地域への合成、4ループと切替境界80件、全PNG保存、両編集画面の全方向再生を確認しました。ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRに記録します。

## 2026-10-06: 村人の歩行candidate

2026-10-06 (JST) に [PR #60](https://github.com/TomTomYoung/DQ1Editor/pull/60) のmaster反映を確認しました。基準commitは `fc56cd4719f599dbcc133ab017ca7ebe444a3b09` です。村人の4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。villager枠をvillager_maleへ割り当て、透過・4ループ・主人公と5地域の比較を保存しています。素材管理は42コレクションです。詳細は [村人歩行r001](./villager-generated-r001.md) を参照します。この村人バッチ完了時の次工程は兵士の歩行8フレームでした。全素材はcandidateで、NPC移動AI・会話・サービス処理・正式採用は別工程です。

原画2版から8コマを切り出し、共通16色・透過・足元・頭部固定を検証しました。各寸法8PNG、主人公との並列比較、5地域への合成、4ループと切替境界80件、全PNG保存、両編集画面の全方向再生を確認しました。ローカルNode非monster範囲111件と静的検査は成功しています。GitHub全体CI結果はPRに記録します。

## 2026-10-06: 主人公の歩行candidate

2026-10-06 (JST) に [PR #59](https://github.com/TomTomYoung/DQ1Editor/pull/59) のmaster反映を確認しました。基準commitは `61b7e07b1b4dd6dbd23185f44bcdd97bb8f7a966` です。主人公4方向×2歩行フレームを32px原稿・16px派生の各8枚として制作しました。透過PNG、各方向180ms×2コマの4ループ、5地域の実寸比較を保存し、素材管理は40コレクションです。詳細は [主人公歩行r001](./hero-generated-r001.md) を参照します。透過アニメーションで配置見本に残像が出る問題も修正しました。この主人公バッチ完了時の次工程は村人の歩行8フレームでした。全素材はcandidateで、人物操作・衝突・正式採用と既存マップ切替は別工程です。

原画2版から8コマを切り出し、共通16色・透過・足元・頭部固定を検証しました。各寸法8PNG、5地域の比較PNG/GIF、歩行GIF、4ループと切替境界80件、全PNG保存、両編集画面で全4方向の再生を確認しました。ローカルNode非monster範囲111件と静的検査は成功しています。透過配置の残像を再現・修正し、Python回帰テストを追加しました。GitHub全体CI結果はPRに記録します。

## 2026-10-06: ダンジョンの最低部材candidate

2026-10-06 (JST) に [PR #58](https://github.com/TomTomYoung/DQ1Editor/pull/58) のmaster反映を確認しました。基準commitは `50d53d9cb954f58f46fc4893bf89a4be39d470d5` です。ダンジョンの最低9用途を、新規生成原画2枚と既存原画5枚の再利用から32px原稿・16px派生の各52枚へ展開しました。壁と結界は独立した各16形状の自動接続、床2種、開閉扉、床別の上下階段を含み、素材管理は38コレクションです。詳細は [ダンジョンの最低部材r001](./dungeon-generated-r001.md) を参照します。このダンジョンバッチ完了時の次工程は主人公の歩行8フレームでした。全素材はcandidateで、通行・接触・階段遷移、正式採用と既存マップ切替は別工程です。

原画と英日プロンプト、変換条件、4組の階段再組立て、245,760画素の接続比較、壁と結界のブラシ検証を保存しました。ブラウザー検証と全体CIの結果は制作記録およびPRに記録します。

## 2026-10-06: 城内の最低部材candidate

2026-10-06 (JST) に [PR #57](https://github.com/TomTomYoung/DQ1Editor/pull/57) のmaster反映を確認しました。基準commitは `b76c04fb646729acdabe3381e3095a88561bfb3e` です。城内の最低12用途を、新規生成原画5枚と室内原画5枚の再利用から32px原稿・16px派生の各72枚へ展開しました。壁16形状の自動接続、床2種、開閉扉、柱・玉座・上下階段・延長手すり・矩形絨毯を含み、素材管理は36コレクションです。詳細は [城内の最低部材r001](./castle-generated-r001.md) を参照します。この城内バッチ完了時の次工程はdungeonの最低9用途でした。扉と床別物体は手動配置のcandidateで、通行・接触・階段遷移、正式採用と既存マップ切替は別工程です。

新規原画5枚・英日プロンプト・再利用5原画への参照・アルファマスク・変換・補正記録を保存しました。12組の物体再組立て、206,688画素の接続、壁ブラシ16maskと配置の正順・逆順を確認しました。実HTTP・Chromiumで全144PNGの選択・反復Canvas、配置全画素、32PNG取得、編集画面への各72枚・自動接続1定義、原画出典URL、390px幅の横はみ出し0を確認しました。ページ例外・HTTPエラー0、ローカルNode非monster範囲111件と静的検査も成功しています。GitHub全体CIの結果はPRへ記録します。

この城内バッチ完了時の次工程はdungeonの最低9用途でした。多方向扉、縦手すり、追加装飾、人物との実寸比較、通行・接触・階段遷移、正式採用は後続です。

## 2026-10-06: 室内の最低部材candidate

2026-10-06 (JST) に [PR #56](https://github.com/TomTomYoung/DQ1Editor/pull/56) のmaster反映を確認しました。基準commitは `959844f712e9e3f93421025031c0db99c29f1643` です。室内の最低13用途を生成原画12枚から32px原稿・16px派生の各72枚へ展開しました。木床・石床それぞれの壁8形状と開閉扉、家具7用途を含み、素材管理は34コレクションです。詳細は [室内の最低部材r001](./interior-generated-r001.md) を参照します。この室内バッチ完了時の次工程はcastleの最低12用途でした。矩形室内の手動配置用candidateで、通行・接触・遷移、正式採用と既存マップ切替は別工程です。

原画12枚・英日プロンプト・アルファマスク・材質別の階調処理・切出し・変換・接続補正・出典IDを保存しました。5室の見本、扉2状態、14組の床別家具再組立て、222,624画素の接続を確認しました。実HTTPとChromiumで全144PNGの選択・反復Canvas、配置全画素、32PNG取得、編集画面の各72枚、390px幅の横はみ出し0を確認しました。ページ例外・HTTPエラーは0です。

今回のローカルNode非monster範囲と静的検査、GitHub CIの結果はPR本文と検証記録へ記録します。矩形室内と北壁扉の手動配置で、暖炉は静止画です。既存の町・フィールド・モンスターと既定マップは保持しています。

## 2026-10-05: 町の最低部材candidate

PR #55マージ後のmaster `2159c239ed720726a97a4d7836fc1e7ff4284e36` を基準に制作しました。町の最低18用途を、32px原稿・16px派生の独立candidateとして制作しました。各158枚、代表110枚、水16アニメーション、4種類の4近傍autotileを持ちます。各89枚を生成フィールド統合から再利用し、残り69枠は新規生成からの展開65枠と既存原画の木の再処理4枠です。素材管理は32コレクションです。

原画14枚・英日プロンプト・マスク・変換・出典を保存しました。建物5棟と町内配置、全道路・柵・扉状態・水位相の1,492,560画素の接続、素材管理の全316画像と40PNG取得、編集画面の全定義を検証しました。ローカルNode111テスト・静的チェックは成功しています。詳細は [町の最低部材r001](./town-generated-r001.md) を参照します。

この町バッチ完了時の次工程はinteriorの最低13用途でした。町の追加装飾、建物の自動接続ブラシ、通行・入場・サービス処理、正式採用・既存マップ切替は別工程です。

## 2026-10-05 生成フィールド統合candidate

PR #54マージ後のmaster `d79bfd0e6793c80cc63afca3fa97e6d583228c84` を基準に制作しました。生成版フィールドを32px原稿・16px派生の独立candidateへ統合しました。各172枚、代表94枚、31アニメーション、2種類の4近傍autotileを持ちます。344PNG中341枚は元ファイルと同一で、森と山の外周調整だけを別派生として記録しました。出典とID対応、全位相の接続、素材管理と編集画面を検証し、素材管理は30コレクションです。

508依存ハッシュと出典ID対応を保存し、55の同一画素対応と13の旧候補を区別しました。静止橋と隣接水4位相、沼全9位相組合せ、48×36配置の水4×沼3状態を含め、保証対象2,112,384画素が一致しました。3,600msの配置GIFと12状態PNGを保存しています。

素材管理の全344選択・反復表示、31アニメーション全コマ、同時再生、22PNG取得、編集画面への各172枚・31定義・2自動接続を確認しました。ページ例外・HTTPエラー0、390px横はみ出し0pxです。ローカルNode111テストと静的チェックも成功しました。詳細は [生成フィールド統合r001](./overworld-integrated-generated-r001.md) を参照します。

この統合時点の次工程はtownの最低部材でした。内部の建築部材、角の岸・橋下の水アニメーション・corner型自動ブラシ、正式採用・既存マップ切替は別の残課題です。

以下は過去時点の履歴です。現在の次作業と素材管理件数は、この先頭節と制作計画を参照してください。

## 2026-10-05 町・城・洞窟の入口用途と生成候補

PR #53マージ後のmaster `91ad5072c0a81c470c4db51528528038501f75e3` を基準に制作しました。町・城・洞窟の入口候補を整理しました。町は3棟の新規生成、城は比較版の草地外周だけ調整、洞窟は比較版を再利用しています。32px・16px各6枚は入口3枚・草地A/B・比較用の民家です。独立2コレクションを加え、素材管理は28コレクションです。

新しい町は組込みimage_genで1原画を生成し、BOX32・共通16色・BOX16で変換しました。城は32pxの草地外周7画素・16pxの1画素だけを調整しました。洞窟・草地A/B・民家の両寸法8PNGは比較版とバイト一致します。旧入口と比較版は保持し、単独の民家を町入口に割り当てていません。

全12PNG、草地との28,416画素の接続、16pxの用途判別、素材管理の全12選択・反復表示と配置の画素一致、8PNG取得、編集画面への各6枚の受け渡しを確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0です。ローカルNode111テストと静的チェックが成功しました。保存物と検証は [生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md) を参照します。

次は生成版フィールドの統合です。出典とID対応を保った寸法別の統合candidateへ進み、内部の町・城・ダンジョン部材、入口のゲーム遷移設定、正式採用・既存マップ切替は別工程として残します。

以下は過去時点の履歴です。現在の次作業と素材管理件数は、この先頭節と制作計画を参照してください。

## 2026-10-05 生成草／沼境界15ループ

PR #52マージ後のmaster `a4c2f7e72b49ad57d63c04abcad79554a4691327` を基準に制作しました。草／沼の境界14形状と接続用全面沼を300ms×3コマへ展開しました。各寸法47枚は、境界の追加28枚、既存沼位相の接続調整2枚、静止f0・草地の再利用17枚です。32px原稿・16px派生の独立2コレクションを追加し、素材管理は26コレクションです。

組込みimage_genを11回使用し、8原画を採用、縮小時の位相差不足を修正した初稿3枚も保持しました。静止f0・水面／固定マスク・草・泥・葦・外周を維持し、全位相412,704画素の辺照合、両寸法15ループの3コマ差、対角両水面の変化、f2→f0を検証しました。

素材管理の全90コマ表示・配置全体の連続再生・代表30PNG取得、編集画面への各47枚・15定義の受け渡しと対角ループ再生を確認しました。原画・英日プロンプト・全変更画素・再現設定・ループGIF・検証記録は [生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md) を参照します。次は町・城・洞窟の入口用途の整理です。既存マップ適用と正式採用は未実施です。

以下は過去時点の履歴です。現在の次作業と素材管理件数は、この先頭節と制作計画を参照してください。

## 2026-10-05 生成草／沼静止境界14形状

PR #51マージ後のmaster `b0896f3a134b94ec5c26c5cc5706c4b5a0143c3b` を基準に制作しました。草／沼の静止境界14形状を生成 → ドット化で制作しました。各寸法17枚は境界14枚、全面沼の接続調整1枚、既存草地A/Bの2枚です。32px原稿・16px派生を独立2コレクションへ登録し、素材管理は24コレクションです。

両寸法の全対応辺と24×18配置の46,368画素、四隅トポロジー、16pxでの草・土・水面との判別、保存原画からの再現を確認しました。全面沼f0は外周の32px162画素・16px36画素を調整した別候補です。元の沼と本体3コマは保持しました。水面・固定マスクを保存し、追加位相は未制作として管理します。

原画・英日プロンプト・変換設定・全変更画素・PNG/Manifest/Atlas・実ブラウザ検証は [生成草／沼静止境界r001](./overworld-grass-swamp-generated-r001.md) を参照します。素材管理の全34枚と配置の画素一致、代表10PNGの取得、各17枚の編集画面への受け渡しを確認しました。次は草／沼境界の追加位相f1/f2です。正式採用と既存マップへの適用は未実施です。

以下は過去時点の履歴です。現在の次作業と素材管理件数は、この先頭節と制作計画を参照してください。

## 2026-10-05 生成草／砂漠境界14形状

PR #50マージ後のmaster `cde31d9523f29c125cfc00814f5f84b001f60d0e` を基準に制作しました。草／砂漠境界14形状を生成 → ドット化で制作しました。32px・16px各17枚は境界14枚、全面砂漠の接続調整1枚、既存草地A/Bの2枚です。四隅指定の手動配置用candidateとして独立2コレクションを追加し、素材管理は22コレクションです。

全対応辺と24×18配置の46,368画素照合、両寸法の四隅トポロジー、16pxで土と砂漠の判別、原画からの再現を確認しました。既存砂漠32pxの接続補正は外周16画素で、16pxは元候補と画素一致します。原画・英日プロンプト・設定・全変更画素・PNG/Manifest/Atlas・検証記録は [生成草／砂漠境界r001](./overworld-grass-desert-generated-r001.md) に保存しています。素材管理の全34枚と配置の画素一致、代表10PNG取得、各17枚の編集画面への受け渡しを確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0pxです。ローカルNode111テストと静的チェックが成功しています。次は草原と沼の静止f0境界です。既存マップへの自動採用は行っていません。

以下は過去時点の履歴です。現在の次作業と素材管理件数は、この先頭節と制作計画を参照してください。

## 2026-10-05 PR #49マージ確認とdocの同期

[PR #49](https://github.com/TomTomYoung/DQ1Editor/pull/49) はmasterへマージ済みです。確認基準commitは `d28c50c2b4648184f9e83139501916bc7041a0d0`。草／土境界までの制作済みcandidate、素材管理20コレクション、次の草／砂漠境界をREADME・TODO・HANDOFF・不足一覧・制作計画・素材管理説明へ揃えました。今回の変更はdocのみです。

PR #49のhead `6680152af7aebbff5b8cc7d230c9b695697c2485` では [Node tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37207500254) と [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37207500241) が成功しています。制作記録にも結果へのリンクを追記しました。

次は草原と砂漠の境界、その後は草原と沼の境界です。草／土は手動配置用で、corner型自動ブラシは未実装です。角の岸・1マス橋・橋下の水アニメーション、正式採用、生成版への既存マップ切替は未実施として残します。以降の制作日別記録にあるコレクション数や「次」は、その制作時点の履歴です。現在の作業順はこの節と [制作計画](./asset-production-plan.md) を参照してください。

## 2026-10-04 生成草／土境界14形状

PR #48マージ後のmasterを基準に、外角・直線・内角・対角の4原画を生成し、回転派生で境界14形状を制作しました。全面土は比較版の外周2pxを調整した別候補、草地A/Bは既存画素を保持しています。32px/16px各17枚を独立candidateコレクションへ登録し、素材管理は合計20コレクションです。

NW1/NE2/SE4/SW8の四隅16状態を使い、共有する角の材質が一致する辺を手動で接続します。現行のN/E/S/W自動接続ブラシへは登録していません。16pxの形状判別・対角の土領域分離・既存16色への整合、全対応辺と24×18配置の46,368画素照合、全34枚のブラウザ画素と編集画面への受渡しを確認しました。原画・英日プロンプト・辺補正の全変更・再現スクリプト・PNG/Manifest/Atlas・検証は [生成草／土境界r001](./overworld-grass-dirt-generated-r001.md) に保存しています。既存マップへの自動採用は行っていません。次は草原と砂漠の境界です。

## 2026-10-04 生成沼アニメーションの追加2フレーム

PR #47マージ後のmasterを基準に、沼の原画を組込み画像生成で2回編集し、f1/f2を追加しました。f0は生成補完r001の既存候補と画素一致です。32px/16px各3枚を独立candidateコレクションへ登録し、素材管理は合計18コレクションです。各300ms、3コマ900msでループします。

水面マスクを固定し、土・草・外周を維持しました。16pxで各遷移4〜6画素が変わり、3つの水たまりすべてに動きが残っています。全9位相組合せと9×7配置の16,704回の接続画素照合、GIF復号、素材管理と編集画面での3コマ再生を確認しました。原画・英日プロンプト・設定・マスク・全変更画素・PNG/Manifest/Atlas・検証記録は [生成沼アニメーションr001](./overworld-swamp-animation-generated-r001.md) に保存しています。既存マップへの自動採用は行っていません。次は草原と土の境界です。

## 2026-10-04 生成橋端部4方向

PR #46マージ後のmasterを基準に、北岸・西岸の原画2枚から生成→ドット化し、南岸・東岸を反転派生して端部4方向を追加しました。32px/16pxの独立candidateコレクションは各14枚（新規端部4、横橋接続調整1、既存配置補助9）です。比較版横橋の16px左右端1箇所の差を、派生32pxの8画素調整で解消し、原版を保持しています。

道路の全対応出口、橋中間部、直線岸、川幅3/5/7マスの6区画を両寸法で確認し、53,952回の接続画素照合が通過しました。素材管理で全28枚の表示画素、端部と横橋派生のPNG取得、配置見本、編集画面への受渡しを確認しています。原画・英日プロンプト・幅合わせ・合成・反転・全変更画素・再現手順は [生成橋端部r001](./overworld-bridge-generated-r001.md) に保存しました。素材管理は16コレクションです。既存マップへの自動採用は行っていません。次は沼の追加2フレームです。

## 2026-10-04 生成道路の不足12形状

PR #45マージ後のmasterを基準に、孤立路・北端・北東南T字の原画を生成し、比較版4形状と合わせて道路16形状へ展開しました。新しい形状枠は12、既存形状の接続調整版は4です。比較版は元のまま保持しています。32px/16pxの独立candidateコレクションに各17枚（道路16+再利用草地1）と4近傍autotileを登録しました。

画像の土領域から出口方向を検査し、接続可能な組合せと草地境界13,824画素を照合しました。全16形状入り配置、素材管理での全32枚の画素一致、PNG取得、編集画面への受渡しを確認しています。原画・英日プロンプト・接続補正・全変更画素・再現手順・検証を [生成道路r001](./overworld-road-generated-r001.md) に保存しました。次は橋端部と道の接続、沼追加2フレームです。

## 2026-10-04 生成水際アニメーション48枠

PR #44マージ後のmasterを基準に、水面原画を3回編集し、固定した岸へ展開してf1〜f3の48枠を追加しました。f0を再利用して16形状×4フレームを揃え、32px/16pxの独立candidateコレクションを追加しました。各65枚のうち水系64枚、表示補助の草地1枚です。16定義は180ms×4、720msのループです。

全16形状の岸・外周固定と4コマの差、79,872画素の接続、素材管理での128コマと3×3反復の画素照合、自動再生の配置画素、編集画面の再生を検証しました。静止版を含む先行バッチと既存マップは保持しています。次は道路の残り12形状、橋端部、沼追加2フレームです。原画・英日プロンプト・再現条件・GIF・検証は [制作記録](./overworld-shoreline-animation-generated-r001.md) を参照します。

## 2026-10-04 生成水際の静止16形状

PR #43マージ後、水面と北側の岸の原画から、水際15形状と全面水1形状の静止f0を制作しました。32px/16pxのcandidateを素材管理へ追加し、4近傍autotile各1定義、実際のブラシでの16マスクと配置見本、辺の接続を検証しました。各表示17枚のうち1枚は既存草地の再利用です。岸を固定して後から水面を動かすための領域マスクも保存しました。この時点で残っていたf1〜f3の48枠は、上記の後続バッチで制作済みです。詳細は [生成水際r001](./overworld-shoreline-generated-r001.md) を参照します。

## 2026-10-04 生成フィールド補完r001

砂漠・沼静止画・縦橋中間部・結界を生成→ドット化し、32px原稿4枚と16px派生4枚をcandidateとして素材管理へ追加しました。原画・英日プロンプト・変換設定・再現コード・個別PNG・Manifest/Atlas・画素とブラウザ検証を保存しました。比較4セットと既定マップは保持しています。次は水際・道路の残り12形状・橋端部・沼の追加フレームです。詳細は [制作・検証記録](./overworld-generated-r001.md) を参照します。

## 0. 引継ぎ入口

最初に `doc/HANDOFF.md` を読みます。

現在のcode track:

- Track A: unified editor
- Track B: monster asset pipeline
- Track C: tileset / map chip / atlas editor

加えて、monster素材が完成したため **content-production素材制作フェーズ** を開始できます。

素材制作正本:

```text
doc/asset-production-plan.md
```

---

## 1. Track A — unified editor

主要実装:

- PR #29: image mode
- PR #30: asset browser / quantization / palette / selection / transform / image→layer
- PR #31: unified map v2 / migration / validation
- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync
- PR #33: unified export / preview handoff / migration preview / import application plan
- PR #38: gameplay/visual actual apply + browser integration + apply tests

現在:

```text
index/editor state
  ↓
forward adapter
  ↓
unified v2
  ↓
JSON export / preview
  ↓
migration preview
  ↓
target別 application plan
  ↓
gameplay state apply   完了
  ↓
visual state apply     完了
  ↓
visual map/cell JSON v2 non-destructive round-trip   ← 次
```

次:

1. visual map/cell JSON v2 non-destructive round-trip
2. editor visual DTOのpure serialize/parse/validate
3. map/cell v2 save/load UI
4. legacy v1 backward compatibility
5. CELL layer metadata/current-layer round-trip
6. unified import/export UX整理

---

## 2. Track B — monster asset pipeline

### 2.1 pixel-art正式状態

```text
production roster  40
approved            40 / 40
rejected             0 / 40
current revision    r001 × 40
r002+                 0
large/640            40 / 40
```

### 2.2 high-detail rendered状態

```text
rendered high-detail  40 / 40  完了
remaining              0
```

正本:

```text
assets/monsters/rendered/manifest.json
doc/monster-rendered-640.md
```

最終manifest:

```text
count = 40
```

最終manifest更新commit:

```text
55e775af4a2255c6dac0c7b9dc2c7b6d31b23eef
```

Node tests workflow run #139 (`34226508045`) success。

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

`large/640` と `rendered/640` は別物です。

roster未割当extras:

```text
ember_imp_variant.png
plague_moth_shaman.png
```

勝手にproduction IDへ割り当てません。

### 2.3 revision基盤

```text
src/monster-revision.mjs
scripts/monster-revision.mjs
doc/monster-revision-workflow.md
```

ユーザーが新版を明示採用した個体だけr002+へ進めます。

rendered差し替えとpixel-art revision昇格は別処理です。

### 2.4 editor source UX

現在のMonsters browser source:

```text
approved
working/generated
large640
```

`rendered640` はまだsource selectorへ統合していません。

monster asset自体は40/40完成しているため、rendered selector統合は必要になった時点で別実装します。

---

## 3. Track C — tileset / map chip / atlas editor

状態: **C0〜C7主要機能実装済み。spec-gap hardening未完。**

- #34 C0 model / validation / legacy adapter
- #35 C1 slicer / deterministic packer / atlas core
- #36 C2 UI + C3 pixel editor baseline + C4 manifest consumer baseline
- #37 C5 compact/bundle + C6 animation + C7 autotile、およびC2〜C4拡張

Track C runtime基準:

```text
0f959dc57a8054a36a87af0c42dd3d875ab15005
```

未完 / hardening対象:

- stable ID allocator永続化 / deleted ID非再利用
- blank tile add
- usage/reference state unknown時のdelete拒否
- 複数map横断のreference safety境界
- atlas drag move
- atlas resize / row-column append / empty-slot系
- slicer高度optionの一部
- browser smoke/E2E

次は **post-PR37 spec-gap hardening**。C0〜C7を再実装しません。

---

## 4. 素材制作フェーズ — 新しい直近content task

monster 40体が完成したため、次のvisual bottleneckはmap chipです。

正本:

```text
doc/asset-production-plan.md
```

旧フィールド `overworld` は16×16pxが86枚あり、水際16形状×4フレームと沼3フレームも含みます。素材管理はPR40、30×20デフォルトマップの一括読込はPR41まで反映済みです。

2026-10-04に、同じ16種類を画像生成からドット化する方法とAIPaint直接作画で比較し、両方式の32px版と16px派生を `assets/tilesets/method-comparison-r001/` に保存します。今後の主な制作方式はユーザー指示により画像生成からのドット化です。比較素材は4collectionから選択できます。

比較と各方式の制作手順は [map-chip-method-comparison.md](./map-chip-method-comparison.md)、素材別の残件は [asset-missing-list.md](./asset-missing-list.md) を参照します。旧86枚と比較4セットはいずれもcandidateで、制作方式の決定は正式採用やゲーム内切替を意味しません。

次に作る順:

```text
1. 生成版overworldの不足地形・用途・道と橋の接続を補完
2. 生成版の水際・水面・沼アニメーション（旧AIPaint版は制作済み）
3. town minimal tileset
4. interior minimal tileset
5. castle minimal tileset
6. dungeon minimal tileset
7. hero 4方向×2歩行frame
8. NPC minimum 4 archetype
9. chest / sign / door / stairs / shop / inn / healer object
10. terrain/floor/wall variation
11. UI minimum set
12. battle backgrounds / effects
```

### 4.1 最優先map chip

旧AIPaint版にあるOverworld P0の基本地形:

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

既存フィールドのlogical tile sizeは `16×16` です。比較32px版の保存だけで既存寸法を切り替えません。

生成版の水際はbitmask-4 16形状、水面・沼のフレーム追加を優先します。新方式では未完成ですが、旧AIPaint86枚には水際と水面の4フレーム、沼3フレームがあります。

### 4.2 その次のtileset

```text
town
castle
dungeon
interior
```

P0完了条件は、overworld / town / castle / dungeon / interiorの5種をplaceholderなしで最低1 mapずつ作れることです。

---

## 5. tests / CI

恒久workflow:

```text
.github/workflows/node-tests.yml
```

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

直近確認:

```text
run #111 33963398550 success  PR #38 merge後 / 116 tests pass
run #126 34026542614 success  rendered画像リネーム後
run #129 34032218833 success  rendered 19/40時点
run #139 34226508045 success  rendered 40/40 manifest完成
34741281603 success  2026-09-13 master Node/static checks
34741235129 success  2026-09-13 Asset library HTTP Chromium integration
```

---

## 6. 次作業

### 素材を作る場合 — 現在の推奨

画像生成からドット化する方式で、[不足台帳](./asset-missing-list.md) の生成版フィールド不足を補います。その後、まだ独立した素材セットのない町・室内・城・ダンジョンへ進みます。既存の86枚を未制作としてやり直しません。

詳細:

```text
doc/asset-production-plan.md
```

素材は1 chip = 1 source PNGを基本にし、Track Cでmanifest / atlasへpackします。

### Track Aへ切り替える場合

visual map/cell JSON v2 non-destructive round-tripを進めます。

### Track C codeへ切り替える場合

post-PR37 spec-gap hardeningを進めます。

### Track Bへ戻る場合

monster新版の明示差し替えが発生した個体だけrevision workflowを使います。

切替:

```text
map chip / tileset素材制作 → doc/asset-production-plan.md
tileset editor code         → Track C
unified / import            → Track A
monster revision            → Track B
```
