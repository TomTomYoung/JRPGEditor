# 次バッチの生成指示案 — 未実行

状態は `planned-not-produced`。この文書のプロンプトはまだ画像生成へ送信していません。今回の画像生成呼出しは0回です。次の `interior-wall-autotile-generated-r001` では新規材質原画1系統を生成し、採用原画と実送信文を別途保存します。試作・改版が増えた場合は全呼出しを履歴へ記録します。

## 参照と生成対象

参照は既存 `interior-generated-r001/generated-32/source/wall_fill.png` をnearest拡大した画像です。既存周囲壁も様式確認に使います。過去の1254px原画のメタデータは棚卸しに残していますが、この工程で原画バイトを再取得・再確認したとは扱いません。

生成対象は石積みの間仕切りに使う材質面1枚です。木床・石床の違いは合成先だけで、壁材質は共用します。接続形状の正確な座標は変換処理の幾何マスクで作り、図の水色・桃色などは検査用区分です。検査図を完成素材として使いません。

## 英語案

```text
Asset type: one opaque square stone masonry material for low cutaway interior partition walls in a small pixel-art RPG.
Use the supplied enlarged existing interior wall tile as a style reference: muted blue-gray stones, dark mortar, sparse pale warm highlights, broad readable pixel clusters and flat lighting. Create a new clean basic wall material in this same visual family. The whole square must contain wall material; no floor, exterior void, furniture, door, window, moss, large damage, text, labels, margin or scene context.
This material will be reduced to32x32 and then16x16 pixels and clipped into narrow connected wall pieces. Use a few broad stone blocks and restrained mortar, avoiding tiny speckles or fine textures. Keep the center and the central half of every edge useful as continuous masonry. No perspective convergence, projected shadows, smooth rendering or decorative icon.
Color targets: #202D36 #455A66 #66818A #92A0A0 #E7D9AC. Opaque full-cell coverage. Deliver one material tile, not a sprite sheet or an illustrated room.
```

## 日本語案

小さなドット絵RPGで低い切断表示の室内間仕切りに使う、不透明な正方形の石積み材質を1枚制作します。拡大した既存室内壁を様式参照にし、青灰色の石、暗い目地、少量の暖色ハイライト、大きく読みやすい画素塊、平面的な照明を引き継ぎます。同じ色調の新しい基本材質とし、正方形の全面を壁材で埋めます。床・外側の暗部・家具・扉・窓・苔・大きな損傷・文字・ラベル・余白・情景は含めません。

32px、その後16pxへ縮小し、細い接続壁の形に切り抜きます。少数の大きな石と控えめな目地で構成し、細かい点やノイズを避けます。中央と各辺中央の半分を、連続した石積みに使える絵にします。遠近、外へ落ちる影、滑らかな描画、装飾記号は不要です。目標色は英語案の5色です。1セル全面を不透明にし、シートや部屋の絵にはしません。

## 変換・修正の予定

原画を無変更で保存し、切出し範囲・寸法・SHA-256を確定します。全体をBOXで32pxへ縮小し、既存室内パレットの指定5色へ最近RGB減色します。壁材質の対向する外周2px帯を揃え、中央16×16と接続方向の腕へ配置します。露出面だけに内側2pxの左右縁・北縁、内側4pxの南面を付けます。接続方向はセル外へ続くものとして露出判定し、接続口を端面で塞ぎません。左右縁は最暗色、北縁は淡い暖色、南面は生成材質を暗色3色へ減色したものを使用します。南面、左右縁、北縁、材質面の順で優先します。

壁の外側は既存の木床または石床と全画素一致させます。完成32pxをBOX縮小し、床も含む既存16色へ減色して16pxへ派生します。保護する床領域は既存16px床を復元し、全画素で照合します。16pxだけ別の模様を描き足しません。保護前の画像・各mask・全補正座標と前後RGBAを記録します。接続図が成立することと、縮小後に石壁と読めることは別の検査です。読みづらい場合は原画または32px処理を改版し、全形状を再検証します。
