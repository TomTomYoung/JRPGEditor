# Terrain / state display maps r001

5地域×32px/16pxの補足配置10枚、明示的な扉状態を含む静止export18件、独立合成64PNGを保存しています。

- `scenes/`: collection・ID・重ね順・扉状態・床・四隅指定を保持する正本。
- `exports/`: 各扉状態の0 msを焼き込んだ現行editorマップJSON v1。
- `terrain-coverage.json`: 主要14種の表示対応。gameplay適用ではありません。
- `evidence/`: 接続全画素検査・ブラウザー画素一致・native往復の記録。
- `source-dependencies.json`: 元素材・Atlas・配置規則のSHA256。

[表示ページ](../../../minimum-maps.html?set=terrain-state) / [記録と再現](../../../doc/terrain-state-maps-r001.md)

全素材candidate。通行・衝突・イベント・正式採用は別工程です。
