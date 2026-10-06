# Priest and healer generated r001

priest_healerの4方向×2歩行フレーム、32px原稿・16px派生各8枚のcandidateです。

[制作・配置・検証記録](../../../doc/priest-generated-r001.md) に初回・修正原画、英日プロンプト、透過マスク、再現手順、既存4人物と5地域の比較を保存しています。足元は32pxで(16,30)、16pxで(8,15)。各方向180ms×2コマ、360msループです。移動AI・会話・治療サービス・正式採用は未設定です。

`python assets/characters/priest-generated-r001/scripts/reproduce.py` をリポジトリルートで実行すると原画からの再現を読取検証します。

`node assets/characters/priest-generated-r001/scripts/verify_minimum_roster.mjs` は主人公とNPC4役の各寸法40歩行枠を確認します。
