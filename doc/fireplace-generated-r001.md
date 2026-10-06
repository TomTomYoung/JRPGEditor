# 暖炉4フレーム r001

木床・石床の2×2暖炉を、各150ms・全600msの4コマへ展開したcandidateです。32px/16px各32部材、各8アニメーションを素材管理へ登録し、合計54コレクションになりました。組立寸法は64×64px/32×32pxです。

## 原画と変換

組込み画像生成で既存暖炉を参照し、4位相の原画シートを1回生成しました。[原画・英日プロンプト・変換設定](../assets/objects/fireplace-generated-r001/source/) を保存しています。生成シートの3区画をf1〜f3に使用します。f0は既存室内候補の木床ID128〜131、石床ID132〜135と各寸法で画素一致です。原画参照も複製保存しました。

64×64組立上の炉内矩形 `[20,25,44,42)` だけへ縮小・コントラスト補正・既存16色への最近色変換をした原画を合成します。外枠・薪下部・床は固定です。16px派生は完成した32px部材をBOX縮小・最近色変換し、f0だけ既存16pxを使用します。16pxの変更範囲は縮小した炉内マスクで検証します。全変更座標と変更前後の色はpixel-validation.jsonに記録しています。

## 組立と再生

木床ID0〜15、石床ID16〜31。各床でf0の4部材は左上・右上・左下・右下の順です。f1以降は4ずつ加算します。各部材のループは150ms×4で共通時計を使い、2×2全体が同じ位相になります。assemblies-32.json/16.jsonとsample-map.jsonを配置の正本とします。個別部材の反復表示はUI検証用で、暖炉は2×2として配置してください。

## 検証

- 再生成129ファイル一致。全16組立画像は不透明・16色以内・4位相が相異なり、炉内マスク外の変化は0画素。
- 外周と既存床の接続3,072画素一致。f0の全16部材は既存候補と画素一致。
- Manifest往復、64出典PNG、依存元SHA256、時間境界160件。
- 実ブラウザーで全64PNG保存、選択Canvas64件・反復64件が原稿と一致。配置Canvasは両寸法で全4位相が一致。
- 編集画面は両寸法32部材・8ループで全コマ再生。390px幅でページ横溢れ0。ページ例外・HTTP失敗0。
- ローカル既存Nodeテスト111件成功。GitHub全体CIはPRに記録。

証跡は [evidence](../assets/objects/fireplace-generated-r001/evidence/) に保存しています。

```sh
python assets/objects/fireplace-generated-r001/scripts/reproduce.py --check
node assets/objects/fireplace-generated-r001/scripts/verify_manifest.mjs
DQ1_CHROMIUM=/path/to/chromium node assets/objects/fireplace-generated-r001/scripts/verify_browser.cjs
```

元の室内Manifest・PNG・マップは変更していません。照明・ダメージ・接触・ゲームへの適用・正式採用は別工程です。次は制作計画10.20の篝火4フレームです。
