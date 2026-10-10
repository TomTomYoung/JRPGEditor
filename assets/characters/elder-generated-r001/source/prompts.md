# 老人歩行・実送信プロンプト

組込み `image_gen.imagegen` で2回生成。透明背景。初版は正面2コマの足運びが同じだったため、2回目に左下の脚と靴の反転を依頼。修正版を変換入力としました。原画は全版保持しています。

| 版 | 英語原文 | 日本語訳 | 原画 |
|---|---|---|---|
| 初版 | [01-en](prompt-01-en.txt) | [01-ja](prompt-01-ja.txt) | [初版](generated/elder-sheet-initial.png) |
| 修正版 | [02-en](prompt-02-en.txt) | [02-ja](prompt-02-ja.txt) | [採用入力](generated/elder-sheet.png) |

参照は既存男性村人・僧侶・女性村人の32px Atlas。役割は画風と体格のみ。実際の参照順・出力寸法・SHA256は [generation.json](generation.json)、切出し・共通縮尺・パレットは [conversion.json](conversion.json) に保存しました。生成seedや独立したsize指定は公開されていないため記録していません。
