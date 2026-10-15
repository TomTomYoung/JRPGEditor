# 子供NPC r001 検証結果

[PR #105](https://github.com/TomTomYoung/DQ1Editor/pull/105) の完全checkoutで、全体Node149件・ブラウザ18件、mage専用検証、子供専用の全16PNG保存/編集書出し・全方向再生・80時間境界・比較40条件が成功しました。ページ例外・HTTP失敗は0。ブラウザ画面9枚と [CI記録](ci-validation.json) を保存しました。証跡採取headは `91d8ee50f68769c9e89bdbf875af94167c14efe6`、証跡と文書を追加した最新headの結果はPR本文を参照します。

- 487基準入力Git blob照合、499依存、103出力のバイト一致再現。
- 16PNG/Atlas一致、共通14色、二値alpha・透明RGB0。
- 全16枚で既存8人物より低い体格と共通接地位置。
- 2コマの頭と胴の一致、脚の位相差、正面/背面の接地足交代。
- 既存98collection保持、100受理/101拒否、99 tileset意味往復。
- 9人物・5地域・2寸法・2倍率・2位相の比較40条件。
- candidate、user_approved=false。

実行: Pillow12.3.0/NumPy2.3.5、Playwright1.57.0、runnerのChrome（sandbox有効）。
