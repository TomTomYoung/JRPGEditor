# ワープ光4フレーム r001

PR #70反映後のmaster `5592d52bb757563ffd192e1f92b84925f1f26be4` を基準に制作計画10.21を実施しました。まずHANDOFFの基準PR・commitを同期し、その後、ワープ光を32px原稿・16px派生の各4枚へ制作した独立candidateです。各寸法1定義、200ms×4の800msループ、素材管理58コレクションです。

## 原画・変換

組込みimage_genで新規生成1回、入力画像なし、透過背景指定。光だけの2×2シート（1254×1254 RGBA）、[英語の実送信文・日本語訳](../assets/objects/warp-generated-r001/source/prompts.md)、[変換設定](../assets/objects/warp-generated-r001/source/conversion.json)、6色パレット、切り出し別透過マスクを保存しています。

原画の各位相を設定済み矩形で切り出し、alpha>=128を二値化。BOXで24×16へ縮小、RGB最近色による6色減色とalpha>=128の二値透過を行い、32×32の(4,8)へ配置します。完全透過RGBは0。16pxは完成した32pxだけからBOX縮小・同じ減色を行います。全コマの中心基準は32px(16,16)／16px(8,8)、画素の外接矩形中心のずれは各軸1px以内、四辺に透過余白、中央の開口を検査しています。生成画像以外から光の形を追加していません。

## マーカーと配置

Manifestには動く光だけを登録し、ID0〜3がf0〜f3です。既存objects-generated-r001のwarp_markerは変更・候補への焼き込みを行いません。両寸法の元PNGのSHA-256を変換設定に固定し、再生成時に検査します。Manifest・ID・元PNGは元コレクションのままです。

重ね順は「地域床→任意の静止マーカー→ワープ光」。placement-rules.jsonに参照先・中心基準・周期・境界を保存しています。5地域の比較は左から「光のみ／マーカーのみ／マーカー＋光」、それぞれ隣に主人公を置きます。全4位相のPNGと800msループGIFを各寸法保存しました。素材管理sample-mapは光だけの4セル再生確認用です。

## 検証

- 原画から53ファイルを再生成し一致。全8枚の二値透過・透明RGB0・6色以内・余白・中心・中央開口・4種類の位相差・マーカーの元ハッシュ保持。
- Manifestの読み書き往復、候補状態、出典URL、各寸法10件の200ms境界と800ms折返し。
- Chromiumの実画面で全8PNG保存と画素一致、全コマの選択・反復Canvas各8件、選択・配置Canvasの時間再生全4位相。
- 5地域×4位相×2寸法の40パネル（各3表示方式）がブラウザーの合成結果と画素一致。
- 編集画面へ各4枚・1定義を受け渡し、両寸法とも異なる4コマを時間再生。390px幅でページ横溢れ0、ページ例外・HTTP失敗0。
- 既存の関連Node111件と静的検査成功。全体Node・既存ブラウザー回帰はGitHub CIで確認し、PRへ結果を記録します。

再現時のPython・Pillow・NumPy・Chromiumとスクリーンショット用フォントはevidence/environment.jsonに記録しました。ブラウザー検証にはPlaywrightとChromiumを使います。日本語表示の撮影用にDQ1_FONT_CSSで任意のフォントCSSを追加できます。これは製品のCSS変更ではありません。

[検証証跡](../assets/objects/warp-generated-r001/evidence/) に画素・Manifest・ブラウザーJSON、PNG/GIF、Node実行記録を保存しています。候補の承認・ゲーム側の転移先・発火条件・当たり判定・適用は実施していません。

```sh
python assets/objects/warp-generated-r001/scripts/reproduce.py --check
node assets/objects/warp-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/objects/warp-generated-r001/scripts/verify_browser.cjs
node test/p0-static-check.mjs
node --test test/*.test.mjs
git diff --check
```
