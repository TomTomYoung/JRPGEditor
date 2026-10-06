# 草原差分C/D r001

組込みimage_genで新規原画を各1回、計2回生成。入力画像なし、transparent_background=false。

| 原画 | 英語の実送信文 | 日本語訳 |
|---|---|---|
| grass_c.png | [grass_c.en.txt](./grass_c.en.txt) | [grass_c.ja.txt](./grass_c.ja.txt) |
| grass_d.png | [grass_d.en.txt](./grass_d.en.txt) | [grass_d.ja.txt](./grass_d.ja.txt) |

既存のgrass_a/bは統合フィールドからPNGをバイト再利用します。生成入力には使いません。
生成原画の縮小で消える差分を残すため、32px縮小後のRGB中央値を既存草色へ移し、Cは3倍・Dは2倍の色差へ拡大して既存4色パレットへ減色します。画素形状を描き足す操作は行いません。
外周固定と16px派生の変更前後・全座標をevidence/pixel-validation.jsonへ保存。処理はconversion.jsonとscripts/reproduce.pyで再現できます。
