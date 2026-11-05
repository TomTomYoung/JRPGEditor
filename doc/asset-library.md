# 素材管理画面

2026-11-05 (JST) 更新。素材管理の固定100件制限は[10.57](./asset-library-capacity.md)で解消しました。セット検索・種類絞り込み・25件ずつのページ切り替えを追加し、選択したセットだけを読み込む方式と既存ID・個人メモを保持しています。[王の正面静止原稿](./king-generated-r001.md)と[姫の正面静止原稿](./princess-generated-r001.md)、主人公の[待機](./hero-idle-generated-r001.md)と[道具使用](./hero-item-use-generated-r001.md)の4方向を32pxと16pxで登録し、現行登録数は108件です。素材管理では「王」「姫」「主人公4方向待機」「主人公4方向道具使用」で各素材の両寸法を検索できます。

以下の3段落は過去の制作・文書更新記録です。当時の56件・次工程と、現在の108件・制限撤廃済みの状態を区別します。

2026-10-06 (JST) に [PR #69](https://github.com/TomTomYoung/DQ1Editor/pull/69) のmaster反映を確認しました。基準commitは `93f3d40102bb6cab3ab7603706f1fb2142151cb6` です。器付き篝火を画像生成→ドット化で32px原稿・16px派生の各4枚として制作しました。器・支持部を固定した150ms×4コマの600msループです。[篝火r001](./brazier-generated-r001.md) を参照します。素材管理は56コレクションです。素材P0の表示判定を保持し、次はワープ4フレームです。照明・ダメージ・接触・ゲームへの適用・正式採用は別工程です。

作成日: 2026-09-09。対象ベース: `1c26fe02cfd4f1bf96704bb8249236bc90ea6681`。

更新日: 2026-10-06 (JST)。PR #64マージ後のmaster `72f2dcbbef103ed37ab7c7a83530e85bf8a88a96` を基準に物体candidateを追加しました。

## 入口と役割

`assets.html` はDQ1Editorに追加する素材管理画面です。以前の単独プレビューHTMLを埋め込む方式ではなく、`assets/catalog.json` と既存のmanifest・PNGを読み込みます。素材の追加時にHTMLへ画像を埋め直す必要はありません。

`tileset.html` 上部の「素材管理」から別タブで開けます。素材管理の上部には、マップ編集・チップ編集・画像編集へのリンクがあります。GitHub Pagesの公開設定や、リポジトリの公開・非公開設定は変更しません。

ローカルではリポジトリのルートをHTTPで配信してから、`assets.html` を開いてください。ファイルのダブルクリックを前提にしていません。個人メモの画像照合にはWebCryptoを使うため、HTTPSまたはlocalhostを使用します。

```bash
python -m http.server 8000
```

## コレクションの制作記録（以下は記録当時の内容）

物体の `objects-generated-r001-32` と `objects-generated-r001-16` は各4枚です。宝箱閉・開は状態差分でアニメーション0、代表表示も4枚です。看板・扉・階段の再利用8用途は元コレクションを参照します。[制作・12用途対応・比較](./objects-generated-r001.md) を参照してください。

僧侶・治療役の `priest-generated-r001-32` と `priest-generated-r001-16` は各8枚、代表4件、180ms×2コマの4ループです。生成りの長衣と紫の肩布で区別します。最小NPC4役と主人公の各寸法40歩行枠が揃いました。[制作・5人物比較・充足検証](./priest-generated-r001.md) を参照してください。

商人の `merchant-generated-r001-32` と `merchant-generated-r001-16` は各8枚、代表4件、180ms×2コマの4ループです。帽子・深緑の上着・左腰の革袋で区別します。[制作・既存人物との比較](./merchant-generated-r001.md) を参照してください。

兵士の `soldier-generated-r001-32` と `soldier-generated-r001-16` は各8枚、代表4件、180ms×2コマの4ループです。soldier_guardを兜と胸当ての透過人物として登録しました。[制作・既存人物との比較](./soldier-generated-r001.md) を参照してください。

村人の `villager-generated-r001-32` と `villager-generated-r001-16` は各8枚、代表4件、180ms×2コマの4ループです。villager枠の男性村人を透過人物として登録しました。[制作・主人公との比較](./villager-generated-r001.md) を参照してください。

主人公の `hero-generated-r001-32` と `hero-generated-r001-16` は各8枚、代表4件、180ms×2コマの4ループです。透過人物を既存tileset形式で編集できます。[制作・足元基準・実寸比較](./hero-generated-r001.md) を参照してください。透過再生の残像を防ぐため、配置見本Canvasは描画前に全体を消去します。

ダンジョンの `dungeon-generated-r001-32` と `dungeon-generated-r001-16` は各52枚・9用途です。壁と結界の自動接続が各1定義、扉は東西壁の手動差替え、上下階段は床別2×2部材です。[制作・配置規則](./dungeon-generated-r001.md) を参照してください。

城内の `castle-generated-r001-32` と `castle-generated-r001-16` は各72枚・12用途です。壁16形状の自動接続が1定義あり、扉は東西壁の手動差替え、物体は床別に組み立てます。手すりは横、絨毯は縦横に延長できます。[制作・配置規則](./castle-generated-r001.md) を参照してください。

室内の `interior-generated-r001-32` と `interior-generated-r001-16` は各72枚・13用途です。壁と家具は手動組み立て、扉は北壁用2状態、暖炉は静止画です。[制作・配置規則](./interior-generated-r001.md) を参照してください。

`assets/catalog.json` の登録は56コレクションです。旧overworldとmonstersの2つ、比較4つ、生成補完・統合・町・室内・城内・ダンジョン・主人公・村人・兵士・商人・僧侶・物体・松明・暖炉・篝火の25バッチ×32px/16pxの50個で構成します。コレクション間で同じ素材を再利用しているため、登録枚数の単純合計を新作の種類数にはしません。

フィールドは既存の86チップを読み込みます。代表チップは36件、全フレームは86件、アニメーション定義は17件です。基本地形・差分・水際の代表形状が代表表示に含まれます。数値をHTMLに固定しているのではなく、実際のmanifestから集計します。

モンスターは既存の `assets/monsters/manifest.json` を読み込みます。採用済みの項目は `approved_path` を使用します。採用済みなのにそのパスがない場合、作業画像へ黙って切り替えずエラーにします。大きな派生画像と高精細rendered画像は今回の一覧へ混ぜていません。

未制作のNPC・追加装飾などを、存在する素材として表示しません。新しいtilesetを用意したらcatalogへ登録します。

2026-10-04の比較素材は、`method-generated-32`、`method-generated-16`、`method-aipaint-32`、`method-aipaint-16` の4collectionです。各16種類で、32pxが原稿寸法、16pxは同じ変換条件で作った派生です。生成版とAIPaint版を両方保持し、PNG・アトラス・配置見本をこの画面から確認できます。AIPaint版の16pxから取り出せる原稿とジョブは、metadataに明示した32px masterです。

保存先は `assets/tilesets/method-comparison-r001/`、制作方法と比較は [map-chip-method-comparison.md](./map-chip-method-comparison.md) にあります。比較用の家・城・洞窟アイコンは、町や城内部の独立tilesetが完成したことを意味しません。

追加した生成バッチのIDは、以下の共通部分に `-32` または `-16` を付けます。枚数・定義数は各寸法のManifestあたりの値です。

```text
overworld-generated-r001
  4枚: 砂漠・沼f0・縦橋中間部・結界
overworld-shoreline-generated-r001
  17枚: 水際・全面水16形状のf0 + 既存草地1、autotiles 1
overworld-shoreline-animation-generated-r001
  65枚: 水系16形状×4フレーム + 既存草地1、animations 16、autotiles 1
overworld-road-generated-r001
  17枚: 道路16形状 + 既存草地1、autotiles 1
overworld-bridge-generated-r001
  14枚: 端部4方向 + 横橋接続調整1 + 既存補助9
overworld-swamp-animation-generated-r001
  3枚: 沼f0再利用 + f1/f2、animations 1
overworld-grass-dirt-generated-r001
  17枚: 草／土境界14形状 + 全面土接続調整1 + 既存草地2
overworld-grass-desert-generated-r001
  17枚: 草／砂漠境界14形状 + 全面砂漠接続調整1 + 既存草地2
overworld-grass-swamp-generated-r001
  17枚: 草／沼静止境界14形状 + 全面沼接続調整1 + 既存草地2
  静止f0と水面・固定マスクを保持
overworld-grass-swamp-animation-generated-r001
  47枚: 境界追加28 + 全面沼位相調整2 + 静止再利用17
  代表17、animations 15、300ms×3コマ、autotiles 0
overworld-entrance-generated-r001
  6枚: 町・城・洞窟入口3 + 草地A/B + 比較民家1
  町は新規生成、城は外周調整、洞窟・草・民家は再利用
overworld-integrated-generated-r001
  172枚: 代表94、水16×4コマ、沼15×3コマ、静止63
  animations31、autotiles2、出典と新ID対応を保存
  344PNG中341をバイト再利用、森・山の外周だけ別派生
```

記載のないanimations・autotilesは0件です。全バッチをcandidateとして保持し、既存マップへ自動適用していません。静止水際とアニメーション版は独立して比較できます。統合版の静止橋は直線岸の水4位相との辺接続を確認済みです。橋下の水は静止のままです。草／土・草／砂漠・草／沼静止境界は四隅指定の手動配置用です。現行のN/E/S/W自動接続と四隅指定は別方式です。

入口3種の用途は [生成町・城・洞窟入口r001](./overworld-entrance-generated-r001.md) とusage-map.jsonに記録しました。町入口と単独民家は別の素材です。内部の町・城・ダンジョン用セットや遷移設定は未制作として扱います。

各バッチの制作・検証記録には [docの制作済み一覧](./README.md#次のcontent-production) から移動できます。原画・英日プロンプト・変換条件・個別PNG・Manifest/Atlas・配置見本を追跡できます。

## 表示・検索・確認

左側の「セットを検索」でセット名・ID・寸法表記を複数語で検索できます。種類で絞り込み、25件ずつ「前へ」「次へ」で移動します。「表示中のセットへ」で検索条件を解除し、選択中のセットを含むページへ戻れます。検索とページ移動は表示中の素材や未保存メモを切り替えません。

名前、安定ID、タグ、日本語説明を検索できます。複数語はAND検索です。グループ、代表チップ／全フレーム／アニメーション、個人確認状態、お気に入りで絞り込めます。

選択素材を右側に拡大表示し、チップは3×3で繰り返して接続を確認できます。透明背景・暗色背景・明色背景を切り替えられます。拡大表示は画像補間を無効にしています。

アニメーションはmanifestのframes・durations_ms・loopを使い、既存の `resolveAnimationFrame` で解決します。全体再生、速度変更、選択定義のコマ送りに対応します。バックグラウンドタブでは再生ループを停止します。PNG保存は選択IDの画像であり、プレビュー中の一時フレームとは区別します。

配置サンプルは `dq1editor-tileset-preview` のみを受け付けます。寸法、全セルの座標、重複、存在しないtile_idを検査します。ゲームプレイ用マップとして読み込んだり、通行判定やイベントへ反映したりはしません。

オートタイル欄は、manifestにあるbitmask-4ルールの形状を並べます。北=1、東=2、南=4、西=8です。未定義マスクは未定義と表示します。4近傍で指定できない斜めの内角まで対応したと扱いません。

## 編集との接続

「このチップを編集」で、`tileset.html?asset=overworld&tile=8` のようにコレクションIDと安定IDを渡します。必ず別タブを開くので、既に開いているマップや原稿を使い回しません。

`src/tileset-library-entry.mjs` は、登録済みコレクション、manifest、アトラス寸法、選択IDを検証してから、既存のmanifest／atlasファイル入力ハンドラーに渡します。描画エンジンを別実装せず、既存エディターのピクセル編集・Undo・書き出しを使用します。空でないエディターを置き換える経路は用意していません。

この接続は既存UIのファイル入力に対する一度限りの起動アダプターです。ファイル入力のID、ハンドラー、カードラベル形式を変更するときは、実ブラウザのhandoff試験を必ず更新してください。

チップの名前・タグなど、正式なmanifest編集は既存のPropertiesを使用し、manifest・atlas・ZIPで書き出します。素材管理画面の個人メモとは別物です。既存Track Cの参照安全性やID採番のhardeningが全面的に完了したことを意味しません。

## 保存範囲

原寸PNG、AIPaint原稿、描画ジョブ、アトラスPNG、manifest JSON、表示中の一覧JSONを取り出せます。原稿・ジョブはmanifestに明示されたパスがある場合だけ有効にします。

お気に入り、個人確認状態、メモは `localStorage` に保存します。メモの編集後は「この画像にメモを保存」を押してください。未保存のまま別素材へ移動しようとしたら確認します。

個人確認状態は「未確認／使用候補／要修正／保留」です。これは正式採用ではありません。`production.json` の `status` / `user_approved`、モンスターの `approved_revision` は変更しません。

メモはコレクションIDと安定IDで区別し、画像の寸法と復号RGBAから求めたSHA-256へ結び付けます。アトラスの配置替えやPNGの圧縮方法だけで別の絵と判断しないためです。画像が変わったら過去のメモを残して「素材更新・再確認」と表示します。未照合のモンスター画像は「画像未照合」であり、照合済みの確認状態とは区別します。

JSONの書き出し・取り込みに対応します。取り込み全体を検証し、確認後に同じ素材の個人メモだけを置き換えます。破損した保存領域は黙って上書きしません。保存容量・アクセス制限などで保存できない場合は「このタブのみ」と表示し、書き出しを案内します。

個人メモの保存場所は同じブラウザー・オリジン・アプリのパスに依存します。別端末への移動にはJSONを使います。GitHubへの自動コミット、正式採用、素材削除、一括リネームは今回の管理画面には実装していません。

## コレクションを増やす

固定100件制限は撤廃済みです。101件目以降も同じ形式で登録できます。カタログを含むJSONは既存の8MiB読込上限内に収めます。素材セットのManifest/Atlasは選択時に読み込みます。

`assets/catalog.json` のcollectionsへ、次の形式の項目を追加します。先に実ファイルを用意し、manifestのtileset_idとidを一致させてください。

```json
{
  "id": "town",
  "name": "町",
  "kind": "tileset",
  "manifest": "assets/tilesets/town/manifest.json"
}
```

productionとsampleは任意ですが、登録したproductionファイルが読めない場合はエラーにします。画像や原稿のパスは、同じアプリのassets/配下に制限します。外部URL、親ディレクトリ、URLエンコードされたパスは拒否します。

## テストと確認状況

2026-10-16: 100件制限解消と一覧拡張の検証は [実装記録](./asset-library-capacity.md) を参照してください。以下は従来の検証履歴です。

新規ロジックの単体テスト22件は手元で成功しています。さらにオフラインのブラウザー確認11項目で、フィールドの表示、検索、フレーム絞り込み、コマ送り、個人メモ、画面幅430px、モンスターアダプターなどを確認しました。

オフライン確認では、通信、history、localStorage、WebCryptoの境界にテスト用アダプターを使用しています。モンスターは1件の検証用manifestと実際の1体のPNGを使用しました。これは、実HTTP配信、40体全体、永続ストレージ、既存チップエディターとの結合の成功を意味しません。

実HTTP・Chromiumの17件の試験を `test/asset-library-browser.py` に収録しています。これは既存の実ファイルを使い、モジュールをモックしません。管理画面から別タブの既存チップ編集へIDを渡し、実際に描画・Undoする試験も含みます。

```bash
node --test test/asset-library.test.mjs
python -m pip install playwright==1.57.0
python -m playwright install --with-deps chromium
python test/asset-library-browser.py
```

`asset-library.yml` は作業ブランチへのpushで、既存全体のNodeテストと実ブラウザ試験を実行する設定です。読み取り権限のみで、画像生成・素材保存・自動マージはしません。

初回作成時はGitHub保存と実HTTP試験が未完でした。その後PR40・PR41が反映され、2026-09-13の [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/34741235129) でプロジェクトのサブパスを使うHTTP Chromium結合試験が成功しています。これは全エディターの全操作のE2E完了を意味しません。

前回の素材バッチPR #49では、head `6680152af7aebbff5b8cc7d230c9b695697c2485` の [Node tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37207500254) と [Asset library tests](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37207500241) が成功しています。草／土バッチ固有の確認では、全34枚の選択・反復Canvasと配置CanvasのPNG画素一致、基準形状と全面土のPNG取得、チップ編集への各17枚の受け渡しを検証しました。詳細は [草／土境界の検証記録](./overworld-grass-dirt-generated-r001.md) にあります。

草／沼境界アニメーションの制作時には、全15ループ×3コマ×2寸法の選択・反復Canvas、配置全体の3位相再生、代表30PNGの取得、編集画面への各47枚・15定義の受け渡しと対角ループの再生を実HTTP・Chromiumで確認しました。390px幅の横はみ出しは0pxです。詳細は [生成草／沼境界アニメーションr001](./overworld-grass-swamp-animation-generated-r001.md) を参照してください。

フィールド統合では、全344画像の選択・反復Canvas、31定義の全コマ、配置全体の水4位相・沼3位相の同時再生、22PNG取得、出典URL、編集画面への各172枚・31アニメーション・2自動接続定義を確認しました。ページ例外・HTTPエラー0、390px幅の横はみ出し0pxです。詳細は [生成フィールド統合r001](./overworld-integrated-generated-r001.md) を参照します。

## 次の担当者への引き継ぎ

素材collectionを追加する場合は、ManifestとAtlasだけでなく、PNG・原稿・ジョブの参照を `assetURL` のパス規則で確認します。`../` を含む参照は利用できないため、各セット内に原稿・ジョブの実ファイルを置きます。制作方式を切り替えても既存の比較記録と個人メモのcollection IDは保持します。

特に確認する対象は、別タブのエディターへの受け渡し、実ストレージの保存と再読込、ダウンロード、モンスター40体、モバイルレイアウト、カタログの再読み込み中の操作です。今回の素材PNG・gameplayデータ・承認記録は変更対象外です。

町の最低部材は各158枚、代表110枚、水16ループ、自動接続4定義で登録しました。全316画像の選択・反復表示、4位相の配置再生、40PNG取得、編集画面の全定義を確認済みです。詳細は [町の最低部材r001](./town-generated-r001.md) を参照します。
