# 原画・実送信プロンプト

組込み `image_gen.imagegen` を4回使用。新規3用途のうち回復を1回編集しました。全4版を無変更保存しています。`transparent_background=true`。初回3回は入力参照なし。4回目は回復初版だけを編集対象にしました。日本語は実送信英語の翻訳で、追加の生成要求ではありません。

| 生成 | 原画 | 英語実送信文 | 日本語訳 | 用途 |
|---|---|---|---|---|
| 打撃 | [raw](./physical_hit.raw.png) | [EN](./physical_hit.prompt.en.txt) | [JA](./physical_hit.prompt.ja.txt) | 採用入力 |
| 炎 | [raw](./fire.raw.png) | [EN](./fire.prompt.en.txt) | [JA](./fire.prompt.ja.txt) | 採用入力 |
| 回復初版 | [v1 raw](./heal.v1.raw.png) | [EN](./heal.prompt.en.txt) | [JA](./heal.prompt.ja.txt) | 横長配置のため見送り、保持 |
| 回復編集版 | [raw](./heal.raw.png) | [EN](./heal.edit.prompt.en.txt) | [JA](./heal.edit.prompt.ja.txt) | 初版を参照し正方形配置・弧の位置を修正、採用入力 |

「採用入力」はこのcandidate変換に使う原画という意味で、ゲームへの正式採用ではありません。

原画SHA256・実寸・生成出力名・参照は[generation.json](./generation.json)、固定格子による切出し・用途ごとに共通の等方縮小と配置・alpha条件は[conversion.json](./conversion.json)に保存しています。プロンプトで要求した位置と生成画像は厳密一致しないため、原画をそのまま切り取るのではなく、記録した共通格子と共通変換でセル内基準へ登録します。コマごとの自動中心寄せ・手描きでの形の追加はしません。
