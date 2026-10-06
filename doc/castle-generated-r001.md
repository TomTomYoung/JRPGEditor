# 城内の最低部材 r001

更新日: 2026-10-06 (JST)

PR #57マージ後のmaster `b76c04fb646729acdabe3381e3095a88561bfb3e` を基準に、城内の最低12用途を32px原稿・16px派生の各72枚へ展開しました。状態は `candidate`、`user_approved: false` です。素材管理は独立2コレクションを加え、合計36コレクションです。既存セットと既定マップは保持しています。

## 制作物と出典

保存先は `assets/tilesets/castle-generated-r001/` です。[英語プロンプトと日本語訳](../assets/tilesets/castle-generated-r001/source/prompts.md)、[原画の参照・SHA256・変換条件](../assets/tilesets/castle-generated-r001/source/conversion.json)、[12用途の対応](../assets/tilesets/castle-generated-r001/usage-map.json)、[全144PNGの出典とID](../assets/tilesets/castle-generated-r001/id-mapping.json) を保持しています。

組込み画像生成を5回使用し、柱・玉座・上り階段・下り階段・手すりの原画5枚を作りました。モデル識別子はツールから公開されていません。室内r001の石床・壁・開閉扉・敷物の5原画を再利用し、原画の重複保存はせず参照パスとSHA256を記録しました。今回の144PNGは新しい城内パレットと接続条件で変換した派生です。

```text
0,1       石床・石床差分
10〜25    壁16形状（ID = 10 + N1/E2/S4/W8のmask）
50,51     東西に延びる壁の扉、閉・開
100〜103  柱 1×2 × 床2種
104〜111  玉座 2×2 × 床2種
112〜119  上り階段 2×2 × 床2種
120〜127  下り階段 2×2 × 床2種
128〜133  手すり 3×1 × 床2種
134〜151  絨毯 3×3 × 床2種
```

床2・壁16・扉2・物体26部材×床2種で72枚です。床別の部品を独立した物体種類として数えません。柱・玉座などの透過原画と、縮小後のマスク・透過画像も残しています。現在の単一チップ配置に合わせ、登録する部品は床別に合成した不透明PNGです。

## ドット化と接続

町・室内の16色を基礎に、今回使わない緑・青の枠を深紅と淡色の石へ置き換えました。玉座と絨毯の赤を保ちます。石床は原画の左上と右下の四半分から切り出し、目地を残す256px中間画像・3px MinFilter・材質別の階調調整を経て32pxへ縮小しました。暗い下り階段は専用の階調中心値175と石用の減色候補で段を残しています。

物体は原画アルファ200以上を採用し、BOX縮小後のアルファ128以上を不透明にします。絨毯以外は縦横比を保持して占有マス内へ収め、外側に最低4pxの床を残します。絨毯は既存敷物を88×88pxへ矩形変形し、96×96pxの3×3部材へ分割しました。変形と継ぎ目補正は再現手順に明記しています。

床の外周2pxを共通色に揃え、壁の接続辺には同一の石色プロファイルを使用しました。壁は中心の石塊と露出面を持つ4近傍16状態です。東西南北がすべて接続する壁でも、タイルの四隅には32px時2px・16px時1pxの床色の目地が残ります。斜め近傍を扱う完全な塊の輪郭ではありません。

手すりは中央を横に、絨毯は中央行・列を縦横に反復できます。補正前後の座標・RGBAは [画素検証記録](../assets/tilesets/castle-generated-r001/evidence/pixel-validation.json) に保存しました。16pxは完成32pxをBOX縮小して同じ16色へ減色した派生で、16px専用の描き直しはありません。

## 配置規則

[配置規則JSON](../assets/tilesets/castle-generated-r001/room-layout-rules.json) に壁のmask、扉、床別の物体ID、組み立て順、延長可能方向を記録しています。

壁は `castle-wall` のbitmask-4ブラシで配置します。扉は東西方向の壁mask10、ID20を手動で50または51へ置き換えます。扉は自動接続グループのメンバーではありません。扉の隣で壁ブラシを使い直す場合は、一度扉をID20へ戻して接続を再計算し、最後に扉へ戻します。開閉で変わるのは32pxの開口部 `[8,4,24,28]` 内だけです。

物体は床0・床1の対応部材を指定順に配置します。柱1×2、玉座と階段2×2、手すりは最低3×1、絨毯は最低3×3です。手すりは東西方向だけを延長します。絨毯は角・辺・中央の9部材で矩形を作ります。玉座を絨毯に重ねる専用合成や、物体の回転は含みません。

## 配置と検証

[16px・閉扉の見本](../assets/tilesets/castle-generated-r001/evidence/sample-16-closed-preview.png) と [開扉の見本](../assets/tilesets/castle-generated-r001/evidence/sample-16-open-preview.png) は38×28セルです。大広間、上下階段の部屋、小広間を配置し、床差分、内部のT字壁、独立壁、長さの違う絨毯と手すりを確認しました。ゲーム用の部屋間接続・通行・接触・階段遷移を持たない表示見本です。

両寸法計206,688画素の接続比較が成功しました。床2種の全辺、壁16形状の全対応隣接、露出壁と床、扉両状態、物体の外周、手すり・絨毯の反復と見本全体を対象にしています。複数マス絵の内部は自然な隣接色を保持し、12組の物体を完成絵へ再組立てして全画素一致を確認しました。

Manifest検証と往復変換、12用途のID網羅、原画からの再現が通っています。実際の `applyAutotileBrush` で全16maskを作り、配置見本の壁を正順・逆順に描いて同じIDになることも確認しました。扉を壁とみなす手動差替えは規則どおりに分けています。

実HTTPとChromiumで全144PNGの選択・反復Canvas、見本全画素、32PNGの取得、各寸法12の原画・出典URL、編集画面への各72枚・自動接続1定義の受渡しを確認しました。ページ例外・HTTPエラー0、390px幅でページ横はみ出し0pxです。[画面検証](../assets/tilesets/castle-generated-r001/evidence/browser-validation.json) と [Manifest検証](../assets/tilesets/castle-generated-r001/evidence/manifest-validation.json) を参照します。ローカルNodeの非monster範囲111件、静的検査も成功しました。GitHub側の全体CI結果はPRに記録します。

```sh
python assets/tilesets/castle-generated-r001/scripts/reproduce.py
node assets/tilesets/castle-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/castle-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読取検証し、`--output` はバッチ外の新規ディレクトリへ書き出します。Pillow・NumPyを使用し、画像生成を再呼出ししません。画面検証にはPlaywright・Chromium・日本語フォントが必要です。

全素材は静止画でanimationsは0、壁のautotilesは1です。人物歩行素材との実寸比較、多方向扉、縦方向手すり、追加装飾5用途、通行・接触・階段遷移、正式採用・既存マップ切替は後続です。次は [ダンジョンの最低9用途](./asset-production-plan.md#109-次バッチ-dungeonの最低部材) です。
