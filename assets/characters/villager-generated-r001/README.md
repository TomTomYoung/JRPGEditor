# Villager generated r001

村人男性4方向×2歩行フレーム、32px原稿・16px派生各8枚のcandidateです。最小NPC枠villagerをvillager_maleへ割り当て、重複計上しません。

[制作・配置・検証記録](../../../doc/villager-generated-r001.md) に原画2版・英日プロンプト・マスク・変換・主人公と5地域の比較を保存しています。足元基準は32pxで(16,30)、16pxで(8,15)。各方向180ms×2コマ、360msループ。NPC移動AI・会話・サービス処理・正式採用は未設定です。

`python assets/characters/villager-generated-r001/scripts/reproduce.py` をリポジトリルートで実行すると原画からの再現を読取検証します。
