# JRPGEditor 全体進捗

2027年1月1日更新（JST）

素材の棚卸しは2026年10月16日のPR #106反映後の `master` を基準にしています。基準コミットは `5f7302012699e4f51f505520f52aa70ccc774173` です。

## 現在地

「成長・戦闘方式」でキャラクター別の成長、装備、スキル、複数の敵との戦闘を設定できます。「作品・入出力」から見本「蛍川の夜明け」を開けます。旧作品は共有方式を維持します。

[Studio 第9版](./studio.md) がトップページです。地図詳細、画像、部品、素材管理、統合確認、地域見本は上部から切り替えます。

[Studio 第4版](./studio.md#あしたの消印) は登録素材を使った地図編集、人物・戦闘画像・背景・効果の割り当てと配布に対応しました。短編「あしたの消印」は町・郵便局・峠・地下道・時計塔の５地図です。主配達と寄り道で２つの結末があり、絵入り消印も選べます。

Studio 第3版では[冒険全体の攻略検証](./studio.md#冒険全体の攻略検証)で地図をまたいだ手順を探し、失敗した場所や戦闘の開始時点を開けます。見本の町から出発し、鐘を届けて開始地点へ戻るまでを一続きで検証できます。

2026年12月20日、[PR #143](https://github.com/TomTomYoung/DQ1Editor/pull/143) を `master` に統合しました。統合コミットは [`2f466ef`](https://github.com/TomTomYoung/DQ1Editor/commit/2f466ef329b5cd6de3640863e6afe576dc11d998) です。[Studio 第2版](./studio.md)で、複数の地図を使う短編を制作し、その場で遊んで単体HTMLに書き出せます。

| 作業 | 実装済みの範囲 | 確認できること |
|---|---|---|
| 地図と仕掛け | 地形、室内つきの家、双方向の出入口、11種類の仕掛け、個別のドット編集 | 接続先、戻り道、関所の迂回、依頼品の入手先 |
| 会話と依頼 | 台詞、選択肢、フラグ、初回の受け渡し、達成報酬 | 試し歩きでの会話と分岐、最初の場面からたどれない場面 |
| 戦闘 | 敵の能力と姿、地域別出現表、強敵、装備、攻撃・回復魔法 | 与えるダメージ、反撃、店や宝箱から装備を得たときの変化 |
| 経路比較 | 最短の道と予想HP消費が最小の道を、同じ条件で10・100・300回試行 | 到着数、到着時の平均HP・MP、戦闘数、報酬、失敗地点 |

[見本の毒沼](./studio.md#戦闘と経路の調整)でLv.1、装備なし、通常攻撃のみを指定すると、100試行で直進は76回、迂回は100回到着します。全地図の点検は通行や参照を調べます。「戦闘込みで経路比較」は１枚の地図内の指定区間が対象です。「攻略手順を探す」は複数の地図を対象にします。

### 従来画面と素材

[従来の地図・画像・部品編集](../start.html)も利用できます。PR #121〜#142で、素材の初期読込、未反映の入力保護、保存と再読込、倍率、仕掛けの表示と検索を改善しました。マップ／セルはレイヤーを保ったまま保存・復元できます。タイル削除時には選択したマップの参照を検査します。Studioでは従来の４種類の姿に加え、登録モンスター40体の３版と別案２点を利用できます。戦闘背景７種は２解像度から選べます。

「素材が存在し、配置・再生を検証済み」と「正式採用」「ゲーム動作として完成」は別に管理します。追加NPCの共用範囲、品目一覧、任意装飾の総数が未確定のため、全体を一つの完成率では表しません。

## 素材の到達点

- モンスターはproduction roster 40体のpixel-artが正式採用済みです。採用版からの640px派生、高精細rendered版も各40体あります。renderedの未割当extras 2点は40体へ加算しません。各版の位置付けは[引き継ぎTrack B](./HANDOFF.md#3-track-b--monster-asset-pipeline)を参照します。
- フィールド・町・室内・城内・ダンジョンの5地域を構成する候補素材と、最小構成・補足配置見本を制作済みです。町18・室内13・城内12・ダンジョン9の最低52用途、マップ物体12用途を満たしています。物体の再利用分を新作枚数へ重複加算しません。
- 地形・床7系統の最低差分、水・沼・松明・暖炉・篝火・マップ用ワープの必要フレームを制作済みです。城内・ダンジョンの損傷壁／苔壁、木床・石床用の室内間仕切りもあります。P1の最低条件は、各素材の接続・配置制約付きで充足しています。
- 人物は主人公、男性村人、女性村人、兵士、商人、僧侶・治療役、老人、魔術師、子供の9種です。全員4方向×2コマ、各寸法72枠、32px原稿と16px派生で計144PNG・18コレクションです。全てcandidateです。主人公の[待機](./hero-idle-generated-r001.md)と[道具使用](./hero-item-use-generated-r001.md)は各8PNGで、歩行144PNGの集計とは別です。
- UIは基本5用途（枠9部材と記号4枚、2寸法で26PNG）と状態アイコン6用途（2寸法で12PNG）を制作済みです。道具・武器・防具の品目別アイコンは未確定です。
- 戦闘背景は草原・森林・洞窟・砂漠・山・沼・城内の7題材、640×480と320×240で14PNGです。戦闘エフェクトは打撃・炎・氷・雷・回復・毒・強化・弱化・全身ワープ・レベルアップの10用途、4バッチ・2寸法で88PNGです。背景・UI・エフェクトはいずれもcandidateです。

素材数・用途・再利用・制約の正本は[不足素材一覧](./asset-missing-list.md)、工程ごとの詳細は[素材制作計画](./asset-production-plan.md)です。今回、catalogと人物・UI・戦闘素材の34 ManifestをmasterのGit blobへ照合しました。モンスターは2つのManifestでproduction 40体とextras 2点を区別しました。

## エディターと素材管理

`map.html` は地形・通行・イベント等のマップ編集、JSON/YAML入出力、デフォルトマップの一括読込に対応しています。`editor.html` はCELL/TOOLレイヤー、画像・ピクセル・文字、変換・フィルター等を扱います。unified v2の出力・プレビューと、gameplay/visual両側への明示適用は実装済みです。

Track Aの[visual専用map/cell JSON v2](./visual-document-v2.md)を実装しました。CELLレイヤーの順序・属性・元画素・文字属性・現在レイヤーを復元します。旧v1合成PNGも読み込めます。[統合JSONの編集と再書き出し](./unified-editor-design.md#統合jsonの編集と再書き出し)を実装しました。旧形式入力とファイル切替のブラウザ試験を追加しました。旧画像JSONの平坦配列・二次元配列・空セルを同じように読み込めます。透明セルを除外する切り出しも実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠への移動・複製・空白追加も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。選択タイルの整列・均等配置は部品編集の残課題です。

`tileset.html` は切出し、Manifest/Atlas編集、ピクセル編集、再配置・compact・ZIP、アニメーション、4近傍autotileなどC0〜C7の主要機能を実装済みです。空白追加・複製・画像の切り出しは、Manifestに記録した最終発行IDの続きから採番します。削除は明示選択された全マップで参照が0件のときだけ可能です。アトラスではドラッグ移動、寸法変更、行・列の追加に対応しました。 [完全に透明なセルの除外](./tileset-atlas-editor-spec.md#透明セルの除外)も切り出し時に選べます。 [隣接タイルの継ぎ目プレビュー](./tileset-atlas-editor-spec.md#隣接タイルの継ぎ目プレビュー)では周囲8方向を指定できます。 [アトラスの空き枠](./tileset-atlas-editor-spec.md#アトラスの空き枠)を選んだ配置にも対応しました。 [複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)ではドラッグ・移動量指定・空き枠への配置を使えます。 詳細は[タイルID・削除・アトラスの仕様](./tileset-atlas-editor-spec.md#タイルidと参照確認)を参照してください。

素材管理は108コレクション（tileset形式107・monsters形式1）です。これは画像100枚という意味ではありません。[PR #106](https://github.com/TomTomYoung/DQ1Editor/pull/106)で固定100件上限を撤廃し、セット検索・種類絞り込み・25件ずつのページ切替・選択セットへの復帰を実装しました。既存8MiB JSON読込検査を維持し、画像は選択したセットだけを読み込みます。1,001件のブラウザfixtureと10,001件のモデル検証に成功しています。

実ブラウザ試験には、最大ID削除からZIP保存・再読込・再採番、複数マップでの削除判定、移動・拡張前後の画素照合が含まれます。

## 残作業と次工程

Studioは作品JSONの読込・保存とゲーム出力に対応しています。プレイヤーの途中経過の永続保存、すべての経路の網羅、任意のアトラスからのレイヤー再合成は未対応です。従来画面との互換性は[保存形式の説明](./studio.md#保存と従来版とのやり取り)を参照してください。

[静止・特殊NPCの制作範囲（10.58）](./static-special-npc-scope-r001.md)を確認しました。専用原稿は王・姫、宿屋主人・店主・汎用の依頼人は既存人物の正面静止を共用します。[王の正面静止原稿](./king-generated-r001.md)を10.59で32px・16px各1枚登録しました。姫も10.60で候補登録しました。[主人公の特殊動作の制作範囲](./hero-actions-scope-r001.md)を10.61で整理しました。10.62で[主人公の待機4方向](./hero-idle-generated-r001.md)を候補登録しました。10.63で[主人公の道具使用4方向](./hero-item-use-generated-r001.md)（32px・16px各4枚）を候補登録しました。品目別アイコンは品目一覧が必要です。

地形ではcorner型自動ブラシ、4近傍水際で表せない斜め内角、角の岸、1マス橋、橋下の水アニメーション、町・室内の壁差分や窓／扉合成が残ります。雨雪霧・立ち絵などの任意素材は最低構成の不足へ混ぜません。

旧形式の入力と編集中のファイル切替の実ブラウザ試験を追加しました。透明セルを除外する切り出しも実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠への移動・複製・空白追加も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。選択タイルの整列・均等配置は部品編集の残課題です。正式採用、既存マップの参照差し替え、移動・衝突・イベント・戦闘への接続も別途必要です。全ゲームの完成判定はまだ行っていません。

2026年12月20日のPR #143統合後に残っている未マージPRは[#19](https://github.com/TomTomYoung/DQ1Editor/pull/19)、[#21](https://github.com/TomTomYoung/DQ1Editor/pull/21)、[#22](https://github.com/TomTomYoung/DQ1Editor/pull/22)、[#24](https://github.com/TomTomYoung/DQ1Editor/pull/24)の4件です。レイヤー対象・選択・保存に関係する旧PRで、現masterへの採否や重複解消は未確認です。今回の文書更新でマージ・クローズはしていません。

## 最新の検証

[PR #143](https://github.com/TomTomYoung/DQ1Editor/pull/143) の実装コミット [`a5e51d3`](https://github.com/TomTomYoung/DQ1Editor/commit/a5e51d3d28945429890573e970d24a87caefc9aa) で [Node tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/50564131302) と [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/50564131284) が成功しました。[統合後のファイル差分](https://github.com/TomTomYoung/DQ1Editor/compare/a5e51d3d28945429890573e970d24a87caefc9aa...2f466ef329b5cd6de3640863e6afe576dc11d998) は0件です。

| 検証 | 成功件数 |
|---|---:|
| Node全体（Studioの21件を含む） | 274 |
| Studioのブラウザー操作・配布HTML | 6 |
| 初心者向け操作・画面幅への対応 | 84 |
| 素材管理 | 62 |
| 画像編集データの保存・復元 | 35 |
| **合計** | **461** |

Node試験は２つのワークフローで重複するため１回分を計上しています。Studioでは390px幅とPC幅の操作、戦闘データの再読込、出現地域の取り消し、装備購入、魔法、戦闘の巻き戻し、配布HTMLでの依頼達成を確認しました。

### 過去の検証記録

[PR #119](https://github.com/TomTomYoung/DQ1Editor/pull/119)でアトラスの空き枠への移動・複製・空白追加を実装しました。対象head `a23e28a37da524c59ccb897a03ab917b72373714` の[Node182件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41977285074)、[Chromium55件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41977285077)、[マージ後のNode検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41977676530)が成功しました。複数タイルの一括移動は[部品編集の仕様](./tileset-atlas-editor-spec.md#複数タイルの一括移動)を参照してください。

[PR #118](https://github.com/TomTomYoung/DQ1Editor/pull/118)で隣接タイルの継ぎ目プレビューを追加しました。対象head `63b3009e3bcb86ce1e0019d559d98eaadf6e64d8` の[Node177件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41971048712)、[Chromium51件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41971048721)、[マージ後のNode検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41971459749)が成功しました。空き枠操作の検証は上記PR #119に記録しました。

[PR #117](https://github.com/TomTomYoung/DQ1Editor/pull/117)で完全透明セルの除外を追加しました。対象head `6e3f6412e479f8c4aea6483077e6f5daa78341fe` の[Node173件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41969528043)、[Chromium47件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41969527932)、[マージ後のNode検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41969880468)が成功しました。隣接タイルの継ぎ目プレビューの検証は上記PR #118に記録しました。

[PR #116](https://github.com/TomTomYoung/DQ1Editor/pull/116)で旧画像JSONの二次元配列と空セルの互換性を修正しました。対象head `8b99555f884457ee0389bd6278348f4c2593d144` の[Node170件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41968017578)、[Chromium43件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41968017538)、[マージ後のNode検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41968367017)が成功しました。透明セル除外の検証は上記PR #117に記録しました。

[PR #112](https://github.com/TomTomYoung/DQ1Editor/pull/112)で主人公の待機4方向を追加し、反映後の[masterのNode検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/41943513929)が成功しました。道具使用4方向の原稿・比較見本と再検証手順は[10.63の制作記録](./hero-item-use-generated-r001.md)にあります。

PR #106最終head `49e10138a2f059e1decfb9359258e3d7ab9642a6` では、全体[Node153件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38766718969)、[素材管理ブラウザ23件](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38766718830)、[子供専用検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38766718833)、[魔術師専用検証](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38766718818)が成功しました。マージ後masterの[Node workflow](https://github.com/TomTomYoung/DQ1Editor/actions/runs/38767161936)も成功しています。

今回の進捗確認は文書・コード・Manifest・既存CI結果の照合です。全素材の画像検査を新たに一括再実施したものではありません。過去の工程記録にある当時のコレクション数・次工程・テスト件数は履歴として残し、現在の入口からは本書と最新の引き継ぎへ案内します。
