# Torch animation r001

松明1用途、32px原稿・16px派生各4枚。ID 0〜3、150ms×4の600msループです。全素材candidate、user_approved=false。

- `source/torch-sheet.png`: 組込みimage_genで生成した透明2×2原画。
- `source/prompts.md`: 送信英語プロンプトと日本語訳。
- `source/conversion.json`: 原画SHA256、切り出し、16色、透過・支持部固定処理。
- `generated-32/`, `generated-16/`: 個別PNG、Atlas、Manifest、production、表示見本。
- `evidence/`: 画素差分、5地域4位相比較、検証JSONと実画面。
- `scripts/`: 保存原画からの再現、Manifest検証、実ブラウザー試験。

[制作・検証記録](../../../doc/torch-generated-r001.md)。照明・ダメージ・接触・正式採用は別工程です。
