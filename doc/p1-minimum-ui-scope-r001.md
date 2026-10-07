# P1最低条件の再確認とUI初回制作範囲 r001

確認日: 2026-10-08 (JST)。基準はPR #84反映後のmaster `5b8f53bd856a67533c238d1632474499fc7c68fc`、Git tree `82149162bbee9d2a080f2e99dadbc5fcf6237559` です。HANDOFFの基準同期を先行commitにしました。

**制作計画のP1最低candidate条件は、各素材の接続・配置制約を明示した範囲で充足しています。** 室内壁は同じ床の両側に置く間仕切り16状態で、旧外周壁の自動化を含みません。全地域の追加差分、正式採用、ゲーム適用の完了とは分けて判定します。次はP2 UI最低5用途を `ui-basic-generated-r001` として制作します。

この回は制作計画10.35の棚卸し・制作範囲確定です。画像生成・新しいUI素材・catalog追加・アプリ実装は0件、素材管理76コレクションを保持しました。

## 基準と照合範囲

記録は `assets/production/p1-minimum-ui-scope-r001/` に保存しています。[scope.json](../assets/production/p1-minimum-ui-scope-r001/scope.json)に期待値、[inventory.json](../assets/production/p1-minimum-ui-scope-r001/inventory.json)に実ID・rule・フレーム時間・画素ハッシュを記録しました。

- 全76コレクションのManifestを基準へ照合し、75 tilesetのvalidation・semantic round-tripを確認。残り1件はmonster collectionです。
- 対象860PNGをデコードし、寸法とRGBA、対応Atlas領域の一致を検査しました。
- [依存記録](../assets/production/p1-minimum-ui-scope-r001/source-dependencies.json)の1,068ファイルを基準Git blob・バイト数・SHA-256で固定しました。原画全件の再生成・再デコードではありません。
- repositoryの36個のHTML/srcファイルを読み、現行UIの描画方法・素材ローダー・sample形式を調べました。6,166 blobを含む完全Git treeで `assets/ui/` の素材がないことも確認しました。
- 基準時の制作計画と不足台帳は `source/` に複製し、今回の文書更新後も同じ入力で再検査できます。

## P1最低candidateの判定

| 項目 | 確認できた内容 | 制約 |
| --- | --- | --- |
| 水際 | 16形状×4コマ、180ms×4 | 斜め内角・角の岸や橋下の動作は別設計 |
| 道路 | フィールド16形状、町の土道/石道各16形状 | 異なる道路系統の自動接続ではない |
| 城内・ダンジョン基本壁 | 各16形状 | 各rule内の接続 |
| 室内壁 | 木床・石床の間仕切り各16形状 | 同じ床内で旧外周/扉/別床と1セル以上空ける |
| 沼 | 全面3コマ、草/沼境界15ループも3コマ | 各300ms、900msループ |
| 松明・篝火 | 各4コマ | 各150ms、600msループ |
| 暖炉 | 床2種×2×2部材×4コマ | 部材を同期再生。8定義を8種類の暖炉と数えない |
| ワープ | 光のみ1セル、4コマ | 200ms×4、800ms。静止マーカー・ゲーム遷移と分離 |
| 壁損傷・苔 | 城内・ダンジョン各16形状×2寸法 | 町/室内への全展開は最低条件へ追加しない |

定義の検査数は28 autotile、主要6動作と草/沼境界の計86 animationです。再利用した基本壁を含む登録定義数であり、独立した用途の種類数ではありません。

| 地形・床 | 最低数 | 32pxの実種類 | 16pxの実種類 |
| --- | ---: | ---: | ---: |
| 草原 | 3 | 4 | 3 |
| 森林 | 2 | 2 | 2 |
| 砂漠 | 2 | 2 | 2 |
| 山 | 3 | 3 | 3 |
| 石床 | 2 | 3 | 3 |
| 木床 | 2 | 2 | 2 |
| ダンジョン床 | 3 | 3 | 3 |

草原16pxの同一RGBAの2IDを別種類へ数えません。石床は室内1種と城内2種で、全3種が同じ接続系統という意味ではありません。上限までの追加、床付き家具、各アニメーションコマを最低種類数へ加算していません。

室内の旧17壁部材は手動外周として保持し、床・扉等を含む24部材/寸法が新間仕切りcollectionへバイト一致で再利用されていることも確認しました。厚壁、室内外推論、異rule接続、町/室内の損傷・苔、新しい窓/扉合成、追加NPC・装飾、正式採用/ゲーム適用は持ち越します。

## 現行UIのconsumerと共用判断

[consumer-inventory.json](../assets/production/p1-minimum-ui-scope-r001/consumer-inventory.json)に調査結果、[consumer-contract.json](../assets/production/p1-minimum-ui-scope-r001/consumer-contract.json)に実コードの照合箇所を保存しました。

| 用途 | 現状 | 初回素材の役割 |
| --- | --- | --- |
| 9分割ウィンドウ枠 | HTML/CSSのパネル。画像9sliceローダーなし | ゲーム用枠のcandidate。エディタパネルは置換しない |
| cursor | CSS pointer/crosshair、ツールの選択表示 | 右向きのメニュー項目指示。OSマウスカーソルではない |
| 上下矢印 | native scroll/select等。専用画像未登録 | リストに続きがある表示。native controlは置換しない |
| selection_marker | Canvas strokeRectとCSS outline、エディタの一時選択状態 | ゲーム用対象/セルの中空マーカー。選択ロジックと分離 |
| 表示・保存 | 固定寸法のtileset PNG/Atlasを素材管理・編集画面で扱える | 各13枚を既存tileset形式で登録可能 |
| 配置sample | 1セルに1 tile_id、重ね合成なし | 部材一覧は既存sample、実メニュー合成はバッチ専用fixture |

現行36ファイルには対象UI名や9slice処理がなく、catalogにもUI collectionはありません。これは本repository内の調査で、別アプリの実装まで判断したものではありません。32px/16pxと下記の配置寸法は制作上の設計値で、既存ゲーム画面の寸法から算出した値ではありません。

## 次のUIバッチ

[next-batch.json](../assets/production/p1-minimum-ui-scope-r001/next-batch.json)は `planned-not-produced`。保存先予定は `assets/ui/ui-basic-generated-r001/` です。最低5用途を、32px原稿・16px派生の各13枚、計26PNGで表現します。独立candidate2コレクション、catalog kindは既存の `tileset`、animations/autotilesは0、`user_approved=false`。制作後のcatalog予定数は78件です。

| ID | 用途 | 制作元 |
| --- | --- | --- |
| 0..8 | NW/N/NE/W/中央/E/SW/S/SEの枠9部材 | 枠全体の生成原画1題材から分割 |
| 9 | 右向きメニューcursor | 新規原画1題材 |
| 10 | 上向きmenu arrow | 新規原画1題材 |
| 11 | 下向きmenu arrow | 完成した上矢印を上下反転 |
| 12 | 四隅のL字selection marker | 新規原画1題材 |

生成予定は4題材です。既存のエディタ描画やワープ光をUIの新規素材として重複計上しません。既存マップ/人物を合成見本の背景に使う場合だけ、出典と画素ハッシュを保存します。

### 9sliceの寸法と描画契約

[geometry-contract.json](../assets/production/p1-minimum-ui-scope-r001/geometry-contract.json)を正本にします。32px版は96×96pxの枠全体を32pxの9部材へ分割し、完成各部材から16pxへ派生します。16px版の最小枠は48×48pxです。角は固定し、辺と中央はセル単位で反復。最小3×3セルとし、3×3・5×3・3×5・7×4・8×5・10×6で確認します。任意ピクセル幅への伸長・小数倍表示はr001の対象外です。

外側の透明余白は32px版2px/16px版1px、枠帯は4px/2px、内容の余白は外端から8px/4px。角は直角、中央は単色の不透明な濃紺とします。アイボリー主体の枠と抑えた暖色の強調を共通16色以内へ収め、明暗両背景で輪郭を確認します。

![9sliceの役割・寸法図。生成素材ではありません](../assets/production/p1-minimum-ui-scope-r001/evidence/nine-slice-contract.svg)

### 記号の寸法と余白

座標は半開区間 `[x0,y0,x1,y1)` です。セル中心を共通anchorとし、方向を持つ三角形の画素重心まで一致させる意味ではありません。

| 記号 | 32pxの可視範囲 | 16pxの可視範囲 |
| --- | --- | --- |
| 右cursor | [10,8,22,24) | [5,4,11,12) |
| 上/下矢印 | [8,10,24,22) | [4,5,12,11) |
| 選択マーカー | [4,4,28,28) | [2,2,14,14) |

選択マーカーの中央 `[10,10,22,22)` / `[5,5,11,11)` は完全透明にします。記号は輪郭を持つ単純形状、alphaは0/255、透明画素のRGBは0へ正規化。下矢印は上矢印との反転一致を検査します。

原画→切出し/縮小→共通パレット→32px整形→BOX16px→減色/alpha判定の順にし、必要な寸法・余白・接続補正は全座標と前後RGBAを保存します。16pxだけの別作画にはしません。

### Manifestと見本

Atlasは4×4セル、13枚＋未使用3セルです。9sliceのID対応・anchor・配置条件は `ui-layout.json` へ保存します。これはバッチの再現・合成fixture用sidecarで、現行アプリが解釈する新形式としては扱いません。

既存の素材管理sampleは8×6セルとし、上部8×5を枠、下段に記号4枚と中央部材を並べ、全13IDを表示します。重ね表示するメニューではありません。別のバッチ専用Canvas fixtureで枠→記号→live textの順に合成し、最小パネル、7×4会話枠、10×6メニュー、既存マップ/人物上の中空マーカーを確認します。文字は画像に焼き込まず、フォント制作やゲームUI実装を含めません。

## 今回の検証と次回の合格条件

今回、全75 tilesetの定義と意味往復、13枚×2寸法の**メモリ内Manifest fixture**、全13IDを含む平面sample48セルを現行validatorで確認しました。新UIのPNG/Manifestはまだ保存・登録していません。

形状区分だけの9sliceを12配置・213,760座標で直接定義した外枠と比較し、不一致0でした。記号8件の可視範囲・半縮小・中央透明範囲の寸法も検査しました。[geometry-validation.json](../assets/production/p1-minimum-ui-scope-r001/evidence/geometry-validation.json)と図は設計検査であり、まだない画像のRGBA・減色・読みやすさの合格を意味しません。

次回は原画・実送信英日プロンプト・全版・変換・共通パレット・PNG/Atlas/Manifest・sidecar・補正履歴・合成見本・再現手順を保存します。全26PNGの寸法/alpha/Atlas一致、枠接続、記号の方向と余白、16pxでの識別、明/暗/市松背景、実素材管理での全26PNG保存・編集画面の全26PNG書出し、合成fixtureの実ブラウザ表示、必要な回帰とCIを合格条件にします。点滅・状態/品目アイコン・戦闘背景/エフェクト・ゲームUIへの適用は後続です。

今回の再検査は3つのJSON出力と形状レポート/SVGを再現し、関連Node27件・静的検査が成功しました。素材とアプリ表示を変更しないため、素材バッチ固有のPNG保存・動作再生・合成ブラウザ検証は再実行していません。城内壁/間仕切りの過去の証跡は基準照合した履歴として参照し、今回の実行結果とは分けました。GitHub全体CIのheadとrun URLはPR本文へ記録します。

```sh
python assets/production/p1-minimum-ui-scope-r001/scripts/audit.py --check
python assets/production/p1-minimum-ui-scope-r001/scripts/verify_geometry.py --check
node assets/production/p1-minimum-ui-scope-r001/scripts/verify_manifest.mjs
node test/p0-static-check.mjs
node --test test/asset-library.test.mjs test/tileset-validation.test.mjs
```

後続でcatalogや素材が変わった場合は、基準commitの作業コピーへこの記録ディレクトリを重ねて再現してください。Python検査はPillowを使います。過去の制作バッチ文書とprogress履歴は当時の記録として保持しました。

CI初回はUbuntuの依存パッケージ取得中に12分の上限へ達し、ブラウザテストは未実行でした。再実行も導入段階で停滞したため、Asset library workflowでAzure HTTPミラーをUbuntu公式HTTPSへ置換し、APTのHTTP/HTTPS通信タイムアウト30秒・再試行2回を設定しました。12分の上限、署名検証、Playwright版、テスト内容は維持しています。最新headの全体CI結果と初回停止ログはPR本文へ記録します。
