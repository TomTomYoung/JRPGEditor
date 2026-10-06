# ワープ光 r001 プロンプト

組込みimage_genで新規生成1回。入力画像なし、transparent_background=true。
英語の実送信文は [warp.en.txt](./warp.en.txt)、日本語訳は [warp.ja.txt](./warp.ja.txt)。
生成原画: warp-sheet.png（1254×1254 RGBA）。既存転移マーカーは生成入力ではなく、変換後の配置比較に使う参照です。
変換・位置・減色・透過・参照ハッシュは [conversion.json](./conversion.json)。
光だけを切り出し、四辺余白を含む1セルに縮小。静止マーカーの変更・焼き込みは行わず、合成証跡のみ別途保存します。
