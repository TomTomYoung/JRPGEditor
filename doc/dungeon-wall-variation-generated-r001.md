# ダンジョン壁差分 r001

PR #79マージ後のmaster `3eefb8cc1306f6adcb28fabf01020613b4c763c7` を基準に、[ダンジョン壁差分r001](./dungeon-wall-variation-generated-r001.md) を制作・表示検証しました。既存の基本壁16形状と床2種をバイト保持し、生成原画から損傷・苔を各16形状へ展開。32px原稿・16px派生は各50枚（新規32・再利用18）、壁autotileは3定義です。素材管理72コレクション。次は壁差分の他地域展開とP1残項目の範囲を確認します。異なるrule間は対応maskの手動配置とし、ゲーム適用・正式採用は別工程です。

## 素材とID

| 種類 | 各寸法のID | 枚数 | 出典 |
|---|---|---:|---|
| 床 | 0, 1 | 2 | dungeon-generated-r001をバイト保持 |
| 基本壁 | 10..25 | 16 | dungeon-generated-r001をバイト保持 |
| 損傷壁 | 100..115 | 16 | 新規生成原画の中央を各形状へ合成 |
| 苔壁 | 200..215 | 16 | 新規生成原画の中央を各形状へ合成 |

32px原稿・16px派生の各50枚、合計100PNG（再利用36・新規64）。全て不透明な1セルで、Atlasは10列×5行。各寸法でRGBA内容が異なる50枚です。基本・損傷・苔のbitmask-4を各16形状・計3定義とし、animationsは0です。元Manifest・元PNG・既存マップは保持します。

## 原画と変換

組込みimage_genの参照編集を損傷・苔各1回実施しました。既存32px wall_mask_15をnearestで512pxへ拡大した参照と、1254×1254の生成原画2枚を保存。[実送信英語プロンプトと日本語訳](../assets/tilesets/dungeon-wall-variation-generated-r001/source/prompts.md)、[変換設定](../assets/tilesets/dungeon-wall-variation-generated-r001/source/conversion.json)に出典・原画SHA-256・再利用36PNGのSHA-256を固定しています。

原画全体をBOXで32pxへ縮小し、RGB最近色へ減色します。基本の7色を損傷に使い、苔には落ち着いた緑3色を加えます。各既存形状の中央x=4..27、y=4..23の480画素だけを合成。範囲外の544画素は対応する元PNGのままです。

完成32pxのmask15をBOXで16pxへ縮小し、既存16pxの8色（苔は緑3色追加）へ減色。中央x=2..13、y=2..11の120画素だけを元16px各形状へ合成します。範囲外136画素は元PNGを保持します。輪郭・接続口・壁面の縁・床目地を守るための合成であり、模様の手描き追加はありません。

生成原画は指定範囲外にも変化があったため、固定前画像4枚・寸法別マスク・新規64枚の全補正座標と前後RGBAを保存しました。固定前画像から完成各形状への変更数の合計は、32px損傷3,284・苔3,260、16px損傷808・苔808画素です。これは各形状を作る補正の延べ数です。最終PNGと対応元PNGの保護範囲不一致は0です。

元の基本壁からの内側変化は各形状で損傷35画素/12画素、苔72画素/20画素（32px/16px）。苔色は68画素/16画素です。単なる一括色置換ではないことを画素検査しました。32pxの亀裂の細い縁は16pxで簡略化しますが、斜めの暗い筋と緑の苔の塊を判別できます。大きな壁欠損や穴を表す素材ではありません。

## 接続とブラシ

全3×3系統の対応するbitmask辺と床2種の接続230,400辺画素、48×22の手動混在配置98,016辺画素、合計328,416辺画素を比較して不一致0でした。混在配置は全50IDと全48壁形状を含み、各maskの混在星形と長い横壁を表示します。基本・損傷・苔のmask0/10/15について3×3反復画像を保存しました。反復は模様確認用で、閉じた辺同士も表示します。

現行applyAutotileBrushは選択したrule内のmemberだけを接続相手にします。Nodeと実Chromiumで、各寸法3ruleの全16maskを正順・逆順の2通り（計192中心mask検査）と12×9の連結配置で確認し、異ruleが自動接続されないことも検査しました。素材編集画面にはブラシ描画UIがないため、画面検証は3定義の読込・素材選択・PNG書出しです。異ruleの混在は対応maskを手動指定する範囲です。

## 表示・回帰検証

生成原画2枚・英日プロンプト・変換設定・保護マスク・全補正座標・146ファイル再現を保存。全系統の対応辺と床、48×22混在配置の合計328,416辺画素が一致し、保護範囲の不一致0。実Chromiumで全100PNG保存と編集画面書出し、全96mask選択、選択・反復・混在Canvasを検証しました。各ruleのブラシ本体をNode/Chromiumで全16mask・正逆順・異rule非接続まで確認。390px横溢れ・例外・HTTP失敗0、関連Node111件・静的検査成功。GitHub全体CIはPRへ記録します。

Manifest検証と意味往復、原画・素材出典URLのHTTP読込、候補状態、全100PNGの不透明・寸法・Atlas一致を確認しました。PNG保存は素材管理100枚と編集画面100枚をそれぞれ元PNGの画素と照合し、選択・3×3反復・混在Canvasも各100回比較しました。スクリーンショットと機械判定を[証跡](../assets/tilesets/dungeon-wall-variation-generated-r001/evidence/)へ保存しています。

```sh
python assets/tilesets/dungeon-wall-variation-generated-r001/scripts/reproduce.py --check
node assets/tilesets/dungeon-wall-variation-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/dungeon-wall-variation-generated-r001/scripts/verify_browser.cjs
```

全素材はcandidate・user_approved=falseです。ゲーム適用・通行・イベント・正式採用は別工程。他地域への展開・窓/扉合成は未完了で、次は制作計画10.31の範囲確認を行います。
