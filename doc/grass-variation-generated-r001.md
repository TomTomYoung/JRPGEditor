# 草原差分 r001

PR #71マージ後のmaster `9da4f33acde8823de0926e142e05296bef66f891` を基準に、P1の草原差分を制作しました。既存grass_a/bを保持し、新規grass_c/dの2種を追加したcandidateです。32px原稿・16px派生は各4IDの独立2コレクション。素材管理は60コレクション、animations/autotilesは0です。

## 種類数と元素材の保持

既存A/Bは32pxでは異なりますが、16pxでは同一画素でした。1種追加では16pxの最低3種類を満たせないため、草むらCと若草斑Dの2種を新規生成しました。32pxは4種類、16pxは3種類の異なる画素内容です。16pxのA/BのIDは統合フィールドの参照を保持するため両方残します。

両寸法のA/B計4PNGは統合フィールドの元PNGをバイト再利用し、SHA-256を変換設定で検査します。元Manifest・PNG・ID・既存マップは変更しません。新バッチのID0/1が再利用A/B、ID2/3が新規C/Dです。

## 原画・変換

組込みimage_genでC/Dを各1回、入力画像なし、不透明背景で新規生成。原画2枚、[実送信英語プロンプトと日本語訳](../assets/tilesets/grass-variation-generated-r001/source/prompts.md)、[変換設定](../assets/tilesets/grass-variation-generated-r001/source/conversion.json)、既存4色パレットを保存しています。

各原画全体をBOXで32×32へ縮小します。RGB中央値を既存草色#568447へ移し、中央値からの色差をCは3倍・Dは2倍へ拡大して、既存4色のRGB最近色へ減色します。縮小で消える草の差分を残すための色調整で、別形状の描き足しは行いません。32px外周2pxを既存Aから固定。16pxは完成32pxをBOX縮小・同じ減色後、外周1pxを既存A16から固定します。全PNGは不透明です。

外周固定前の32px画像、固定マスク、各寸法の変更座標と前後RGBA、出典ハッシュ、ID対応、再現スクリプトを保存しています。全39ファイルの再現一致と、A/Bのバイト一致を検査します。

## 配置・接続

全4IDを手動配置する静止差分です。grassのterrain/passableを画像から推測しません。外周を既存Aと同じにしたため、今回の全4IDの組合せは上下・左右で一致します。元の草原Aが対応する地形との接続は同じ外周を使います。異種地形の未対応形状や角の接続まで追加対応したという意味ではありません。

3×3反復を各ID・寸法で保存し、24×18の配置には各種の単独反復、2×2単位混在、1セル単位混在を含めます。全16組合せの辺1,536画素、配置内の隣接辺39,456画素、合計40,992画素の照合で不一致0です。

## 検証

- 全39ファイル再現、A/B計4PNGバイト一致、全8枚不透明・4色以内、新規C/Dの縮小後差分、32px4種類・16px3種類。
- Manifest読み書き往復、candidate、各4枚・animations/autotiles0、各432配置セル、出典URL。
- 実Chromiumで全8PNG保存と画素一致、選択・3×3反復Canvas各8件、混在配置Canvas8件が見本と一致。
- 編集画面へ両寸法各4IDを受け渡し、名前・安定ID・書き出しPNGの画素一致を確認。
- 390px幅でページ横溢れ0、ページ例外・HTTP失敗0。ローカル関連Node111件と静的・変更対象空白検査成功。GitHub全体CIはPRへ結果を記録します。

[原画・素材・検証証跡](../assets/tilesets/grass-variation-generated-r001/) を保存しました。次は森林差分の最低2種類です。正式採用・統合フィールド差替え・ゲーム適用は別工程です。

```sh
python assets/tilesets/grass-variation-generated-r001/scripts/reproduce.py --check
node assets/tilesets/grass-variation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/grass-variation-generated-r001/scripts/verify_browser.cjs
```
