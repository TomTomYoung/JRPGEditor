# ダンジョンの最低部材 r001

更新日: 2026-10-06 (JST)

PR #58マージ後のmaster `50d53d9cb954f58f46fc4893bf89a4be39d470d5` を基準に、最低9用途を32px原稿・16px派生の各52枚へ展開しました。状態は `candidate`、`user_approved: false` です。独立2コレクションを加え、素材管理は38コレクションです。

## 制作物と出典

保存先は `assets/tilesets/dungeon-generated-r001/` です。[英語プロンプトと日本語訳](../assets/tilesets/dungeon-generated-r001/source/prompts.md)、[原画の参照・SHA256・変換条件](../assets/tilesets/dungeon-generated-r001/source/conversion.json)、[9用途の対応](../assets/tilesets/dungeon-generated-r001/usage-map.json)、[全104PNGの出典とID](../assets/tilesets/dungeon-generated-r001/id-mapping.json) を保存しました。

組込み画像生成でダンジョン床と壁の原画2枚を作りました。壁は生成応答が中断しましたが、生成済みファイルが残っていたため、内容を目視確認して回収しました。モデル識別子は公開されていません。室内の開閉扉2枚、城内の上下階段2枚、フィールドの結界1枚は既存原画を再利用し、パスとSHA256を記録しています。再利用原画の重複保存はしていません。

```text
0,1       ダンジョン床・割れ目のある床差分
10〜25    壁16形状（ID = 10 + N1/E2/S4/W8のmask）
50,51     東西に延びる壁の扉、閉・開
60〜75    結界16形状（ID = 60 + 同じmask）
100〜103  上り階段 2×2 / 床0
104〜107  上り階段 2×2 / 床1
108〜111  下り階段 2×2 / 床0
112〜115  下り階段 2×2 / 床1
```

床2・壁16・扉2・結界16・階段16部材で52枚です。床別の部材を別の物体種類として数えません。階段の透過原画参照、縮小後マスクと透過画像も保持しています。単一チップ配置に合わせ、登録PNGは床別に合成した不透明画像です。

## ドット化と接続

暗い青灰色を中心とする共通16色を使用しました。床は原画全体、床差分は左下四半分から切り出し、256px中間画像と3px MinFilterで目地を残します。階調の中心値を床165・床差分158へ調整し、16pxで石の模様が黒く潰れる問題を軽減しました。壁は中心値154、下り階段は164と専用の減色候補を使用しています。

物体は原画アルファ200以上を採用し、BOX縮小後のアルファ128以上を不透明にします。階段は縦横比を保持し、2×2の占有マス内に収め、外側へ最低4pxの床を残します。16pxは完成32pxをBOX縮小して同じ16色に戻した派生です。

床の外周2pxは共通色、壁の接続辺は共通の石色に揃えます。壁の四隅には32px時2px・16px時1pxの床色目地が残ります。壁は4近傍方式で、斜め近傍を使う完全な塊の輪郭ではありません。

結界は再利用原画の菱形を保持し、各接続辺の中央へ共通の発光色を置いて16状態に展開しました。接続しない辺は床色です。[補正前後の画素と接続検証](../assets/tilesets/dungeon-generated-r001/evidence/pixel-validation.json) に変更座標・RGBAを保存しています。

## 配置規則

[配置規則JSON](../assets/tilesets/dungeon-generated-r001/room-layout-rules.json) にmaskと組み立て順を記録しました。`dungeon-wall` と結界のbitmask-4ブラシは独立した2グループです。結界は静止画像で、アニメーション、通行、ダメージ、スイッチ動作は設定していません。

扉は東西壁mask10、ID20を手動で50または51へ置き換えます。扉自体は壁の自動接続グループ外です。隣の壁を描き直すときは、一度扉をID20へ戻して接続を再計算し、最後に扉へ戻します。開閉で変わるのは32px開口部 `[8,4,24,28]` 内だけです。上下階段は床に合う4部材を2×2に組みます。

## 配置と検証

[16px・閉扉の見本](../assets/tilesets/dungeon-generated-r001/evidence/sample-16-closed-preview.png) と [開扉の見本](../assets/tilesets/dungeon-generated-r001/evidence/sample-16-open-preview.png) は38×30セルです。床差分、部屋と通路、T字・曲がり・行き止まり、扉2か所、床別の上下階段4組、線状・矩形・孤立した結界を確認しました。ゲームの通行や階段遷移を持たない表示見本です。

両寸法合計245,760画素の接続比較が成功しました。床全辺、壁と結界の全対応隣接、扉両状態、階段外周、見本全体を対象にします。複数マス絵の内部は完成絵への再組立てで4組とも全画素一致を確認しました。

原画からの読取再現、Manifest検証と往復変換、9用途のID網羅が通っています。実際の `applyAutotileBrush` で両グループ全32mask、配置の正順・逆順と混在を確認しました。[Manifest検証記録](../assets/tilesets/dungeon-generated-r001/evidence/manifest-validation.json) を保存しています。

実HTTPとChromiumで全104PNGの選択・反復Canvas、見本全画素、32PNGの保存、各寸法9つの出典URL、編集画面への各52枚・自動接続2定義を確認しました。ページ例外・HTTPエラー0、390px幅で横はみ出し0pxです。[画面検証記録](../assets/tilesets/dungeon-generated-r001/evidence/browser-validation.json) と日本語表示の画面画像を保存しました。ローカルNode非monster範囲111件、静的検査も成功しました。GitHub全体CIはPRに記録します。

```sh
python assets/tilesets/dungeon-generated-r001/scripts/reproduce.py
node assets/tilesets/dungeon-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/dungeon-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは既定で読取検証し、`--output` はバッチ外の新規ディレクトリへ書き出します。Pillow・NumPyを使用し、画像生成を再呼出ししません。画面検証にはPlaywright・Chromium・日本語フォントが必要です。

追加装飾7用途、多方向扉、人物との実寸比較、通行・接触・階段遷移、正式採用と既存マップ切替は後続です。4地域の最低52用途がcandidateとして揃いましたが、P0全体は未完です。次は [主人公の歩行8フレーム](./asset-production-plan.md#1010-次バッチ-主人公の歩行8フレーム) です。
