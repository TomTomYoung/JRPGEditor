# Minimum region display maps r001

既存candidateによる5地域×2寸法（32/16px）、18×14セルの表示検証です。

- `scenes/`: 元collection・tile ID・座標・合成順を保持する正本。
- `exports/`: 現行エディターのマップJSON v1互換。0 msの焼き込み画像で、参照やアニメーションは保持しません。
- `evidence/`: 独立合成40PNG、実画面、検証結果。
- `source-dependencies.json`: 元素材のSHA256。元画像への変更はありません。
- `scripts/`: 決定的な合成、構成・依存照合、実ブラウザー・エディター往復検証。

[表示ページ](../../../minimum-maps.html) / [日本語の記録と再現手順](../../../doc/minimum-region-maps-r001.md)

`status: candidate`, `gameplay_applied: false`。移動・衝突・イベント・転移先は未設定。正式採用は別工程です。
