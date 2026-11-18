# DQ1Editor 作業引継ぎ

最終更新: 2026-11-18 (JST)
対象: `master`

この文書を、別セッション・別担当・Codexへ作業を引き継ぐ際の最初の入口とします。

## 今回の引き継ぎと現在の優先作業

直近の依頼は、DQ1EditorのUIを初めて触る人にも分かるようにし、「何ができ、何を使うと何が変わるか」をその場で説明することです。続いて、素材未読込で塗れないこと、地図をスクロールすると「絵を塗る」が見えなくなることがユーザーの画面で指摘され、それぞれ修正しました。次回もこの操作導線の改善を引き継ぎます。下記の古い素材制作工程や整列機能を、今回のUI改善の次工程と取り違えないでください。

実装基準は [PR #131](https://github.com/TomTomYoung/DQ1Editor/pull/131) 統合後の `master`、`926fd2d110edd5bdd1cfd41af4a4299ad70b6f8a` です。このハンドオフ更新は文書だけの変更です。再開時はリモートの最新masterを確認してください。

[PR #121](https://github.com/TomTomYoung/DQ1Editor/pull/121) は説明・目的別ナビゲーション・選択操作を整理し、`09cb9e10acd84dfe30b13470fa9eb98fa87c972b` で統合済みです。[PR #122](https://github.com/TomTomYoung/DQ1Editor/pull/122) は初期素材の自動読込・塗り操作・矩形塗り後の設定欄を修正し、`f17045d604e6bd6badad65838ce566a32f771954` で統合済みです。PR #123は道具の固定表示です。この3件は未着手・未マージ扱いに戻しません。PR #124で画像・地図・1マスの編集用JSONのファイル保存／再読込も整えました。PR #125では自動接続で塗った後の設定反映と保存を修正しました。PR #126では地図の拡大・縮小と、開始位置を置いた後の保存を修正しました。PR #127では地図ファイルのマスと開始位置の整合性検査、読込失敗時の編集保持と再試行を修正しました。PR #128では地図の素材参照先を保持し、参照先に合う部品定義・画像を読み込む操作を追加しました。PR #129では未反映のマス設定を明示し、保存やマス・地図の切替で入力を失わないようにしました。PR #130では地図全体の設定を反映前に検査し、不正JSONや空欄・小数・範囲外の数値で以前の値や切り捨てた値を保存する問題を修正しました。PR #131では地図の未保存状態・最後の書き出しを表示し、新規・見本・通常ファイル・統合JSONへの置き換え前の確認を追加しました。

## 現在の使い始めと保存

`index.html` を開くと標準素材が自動で読み込まれます。左の一覧で木や水などの絵を選び、中央欄上部の「絵を塗る」を押し、地図をクリック・ドラッグすると置けます。「四角くまとめて塗る」は始点から終点までの範囲に置きます。初期状態は「マスを選ぶ」なので、道具を変えずに地図をクリックしても絵は変わりません。同じ絵をすでに置いたマスへ塗っても見た目は変わりません。

「見本の地図を開く」は完成例の地図へ置き換える操作で、塗るための前提ではありません。「標準の絵を読み込む」による再試行は、編集中の地図名・マスの設定を保持します。画像未準備時は塗り・矩形・自動接続を使えず、理由と再試行が表示されます。

道具一式の `#mapTools` は地図のスクロール領域 `#mapViewport` の外にあります。地図をスクロールしても道具が残り、狭い画面でページ全体をスクロールする場合は地図の作業中に上端へ固定されます。「マスを選ぶ」の右隣が「絵を塗る」です。

「つながる形で塗る」は接続ルール付きの部品セットで使います。接続ルールを選ぶとこの道具へ切り替わり、クリック・ドラッグで周囲の絵もつなぎ直します。右の設定欄には最後に塗ったマスが表示されます。絵が接続しても通行や仕掛けは自動設定されません。ルールを未選択へ戻すか、ルールのない素材へ切り替えると「マスを選ぶ」に戻ります。道具が使えない理由は道具欄の説明に表示します。

地図の横・縦は1〜256の整数を入力し、「この大きさに変更」で適用します。入力だけでは地図は変わりません。左上を基準に右・下へ広がり、追加マスは選択中の絵・歩ける草地になります。縮小は削除されるマス数を確認してから実行し、範囲外の開始位置は残る範囲の端へ移します。取消時は元の地図を維持します。保存は変更後に行います。

「保存した地図を開く」はJSON/YAMLの形式に加え、マスの重複・欠落・範囲外の座標・開始位置を確認してから地図を置き換えます。読込結果は保存・読込ボタンのすぐ下に表示します。失敗時は編集中の地図、選択中のマス、未反映の入力、統合JSONから引き継いでいる画像を維持します。ファイルを修正後、同じ名前のファイルを選び直せます。統合JSONを通常の地図欄で選んだ場合は、左欄の対応する読込口を案内します。

地図を開いた後、参照先と一覧の素材が異なる場合は「この地図の絵を読み込む」で部品定義と画像を読み込みます。一致するまで地図へ別の絵を表示・描画せず、設定編集と保存を使えます。「PCの部品ファイルを選ぶ」から対応するファイルを指定すると、フォルダ付きの参照先を保持します。「一覧の絵をこの地図に使う」は確認後に参照先を切り替えます。マスの絵番号や仕掛けはそのままなので、素材を切り替えると見た目が変わります。

通行・宝箱・階段などは選択マスの設定を入力し、「このマスに設定を反映」を押します。未反映の入力がある間は、保存・プレビュー・マス選択・塗り・新規地図・見本や別ファイルへの地図置換を止めます。保存ボタンの下の案内から反映するか、「入力を元に戻す」でそのマスの未反映入力だけを取り消し、元の操作をもう一度行います。自動反映はしません。「このマスの仕掛けを消す」も未反映の編集として扱い、反映してから保存します。不正な設定は元の地図へ書き込まず入力を残します。絵を壁にすることと、歩けなくすることは別です。保存はPCへのファイル出力です。別画面への引継ぎは統合JSONを保存し、送り先で読込内容を確認して適用します。画面間で絵や設定は自動同期されません。

地図全体の設定は入力を終えると反映します。敵の表はJSONの構文と構造、敵の出やすさは0〜255、開始位置は現在の地図内の整数を確認します。空欄や小数の数値は拒否します。敵の表の空欄または {} は表なしとして扱います。誤りがある間は入力全体の反映・ファイル保存・プレビューを止め、入力と元の地図を保持します。保存ボタンの下の案内にある項目を押すと、設定欄を開いて該当入力へ移動できます。修正後に保存し直してください。敵の表の横にはJSONの例と項目の意味を説明しています。

保存・読込ボタンの下に、入力中・未反映、未保存の変更、開いたファイルから変更なし、最後にダウンロードを開始したファイルを表示します。未保存・入力中は黄色、書き出し後は緑、開始失敗は赤の枠と背景で示します。検証OKや設定反映だけではファイルに残りません。未保存の変更がある状態で新規・見本・別ファイルへ置き換える際は確認し、キャンセルすると編集を残します。統合JSONの画像を引き継いで編集した場合、通常JSON/YAMLは地図設定だけなので「画像と設定をまとめて保存」を使ってください。ブラウザで確認できるのはダウンロード開始までです。OS側で保存を中止した場合や、その後のディスク書込失敗は検知できないので、保存先のファイルを確認します。

利用案内は [start.html](../start.html)、各画面の説明と目的別リンクは `index.html` / `editor.html` / `assets.html` / `tileset.html` / `unified-preview.html` にあります。共通の表示は `src/editor-guide.css`、説明から操作欄を開く処理は `src/editor-guide.mjs` です。

## 次回の確認範囲と未実装の区別

次のUI作業では、初期表示だけでなく、素材選択、描画、スクロール、選択マスの設定反映、保存、再読込までを続けて確認します。説明にあるボタンが実画面内に見えているか、押して実際の絵や保存データが変わるかを確認してください。利用者から追加の画面や指摘が来た場合は、その状態を優先して再現します。保存・再読込はPR #124でファイル選択からの実操作を検証しました。自動接続のドラッグ後に設定が保存されない問題はPR #125でブラウザ再現・修正・保存再読込の確認まで完了しました。地図の横・縦の変更はPR #126で、マス配列・選択欄・開始位置・統合JSONの画像保持を含めて修正しました。通常の地図読込の座標・開始位置検査と失敗時の保持はPR #127で確認済みです。別素材を参照する地図の保存と明示的な素材読込はPR #128で確認済みです。未反映のマス設定の保護はPR #129で確認済みです。地図全体の敵の表・数値入力の検証はPR #130で確認済みです。地図の未保存状態・最後の書き出しと、置き換え前の確認はPR #131で追加しました。次は「画像を描く・加工する」側で、編集用JSON・PNG・地図全体・1マスの保存範囲が実操作と一致し、未保存のまま新規・読込・画面を閉じる場合に編集内容を失わないかを確認してください。PR #131の未保存追跡はindex.htmlの地図設定側だけであり、editor.htmlやtileset.htmlの未保存追跡まで実装済みとは扱いません。

道具が見えるかの検証を `locator.click()` だけで済ませません。Playwrightが隠れたボタンまで自動スクロールし、利用者の見失う状態を隠してしまうためです。最新試験は画面内への収まりと重なりを検査し、画面座標で塗り・矩形のボタンを押します。

ゲーム本体の試遊、会話本文・商品表・戦闘内容の制作、画面間の編集データの自動共有は追加していません。画像・地図・1マスの編集用JSONはすべてダウンロードでき、対応する「保存した〜JSONを開く」からファイルを選んで復元できます。従来のテキスト欄への出力・貼付読込も残しています。1枚画像JSONに加工前の元画像や操作履歴は含まれません。これらを一括で完成済みと説明しません。

選択タイルの整列・均等配置、素材の正式採用やゲームへの適用などは既存の残課題です。今回のハンドオフ更新では着手していません。利用者が開いている配信先URLはこの会話では提示されておらず、最新修正の利用者側での表示確認も未取得です。確認済みなのはリポジトリへの統合と、CIで実際に配信したページのブラウザ操作です。

---

## 従来の素材制作・開発状況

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

## 地図の未保存状態と置き換え前の確認（2026-11-18）

[PR #131](https://github.com/TomTomYoung/DQ1Editor/pull/131) で、地図の保存データを比較して未保存状態を表示します。セル、仕掛け、開始位置、寸法、地図全体の設定、素材参照を含みます。マスの選択・ズーム・グリッド表示だけでは変更扱いにしません。旧ファイルの任意項目へ初期値を補う場合や、オブジェクトのキー順が違う場合は同じ内容として比較します。未反映のセル入力、地図全体の入力と検証エラー、未適用の寸法も別に判定します。beforeunloadではこれらと反映済み・未保存の変更を保護します。

新規・見本・通常ファイル・統合JSONへの置き換え前に確認し、取消時は現在の地図、入力、統合JSONの画像・レイヤーを保持します。通常ファイルは形式検証を先に行い、不正ファイルでは編集破棄の確認を出しません。同名ファイルの再選択もできます。統合JSONの取消時は適用元を更新せず、待機中のファイルを残して再試行を可能にしました。新規作成に指定した寸法は新しい地図に使うので、その入力だけでは破棄確認を出しません。従来の未反映セルの反映・取消要求は維持します。

見本の非同期読込前後で地図・入力が変わっていたら、完了時に再確認します。通常の標準素材の初期読込だけで未保存扱いにはしません。書き出しは実際の内容の署名と地図オブジェクトを保持し、開始後に追加された編集や別の地図を保存済み扱いにしません。プレビューや検証では保存基準を更新しません。ダウンロード開始に失敗した場合も変更を保持します。

統合JSONから画像を引き継いだ地図を編集した場合、通常JSON/YAMLは部分的な書き出しとして案内し、統合JSONの保存まで未保存を維持します。画像自体はこの画面では編集しません。画像を含むファイルを開いただけで未変更の状態は、元ファイルに戻せるため未保存とは扱いません。ダウンロードのOS側の完了や中止はブラウザから確認できないので、「ダウンロードを開始したファイル」と保存先の確認を表示します。

Node5件、初心者操作6件、画像保存復元2件を追加しました。保存範囲、旧ファイルの初期値、取消と再試行、遅延読込中の編集、ダウンロード開始失敗後の再試行、寸法入力の未適用状態、390px表示、画像レイヤーの保持、古い書き出しと新しい編集・地図の競合を確認します。初回CIは新規試験の関数復元をPlaywrightが関数呼出しと解釈して1件失敗しました。復元を関数ブロック内へ移し、製品の検証を弱めずに修正しました。画面キャプチャで未保存表示が補足文に埋もれていたため、文字・背景・枠の表示も調整しました。続く画像保存試験では、初回素材の読込中に寸法を入力すると、自動設定された素材参照まで未保存扱いになり、新規作成が取消される競合で4件失敗しました。初期素材の基準更新は未反映の入力ではなく、保存対象の地図自体の変更で判定するよう修正しました。初回のAtlas取得を止めて寸法を入力し、応答を返してから新規作成する回帰試験を追加しています。待機時間を延ばしたり、試験側で破棄確認を一律承認したりする修正ではありません。

ローカル環境は復旧し、最新リモートの対象ファイルを取得して編集しました。作業フォルダは完全なgit cloneではなく部分コピーです。対象ファイルだけをリモートのbase treeへ反映しています。Chromium操作はActionsのHTTP配信で実施し、取得した保存状態のキャプチャも目視確認しました。利用者の配信先での表示確認は未取得です。

## 地図全体の入力検証と修正案内（2026-11-18）

[PR #130](https://github.com/TomTomYoung/DQ1Editor/pull/130) で、不正な敵の表のJSONを無視して以前の表を保存する処理と、数値の小数をparseIntで切り捨てる処理を修正しました。修正前master `39f8cfb1f7fa81438dd9b23df292620712fa2e24` の実際のsyncMapFormToStateを、DOM値の代役を渡して実行し、敵の出やすさ1.5が1になり、不正JSONでも以前の表が残ることを再現しています。

readMapFormCandidateは地図全体のフォームを候補として検査し、不正な項目が1つでもあれば候補を返しません。同期は検査後にまとめて確定するため、同時に入力中の名前・素材参照などが一部分だけ反映されることを防ぎます。以前に確定した地図と今回の入力は保持します。数値は空欄を拒否し、NumberとNumber.isSafeIntegerで値を確認します。敵の出やすさは0〜255、開始位置は現在の幅・高さの範囲内です。地図名・識別名・素材参照の文字列を勝手な初期値へ置き換えません。

敵の表は既存のMAP_SCHEMA.properties.encounter_tablesをAjvで検査し、必須項目・候補数・型・重みの下限・余分な項目を日本語で案内します。入力のJSONはtextContentで扱い、表名にHTMLのような文字列があってもHTMLとして挿入しません。空欄または {} は表を空にする明示的な指定です。読み込んだ旧ファイルで任意項目が省略されている場合、フォームへundefinedを表示せず、BGMは空・敵の表は {}・遭遇率は24・遭遇有効はtrue・開始位置は従来どおり0,0,Sを表示します。

#mapFormNoticeの案内ボタンは対象入力のdetailsを開いてスクロール・フォーカスします。入力を離した時のchangeでも同じエラー表示を作り直さず、案内ボタンのクリックが途中で消えないようにしています。aria-invalidと枠線で入力欄も示します。不正な地図入力がある間は、他の操作による検証OKでエラーを隠しません。修正してエラーが消えても未検証表示へ戻し、ファイル保存と区別します。

通常JSON/YAML・統合JSON・プレビュー・形式確認・寸法変更で共通の入力検査を通します。統合書出しは非同期準備の後にも再検査し、その間に壊れた入力を書き出しません。開始位置を置く道具で座標を直した場合は入力エラーの表示も更新します。YAML機能が取得できない場合の保存は理由とJSON保存を案内します。今回のブラウザ試験ではYAMLの外部CDNを従来どおり遮断し、不正入力の保存停止を確認しています。YAMLファイルの往復を追加検証したとは扱いません。

Node7件、初心者操作4件、画像保存復元1件を追加しました。正しい値・false・0の保持、空欄・小数・範囲外の拒否、JSONの構文と構造、元データの保持、修正後の保存・再読込、旧ファイルの任意項目初期化、390px幅でエラー案内を画面座標でクリックして入力へ戻る操作、統合JSONの画像・レイヤー保持、非同期書出し中の入力変更を確認します。

この工程の途中でローカル実行環境が利用不能になりました。以後の変更はGitHubから取得した原文へ適用し、リモートのbase treeを保持して対象ファイルのみ反映しました。最新ソースはリモートmasterを正本としてください。以前のローカルindex.html等がPR #129のまま残っている可能性があります。Chromiumの実操作・画面内座標の検査・キャプチャ生成はActionsで実行し、今回のキャプチャ画像を手元で目視したとは扱いません。

## 未反映のマス設定を保持（2026-11-18）

[PR #129](https://github.com/TomTomYoung/DQ1Editor/pull/129) で、入力中も以前の「設定を反映しました」が残り、保存時に古い値が出力され、選択・地図置換で入力が消える問題を修正しました。反映済みフォームの値と現在の入力値を比較し、動的な仕掛け項目・falseの選択も含めて未反映を判定します。手で元の値に戻した場合も未反映表示を解除します。

保存ボタンの下に対象座標と未反映状態を表示し、その場で「入力した設定をこのマスに反映」「入力を元に戻す」を使えます。通常JSON/YAML、統合JSON、プレビュー、検証、クリック／ドラッグの塗り・選択、別タブからの選択通知を保護します。保存や選択は反映・取消後にもう一度行います。入力途中の値を黙って自動反映する方式ではありません。未反映の入力がある場合のページ離脱にはブラウザ標準の確認を要求します。PR #129の時点ではファイル未保存の地図全体を追跡していませんでした。PR #131で地図全体の追跡を追加しています。

新規地図・見本・通常地図ファイル・統合JSONの適用、選択中のマスが削除される縮小も未反映の入力を保持して停止します。通常ファイルは解析・検証を先に行うので、不正ファイルの原因表示と同名ファイルの再試行は維持します。見本の非同期読込中に新しい入力が始まった場合も、完了時に再確認して古い読込結果を適用しません。選択マスが残る拡大・縮小は既存どおり入力を保持します。

反映は候補のセルを別に作り、HTMLの必須／数値検査と既存スキーマ検査を通してから既存セルへ確定します。検証前にstate.mapを変更しません。「このマスの仕掛けを消す」はフォームを空にする編集になり、元に戻す／反映ができます。操作説明をindex.htmlとstart.htmlに追記しました。

初心者操作6件と画像保存復元1件を追加しました。保存・描画・選択・他タブ通知での保護、不正値を反映しないこと、修正後の保存再読込、仕掛け削除の取消とfalse保持、新規・読込・縮小・遅延した見本読込からの保護、390px幅で案内ボタンの画面座標クリック、統合JSONの画像・レイヤーと入力の保持を検証します。既存の読込失敗・素材通信失敗の試験は、新しい未反映保護に沿って明示取消または保存停止を確認します。

## 地図の素材参照先と表示する絵の一致（2026-11-18）

[PR #128](https://github.com/TomTomYoung/DQ1Editor/pull/128) で、通常JSON/YAML保存時に地図のtilesetが一覧の素材参照へ置き換わる処理を除き、フォームの参照文字列を保持するようにしました。統合JSONにも同じ地図参照を使います。空の参照先をフォーム同期で勝手に補いません。新規地図や明示的な素材選択による参照設定とは区別します。

`mapTilesetMatches` で文書の基準URLに対して参照を比較します。異なる場合は地図を空のマスで表示し、塗り・矩形・自動接続・絵を拾う操作を停止します。通行や仕掛けの編集、ファイル保存は使えます。一覧には現在読み込んでいる素材が残り、必要な参照先と次の操作を説明します。

`src/gameplay-tileset-loader.mjs` は「この地図の絵を読み込む」から、参照先のManifestとそのatlas.imageをManifest基準の相対URLで取得します。通常の画像参照にも対応します。定義の検査と画像のデコード・寸法確認後にだけ素材を入れ替えます。失敗時は地図・参照先・以前の素材を保持し、再試行できます。通信失敗の理由を日本語で表示し、エラー時にも必要な参照先を残します。地図を開くだけで外部の参照先へ自動アクセスする方式にはしていません。

「PCの部品ファイルを選ぶ」は元の地図参照を保持した指定です。通常の自分の部品読込は選んだファイル名を参照先にします。画像だけを開いた場合も、保存不能な一時blob URLではなくファイル名を記録します。PCの画像そのものは地図JSONに埋め込まれません。等間隔画像では従来どおり部品1枚の大きさを指定します。

「一覧の絵をこの地図に使う」は、参照先が変わり絵番号がそのまま残ることを確認してから変更します。取消時は元の参照を維持します。読込中に別の地図・素材へ切り替えた場合は要求番号と参照先を確認し、古い結果を破棄して一時画像URLを解放します。手動のManifest／PNG／画像読込にも古い応答を適用しない処理を追加しました。参照IDの確認処理も、await中に素材や地図が切り替わった場合は破棄します。ブラウザ試験で画像だけのモードへ切り替えた瞬間にnullのManifestを検査するエラーが出たため、開始時の地図・セル配列・Manifestを保持し、継続時に同一性を確認するよう修正しました。試験ではこの入れ替わり順を明示的に再現しています。

追加検証はNode6件、初心者操作4件、画像保存1件です。参照先の保持、別素材で誤描画しないこと、HTTP上の実部品定義・PNGを読み込んで塗り直すこと、失敗後の再試行、遅延応答の破棄、PCファイルでフォルダ付き参照を維持すること、明示変更の取消／実行、一時URLを保存しないこと、統合JSONの画像・レイヤー保持を確認します。

## 地図ファイルの検証と読込失敗時の保持（2026-11-18）

[PR #127](https://github.com/TomTomYoung/DQ1Editor/pull/127) で、通常の地図読込に座標の整合性検査を追加しました。修正前master `a877f5a71ad3c5c90bf49ae8d54049487dbba6a5` の実際の内蔵スキーマとAjvを実行し、欠落・重複・範囲外のマス・範囲外の開始位置がすべてtrueになることを再現しました。

`mapLayoutErrors` で横・縦1〜256の整数、全座標の存在、一意性、範囲、開始位置を検査し、既存Ajvの形式検査と組み合わせます。この `state.validators.mapValidate` は通常読込、統合JSONの適用、寸法変更、形式確認、通常保存、統合保存に共通です。マス配列の並びは任意のまま保持し、別地図への階段・ワープの移動先はこの地図の寸法で制限しません。従来どおり開始位置を省略したファイルは形式上受け付けます。編集画面のフォーム同期で初期座標が補われる既存挙動は変更していません。

読込はファイル取得・解析・検証を終えてから置き換えます。失敗時は地図・選択・未反映のマス設定・統合JSONから引き継いだ画像の状態を変更しません。読込中はbody.inertで編集を止め、成功／失敗時に元へ戻します。要求番号で古い読込結果を捨て、新規地図・見本の地図・統合JSONの適用が優先された場合も古いファイルで上書きしません。通常の素材自動読込は地図を置き換えないため継続できます。別の地図へ切り替えた場合は前のファイルの読込結果を消し、古いファイル名の成功表示を残しません。

`#mapImportStatus` に結果と具体的な問題を表示し、文字列はtextContentで扱います。通常の形式検証欄も同じ表示方式へ変更しました。同じファイルを再選択できるようfile inputを解放します。大文字の.JSONにも対応し、YAML機能が取得できなかった場合や別形式を選んだ場合は理由と対応する操作を案内します。YAMLライブラリの配信元変更は今回行っていません。

初回のブラウザ実行では、試験がJavaScriptのundefinedをPython経由でnullへ変換して保存してしまい、再読込時に文字列型検証で1件失敗しました。試験の取得方法を実際のJSON保存と同じJSON.stringify往復へ揃えました。検証を弱めたり、nullを文字列として受け付けたりはしていません。

追加検証はNode7件、初心者操作3件、画像保存1件です。元データを変更せず不正な座標を拒否すること、正しい並び替え済み地図の編集・保存・再読込、範囲外の開始位置で保存を止めること、修正した同名ファイルの再選択、読取失敗、古い遅延結果、失敗時に統合JSONの画像引継ぎを維持することを確認します。

## 地図の大きさ変更と開始位置の保存（2026-11-18）

[PR #126](https://github.com/TomTomYoung/DQ1Editor/pull/126) で、横・縦の入力値だけが変わり、追加範囲を塗れず、削除したはずの範囲が保存される問題を修正しました。寸法入力は下書きとし、「この大きさに変更」でマス配列と同時に反映します。ズーム・グリッドの変更では寸法の下書きを適用しません。各辺1〜256マスを入力範囲とし、新規地図も同じ検査を通します。

`src/gameplay-map-resize.mjs` は左上基準で既存マスの全設定を保持し、増えた座標だけ追加します。縮小前に削除するマス数・画像・仕掛け・統合JSONのレイヤー削除を説明し、範囲外になる開始位置の移動も確認します。取消は元データと統合JSONの引継ぎ状態を保持します。選択マスが残る場合は新配列のマスへ参照を更新し、設定欄の未反映の入力も維持します。選択マスが削除された場合は設定欄を無効にします。

統合JSONから引き継いだ画像・レイヤーも同じ座標で拡大・縮小し、新しい座標は空の画像セルにします。保存時に寸法不一致で停止しません。`prepareResize` は準備中に状態を書き換えず、確定時にだけ読込待ちを無効化し、適用済みの元ファイルを差し替えます。その他のメタデータを保持します。

開始位置を地図上に置く道具は、開始位置フォームの座標も同期します。従来は保存時のフォーム同期で古い座標へ戻る経路がありました。

追加検証はNode7件、初心者操作3件、画像保存1件です。座標保持、拡大先で別の絵を実際に塗ること、未反映の設定入力の維持、縮小の取消／実行、開始位置の移動、通常JSONと統合JSONの保存・再読込、保持した画像レイヤーの画像側エディターでの復元、不正寸法、遅延読込の失効を確認します。

## 自動接続で塗った後の設定反映（2026-11-18）

[PR #125](https://github.com/TomTomYoung/DQ1Editor/pull/125) で、「つながる形で塗る」のドラッグ後に通行・仕掛けなどの設定が保存されない問題を修正しました。自動接続は周囲のマスも含めて新しいオブジェクトを返しますが、mousemove経路が選択中のマスを更新していなかったためです。クリック・ドラッグとも `paintConnectedCell` で現在の地図上のマスを取得し、設定欄を最後に塗ったマスへ更新します。

接続ルールの選択から道具を有効にし、未選択へ戻した場合やルールのない素材へ読み替えた場合は「マスを選ぶ」へ戻します。`#autotileStatus` に利用できない理由を表示し、`#toolHelp` で周囲の絵も変わること、通行や仕掛けは別に設定することを説明します。

修正前head `000a4df5fb31c060ffd379a44a267e0d2817beac` の [Actions 44272556399](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44272556399) では既存初心者操作11件が成功し、追加した自動接続2件が失敗しました。1件は選択マスが現在の地図から外れること、もう1件は同じマス内でマウスを少し動かした後に通行不可が保存されないことを再現しています。

修正後は実際の `overworld-road-generated-r001/generated-16` の部品定義とPNGを使い、折れ曲がる道の接続形・先に設定した通行不可とfalseの進行状態・終点へ追加した階段と遭遇率を、ファイル保存と再読込まで確認しています。新規初心者操作試験は計3件です。読込に使うダウンロードファイルは名前を `.json` にして渡します。Playwrightの一時保存先名には拡張子がなく、そのまま渡すとYAMLとして扱われるためです。

## 保存ファイルから編集を再開（2026-11-18）

[PR #124](https://github.com/TomTomYoung/DQ1Editor/pull/124) で、1枚画像JSONを `pixel-art.json` としてダウンロードし、画像・地図・1マスの編集用JSONをファイルから直接読み込めるようにしました。画面内と `start.html` に、何を保存し、どのボタンで復元し、どの範囲を置き換えるかを記載しました。既存のJSON形式とテキスト欄は維持します。

ファイル読込開始時に操作を止め、既存の検証処理を通してから反映します。選択した1マスの読込先は読込開始時に確定します。同じファイルの再選択、失敗後の操作再開にも対応しました。画像のJSONには編集中の画素・色数などの設定を保存しますが、加工前の元画像と操作履歴は含めません。

`test/visual-document-browser.py` に5件を追加しました。地図のファイル保存と画面再読込後の復元、別形式や不正JSONの拒否、1マスの復元と他のマスの保持、実際に描いた画素と設定の画像JSON／PNG往復、読込失敗後の再試行、遅延したファイル読込中に別タブから選択通知が届いた場合の復元先を検査します。初回CIでは `test/monster-approval.test.mjs` の固定文字列検査が整形上の空白に反応して1件失敗したため、同じメタデータ保存処理を空白に依存せず検査するよう修正しました。画像寸法の試験は比率維持による高さの連動更新を待つため、幅を入力後にTabで確定してから次へ進みます。幅・高さへ連続してfillすると更新と次の入力が重なるため、その手順では検証しません。最終結果は下記「8. 検証」を参照します。

## 地図の道具を固定表示（2026-11-18）

地図欄を下へスクロールすると「絵を塗る」などの道具が欄の上に隠れていました。道具一式を地図のスクロール領域から外し、ページ全体をスクロールする狭い画面では上端へ固定します。ブラウザ試験では1440/1051/390幅でスクロールした後、道具が画面内に収まり、実際の画面座標でクリックできることを検証済みです。locatorの自動スクロールでこの不具合を見逃さないようにしています。

## 初期状態で塗れない不具合の修正（2026-11-18）

標準素材が未読込で選択IDが -1 のまま塗り道具だけ使えていたため、`index.html` 初期表示時に標準素材を自動で読み込むようにしました。自動読込・再試行は編集中の地図を置き換えません。見本の地図を開く操作だけが地図も読み込みます。素材未準備時は塗り・矩形・自動接続を無効にし、状態と再試行を表示します。古い自動読込が後から返っても、ユーザーが開いた素材や地図を上書きしません。

素材一覧を左欄の先頭、道具を地図の直上へ移動しました。縮小表示された素材一覧のクリック座標を補正し、画像外の空白を選べなくしました。新規ブラウザ試験は、見本を開かない起動からの実描画・矩形塗り・保存、素材読込失敗後の編集保持と再試行、標準素材の遅延応答と自分の画像の競合を確認済みです。

矩形塗り直後に選択マスの設定欄へ古い絵番号が残り、設定反映で絵が戻る不具合も修正しました。標準素材の参照先は相対パスで保存します。

## 初心者向けUI（2026-11-17）

ユーザー指示により、機能追加より先に「何ができ、何を使うと何が変わるか」を明確にしました。利用者向け説明は [はじめに](../start.html) が入口です。

目的別の共通ナビゲーション、各画面の手順と保存範囲、地図の設定項目と画像加工用語の日本語化、部品読込の配置変更、詳細操作の折りたたみを追加しました。ファイル形式・既存のデータ互換性は維持します。

地図画面は「マスを選ぶ」を初期状態にしました。マウス移動だけで対象マスが切り替わる挙動を修正し、フォームに数字を入力しても道具が切り替わらないようにしました。矩形ドラッグの終点更新は維持します。道具と選択マスの設定を各欄の先頭へ移動し、マスを選んでいない間は設定を操作できなくしました。地図を読み替えた後に古いマスへ反映する問題も防ぎます。

仕掛け11種類に、入力項目と保存される設定の説明を付けました。進行状態を無効（false）で保存したマスを再選択すると有効（true）が表示される不具合も修正しています。

画像側の地図／セルの編集用JSONは、従来のテキスト欄への出力に加えてファイルもダウンロードします。当時の1枚画像JSONは欄への出力だけでしたが、PR #124でファイル保存・直接読込も追加しました。

ブラウザ検証は `test/beginner-ui-browser.py`。目的別リンク、マス選択、通行・階段の設定と保存／再読込、矩形塗り、数字入力、画像モードへの直行、地図編集用JSONダウンロード、部品ZIP、1440/390表示、無効にした進行状態の再選択・再保存を確認します。既存の素材ブラウザ試験は詳細操作を開いてから実行し、新しい試験が初期の折りたたみ状態を確認します。

ゲームの試遊、会話文・商品表・戦闘データの作成、複数画面の編集データの自動共有は今回追加していません。実装済みとして説明しないでください。

検証: [PR #121](https://github.com/TomTomYoung/DQ1Editor/pull/121) の最終head `0d8480b80d8046d2745585b04474ad0372244a30`、[Actions 44107903985](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44107903985) でNode187件、初心者操作7件、素材編集46件、画像保存復元14件が成功しました。後続のPR #122・#123を含む最新結果は下記「8. 検証」を参照してください。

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

[マップ／セルの編集用JSON保存](./visual-document-v2.md)を実装しました。v1入力、CELLレイヤーの型・順序・属性・元画素・現在レイヤーを扱い、復元前にPNGを検査します。[統合JSONの編集と再書き出し](./unified-editor-design.md#統合jsonの編集と再書き出し)を実装しました。旧形式入力とファイル切替のブラウザ試験を追加しました。旧画像JSONの平坦配列・二次元配列・空セルを同じように読み込めます。透明セルを除外する切り出しも実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠への移動・複製・空白追加も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。既存の次候補は選択タイルの整列・均等配置です。現在の依頼は冒頭のUI改善を優先します。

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

透明セルを除外する切り出しを実装しました。隣接タイルの継ぎ目プレビューも実装しました。アトラスの空き枠操作も実装しました。[複数タイルの一括移動](./tileset-atlas-editor-spec.md#複数タイルの一括移動)も実装しました。既存の次候補は選択タイルの整列・均等配置です。現在の依頼は冒頭のUI改善を優先します。

C0〜C7を作り直しません。

仕様正本:

```text
doc/tileset-atlas-editor-spec.md
```

---

## 5. content-production — 既存の制作状況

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

最新の実装検証は [PR #131](https://github.com/TomTomYoung/DQ1Editor/pull/131) の最終head `4ab686d50b3827ddb629e1aca07fd91df79294a2` です。[Asset library tests 44319324916](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44319324916) と [Node tests 44319325100](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44319325100) はともにsuccessでした。検証対象のツリーは統合済みです。masterへ直接pushされた別runの完了確認とは区別します。

全体Node219件、初心者操作40件、素材編集46件、画像保存復元26件の計331件が成功しています。今回は未保存状態の表示、置き換え取消、遅延読込中の編集保持、書き出し失敗後の再試行、古い書き出しが新しい編集・別の地図の保存状態を変えないこと、画像込み保存との区別を追加しました。PR #130では地図全体の入力検証と修正案内、以前の値を黙って保存しないこと、統合JSONの非同期準備中の入力検査を追加しました。PR #129では未反映のマス設定を保持する操作と、入力検証・明示取消・統合JSONの画像保持を追加しました。PR #128では素材の参照先保持と一致確認、参照先の実部品定義・PNGの取得、失敗後の再試行、古い応答の排除、PCの部品ファイルによる参照保持、明示的な素材変更、一時URLを保存しないこと、統合JSONの画像レイヤー保持を追加しました。既存の初心者操作試験には、地図ファイルの座標検査、選択維持、通行・階段設定の保存再読込、矩形塗り、数字入力、画像モード、JSON・ZIP保存、無効の進行状態の保持、見本を開かない起動からの実描画、素材失敗と再試行、遅延読込と手動素材の競合、スクロール後の道具の表示・クリック、自動接続のドラッグ後の設定反映、拡大・縮小と未反映入力の維持を含みます。全6画面の1440/390幅と、道具について1440/1051/390幅を確認しています。

[PR #127](https://github.com/TomTomYoung/DQ1Editor/pull/127) の最終head `b316174083a3c830930da4b6f59bddf01d3948ac`、[Actions 44281292421](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44281292421) ではNode201件、初心者操作20件、素材編集46件、画像保存復元21件の計288件が成功しました。

[PR #126](https://github.com/TomTomYoung/DQ1Editor/pull/126) の最終head `faaa62e362c7603b7d341b23a365a1e2590cf730`、[Actions 44277295958](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44277295958) ではNode194件、初心者操作17件、素材編集46件、画像保存復元20件の計277件が成功しました。

[PR #125](https://github.com/TomTomYoung/DQ1Editor/pull/125) の最終head `ae7c0038d102981f660a2cd0a1cfdff763d68d74`、[Actions 44273676758](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44273676758) ではNode187件、初心者操作14件、素材編集46件、画像保存復元19件が成功しました。

[PR #122](https://github.com/TomTomYoung/DQ1Editor/pull/122) の最終head `d57ac6a3a2039379e5e65323668f81d48063b484`、[Actions 44112332474](https://github.com/TomTomYoung/DQ1Editor/actions/runs/44112332474) では、Node187件、初心者操作10件、素材編集46件、画像保存復元14件が成功しています。PR #123でスクロール後の道具確認を1件追加しました。

画面キャプチャは最新Actionsの `asset-library-browser-results` artifact（ID `14433889054`）にあります。`beginner-ui/map-tools-scrolled-1440.png`、`map-tools-scrolled-1051.png`、`map-tools-scrolled-390.png` が固定表示の確認用です。`beginner-ui/map-reference-load-failed.png` は素材読込失敗時の説明と設定保持、`map-reference-loaded.png` は参照先の絵を読み込んで塗り直し、保存・再読込した画面です。`visual-document/test_22_referenced_material_loading_keeps_unified_images_and_reference.png` は統合JSONの画像・レイヤーと参照先の保持を確認した画面です。`beginner-ui/pending-settings-390.png` は未反映案内と反映・取消ボタンの390px表示です。`visual-document/test_23_pending_gameplay_settings_keep_retained_images_and_reject_replacement.png` は未反映設定の保護後に画像・レイヤーを保持して保存・再読込した確認です。`beginner-ui/map-settings-error-390.png` は地図全体の数値エラーと入力欄への移動ボタンの390px表示です。`visual-document/test_24_invalid_map_settings_preserve_unified_images_and_block_async_export.png` は地図入力の修正後に画像・レイヤーを保持して保存・再読込した確認です。`beginner-ui/map-unsaved-status-390.png` は未保存表示と最後のファイル名の390px表示、`visual-document/map-saved-with-images.png` は画像を引き継いだ地図の保存状態です。今回取得したこの2枚も目視確認しています。artifactの保持期間は7日なので、期限切れ後は試験を再実行して取得します。

ブラウザ試験の実行コマンド:

```bash
python test/beginner-ui-browser.py
python test/asset-library-browser.py
python test/visual-document-browser.py
```

既存 `.github/workflows/asset-library.yml` はPlaywright 1.57 / Chromiumで上記と全Node検証を実行します。前セッションではローカルのPlaywright用Chromiumが未配置で、システムChromiumもソケット制約で起動できませんでした。今回もブラウザ確認はActionsのHTTP配信ページで行いました。次の環境でも同じ制約があるとは限りません。

当セッションのローカルディレクトリはGitHub APIで取得したファイルの部分コピーです。正規のgit cloneではないため、そのままpushしてリポジトリを置き換えないでください。今回の反映は、リモートのbase treeを保持して対象ファイルだけ更新し、期待するhead SHAを指定して実施しました。

過去の素材検証基準として、[PR #106](https://github.com/TomTomYoung/DQ1Editor/pull/106) の最終head `49e10138a2f059e1decfb9359258e3d7ab9642a6` で全体Node153件・素材管理ブラウザ23件・子供/魔術師専用検証が成功しました。反映後masterのNode workflowも成功しています。対象headと実行リンクは[全体進捗の検証欄](./project-status.md#最新の検証)へ記録しました。

基本:

```bash
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```

monster PNGを追加/差し替えた場合はIDAT zlib展開まで検証するmonster asset testsを必ず通します。

以下は各バッチ当時の検証履歴です。「今回」「最新head」はそれぞれの制作時点を指し、現在の結果はこの節の冒頭にあるPR #131の結果を参照します。

過去の素材バッチ[PR #80](https://github.com/TomTomYoung/DQ1Editor/pull/80)では、head `13af5caae77debf83088988d3f777fbf51f0bc54` の [Node tests #240](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37593077898)（149件）と [Asset library tests #45](https://github.com/TomTomYoung/DQ1Editor/actions/runs/37593077923)（ブラウザ統合18件）が成功しました。[ダンジョン壁差分の検証記録](./dungeon-wall-variation-generated-r001.md)は同バッチの結果です。P1の過去の棚卸し検証は[P1範囲確認r001](./p1-scope-r001.md)を参照します。室内間仕切りは[制作・検証記録](./interior-wall-autotile-generated-r001.md)に全112PNG保存/書出し、関連Node111件、259ファイル再現を保存しました。過去の[P1/UI範囲確認](./p1-minimum-ui-scope-r001.md)では当時の75 tileset・860PNG・UIのメモリ内定義fixtureを検査しました。今回の[追加状態アイコン範囲確認](./ui-status-icon-scope-r001.md)では、212依存照合・既存89 tilesetの意味往復・72既存PNGのデコード・UI26枚/Atlas一致・次回のメモリ内2定義・24セルの配置を検証しました。寸法図のブラウザ表示、6検査出力再現、関連Node27件・静的検査が成功。続く[状態アイコン制作](./ui-status-icons-generated-r001.md)では223依存・190出力再現・全12PNG保存/編集書出し・96合成のRGBA一致・144ラベル・24 UI条件を検証しました。既存90件を保持しcatalog92件、全91 tileset意味往復、関連Node27件・静的検査成功。全体CIの対象headと結果は今回のPR本文へ記録します。今回の[再棚卸し](./content-inventory-r001.md)では基準入力416件・全91 tileset・2,441画像参照・歩行80PNG/10 Atlasを照合。次バッチのメモリ内2定義・80時間境界・catalog100/101件境界を検査しました。9出力再現・関連Node30件・静的検査成功。最新headの全体CIは今回のPR本文へ記録します。[老人の範囲確認](./elder-walk-scope-r001.md)では442入力・既存96PNG/12 Atlas・全93 tileset・42地域参照を照合。計画中2定義、Node/ブラウザ各80時間境界、40表示条件、Python14出力再現を確認しました。原画0・production PNG追加0、catalog94件保持。Track A/Cの残課題全体の完了を意味しません。

---

## 9. 次に何をするか

現在の優先作業は冒頭「次回の確認範囲と未実装の区別」のUI改善です。以下は過去の素材制作・開発経緯と、明示的にその作業へ戻る場合の参照先です。

2026-10-04に、画像生成からのドット化とAIPaint直接作画を16種類・32px/16pxで比較しました。ユーザーの指示は、比較と各方式の作り方をdocへ格納すること、両方式の今回分を保持すること、今後の主な制作方式を画像生成からのドット化とすること、不足素材を一覧化することです。[比較記録](./map-chip-method-comparison.md) と [不足台帳](./asset-missing-list.md) を引き継ぎます。

2026-09-13に、`doc/TODO.md`の「デフォルトマップ読込」を完了しました。`index.html`の当時の「デフォルトマップ読込」（現在は「見本の地図を開く」）から、repository内のoverworld Manifest、Atlas、30×20 gameplay mapをatomicに読み込めます。現在は起動時の素材のみ自動読込も追加済みです。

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
