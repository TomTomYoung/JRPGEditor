# 町の最低部材 r001

更新日: 2026-10-05 (JST)

PR #55マージ後のmaster `2159c239ed720726a97a4d7836fc1e7ff4284e36` を基準に制作しました。町の最低18用途を、32px原稿・16px派生の独立candidateとして制作しました。各158枚、代表110枚、水16アニメーション、4種類の4近傍autotileを持ちます。各89枚を生成フィールド統合から再利用し、残り69枠は新規生成からの展開65枠と既存原画の木の再処理4枠です。素材管理は32コレクションです。 状態は `candidate`、`user_approved: false` です。町内を組む部材の候補であり、gameplay mapは作成していません。

## 制作物と出典

[バッチREADME](../assets/tilesets/town-generated-r001/README.md)、[18用途の対応](../assets/tilesets/town-generated-r001/usage-map.json)、[316件の出典・ID対応](../assets/tilesets/town-generated-r001/id-mapping.json) を保存しています。両寸法計316PNGのうち178PNGは元ファイルとバイト一致です。コレクション間で数値IDが重なっても、出典collection・寸法・IDを合わせて扱います。町の壁300番台を、上流の沼アニメーションへ誤って関連付けないよう、水100〜163だけを明示的に継承しています。

組込み `image_gen.imagegen` を14回呼び、13原画を選択しました。店看板の初稿1枚は16pxで袋の形が崩れたため再生成し、初稿も保存しました。[英語プロンプトと日本語訳](../assets/tilesets/town-generated-r001/source/prompts.md)、各入力画像、1254×1254の原画14枚、SHA256と変換条件を [conversion.json](../assets/tilesets/town-generated-r001/source/conversion.json) に記録しています。画像生成モデルの識別子はツールから公開されていません。

生成対象は石敷き、壁、屋根、閉扉、開扉、横柵、花、井戸、案内看板、店・宿・治療の看板、窓付き壁です。完成画像は原画の単純縮小だけではなく、マスク抽出・部材合成・接続画素の調整を含みます。再利用した草、土道、水、橋は元の制作記録へ遡れます。主木は比較版の元原画から再処理した2×2マスです。旧1マス木ID4も比較用に保持しています。

## IDと組み立て

```text
0,1             草地A/B
4               旧1マス木（比較保持）
13,14,40〜43    横橋・縦橋・端部4方向
20〜35          土道16形状
100〜163        水16形状×4位相（100 + mask + 16×frame）
200〜215        石道16形状
216〜219        土道→石道の直線接続4方向
300〜308        壁の角・辺・中央（3×3）
309〜311        窓付き壁の上・中央・下
320〜328        屋根の角・辺・中央（3×3）
340,341         閉扉・開扉
360〜375        柵16形状
380,381         花・井戸
382〜385        案内・店・宿・治療の看板
390〜393        2×2マスの木
```

[建物配置ルール](../assets/tilesets/town-generated-r001/building-layout-rules.json) に屋根・壁の3×3配列、窓置換、扉、木の配列を記録しました。幅3マス以上、屋根2行以上、壁2行以上の矩形建物を南向き正面として手動で組みます。中央行・中央列を反復し、端と角は外周に置きます。開閉扉は底辺の内側1マスを置換する2状態で、ループanimationではありません。[幅3・5・7の組み立て見本](../assets/tilesets/town-generated-r001/evidence/building-assembly.png) で高さの差も比較できます。

自動接続は水・土道・石道・柵の4定義、各16形状です。N1/E2/S4/W8のbitmask-4で、建物の壁・屋根は自動ブラシに登録していません。水の16定義は180ms×4コマ、720msループで、元のID・時間と一致します。

## ドット化と調整

原画をBOX平均で32pxへ縮小し、共通16色へRGB二乗距離最小で減色します。各部材を合成・調整した完成32pxをBOX平均で16pxへ縮小し、同じパレットへ減色します。ディザ、16pxだけの描き直し、手動AIPaint作画はありません。

石道は保存済み土道の材質マスクに生成した石敷きを合成し、外周2pxの接続口を統一しました。土／石の直線接続は上下半分を合成し、4方向へ回転しています。壁・屋根は生成面に側柱・軒・土台・外周を設け、窓は外周を保って合成しました。開扉は記録した開口矩形の内側だけを差し替え、枠と外側の画素は閉扉と一致します。

柵は生成した横柵から柱と横木を抽出し、柱を立てたまま横木を4方向へ展開しました。横木の隙間を接続色で補い、中央と全出口が連結することを検証しています。看板の図柄は生成原画から明部マスクを抽出し、最大8×5の格子へ縦横比を維持して縮小した後、2倍して32px原稿へ合成しました。枠と支柱は4種類で固定です。[看板マスク](../assets/tilesets/town-generated-r001/source/symbol-masks.json) と [扉・サービス表示の比較](../assets/tilesets/town-generated-r001/evidence/doors-and-services.png) を保存しました。16pxでは細部が省略されるため、記号の認識は引き続きレビュー対象です。

木は元原画の切出しから64pxへ減色し、外周と内部接続帯を揃えて32pxの4部材へ分割しました。各合成・調整の変更前後RGBAと座標は [画素検証記録](../assets/tilesets/town-generated-r001/evidence/pixel-validation.json) に保存しています。

## 配置と検証

48×40セルの見本に、幅と高さの違う5棟、開閉扉、案内とサービス看板、井戸、花壇と柵、土道・石道、長方形の池と横橋、2×2の木を配置しました。[16px配置ループ](../assets/tilesets/town-generated-r001/evidence/sample-map-16-loop.gif)、[32px配置ループ](../assets/tilesets/town-generated-r001/evidence/sample-map-32-loop.gif)、[16px代表110枚](../assets/tilesets/town-generated-r001/evidence/representatives-16.png) で確認できます。GIFは180ms×4コマで、復号後の全画素と表示時間をPNGに照合しています。

土道・石道・柵の全16形状で出口方向と中央からの連結を確認しました。対応する接続辺、土／石4方向、建物、窓、開閉扉、木、配置の水4位相×全扉2状態を両寸法で検査し、計1,492,560画素の接続が一致しました。配置内の除外辺は0です。継承した水際の異なる角文脈、角の岸、1マス両岸橋、橋下の水アニメーションは保証範囲外です。町見本の橋は横向きで、縦橋と端部は上流で検証した画像を保持しています。

実HTTP `/DQ1Editor/` とChromiumで、両寸法の全316画像を選択・反復CanvasのPNG画素と照合しました。代表110・全158・animation16の絞込み、4自動接続定義の各16形状、計40PNGの取得、全source・出典URLのHTTP200を確認しています。配置の連続再生は期待する4位相と一致し、編集画面への各158枚・16animation・4autotileの全定義と水の実時間再生も検証しました。[画面検証記録](../assets/tilesets/town-generated-r001/evidence/browser-validation.json) に結果を保存しています。

ページ例外・HTTPエラー0、390px幅のページ全体の横はみ出し0pxです。大きな配置Canvasの内部スクロールと、低倍率のAtlas上で重なるラベルは既存UIの制約です。候補の登録と画面確認は、通行判定や店・宿・治療処理の実装を意味しません。

Manifestの検証と往復変換、18用途、出典、全animationの時間境界、5棟の部材配置を確認しました。ローカル非monster範囲のNode111テストと静的チェックも成功しています。今回のPRのCI結果と対象headはPR本文へ記録します。

```sh
python assets/tilesets/town-generated-r001/scripts/reproduce.py
node assets/tilesets/town-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/tilesets/town-generated-r001/scripts/verify_browser.cjs
```

再現スクリプトは保存原画・依存PNGから再構成し、既定では読取検証だけを行います。`--output` ではバッチ外の新規ディレクトリに出力します。画像生成の再呼出しはありません。

次はinteriorの最低13用途です。町の追加装飾、建物の自動接続ブラシ、通行・入場・サービス処理、正式採用・既存マップ切替は別工程です。 [次バッチの計画](./asset-production-plan.md#107-次バッチ-interiorの最低部材) を参照してください。
