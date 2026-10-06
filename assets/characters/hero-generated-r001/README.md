# Hero generated r001

主人公4方向×2歩行フレーム、32px原稿・16px派生各8枚のcandidateです。原画シート初回と修正版、英日プロンプト、透過マスク、再現手順を保持しています。

[制作・配置・検証記録](../../../doc/hero-generated-r001.md) を参照してください。足元基準は32pxで(16,30)、16pxで(8,15)、1セル内の透過人物です。各方向180ms×2コマ、360msループ。操作・移動速度・衝突・重ね順・正式採用は未設定です。

`python assets/characters/hero-generated-r001/scripts/reproduce.py` をリポジトリルートで実行すると、原画と既存地形からの再現を読取検証します。
