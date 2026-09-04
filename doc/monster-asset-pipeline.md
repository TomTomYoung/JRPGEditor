# DQ1Editor モンスター素材作成・格納方針

最終更新: 2026-09-03
対象: `master`

## 1. 目的

DQ1Editor の image mode / asset browser でそのまま扱える、軽量なオリジナルモンスター素材群を整備する。

ここでいう「DQ1くらい」は既存作品のキャラクターや造形を複製する意味ではなく、**初期家庭用JRPG程度の情報量・単体シルエット・少色・小型スプライトへ落とし込みやすい複雑度**を設計目安とする。

最終的には約40種を中心値として、32〜48種程度の基本モンスターを用意する。色替えだけの派生は基本種とは別枠で管理する。

---

## 2. 基本方針

### 2.1 オリジナル造形

既存ゲームの固有モンスターを直接再現しない。

共通するのは次の抽象的特徴に限定する。

- 正面〜やや斜め正面の単体表示
- 一目で読める大きなシルエット
- 部位数を抑えた造形
- 低解像度化しても特徴が残る
- 少ない色数でも識別できる
- 小型RPGの戦闘画面へ置きやすい

### 2.2 生成画像は完成品ではなく素材

AI生成画像をそのままゲーム最終素材とは扱わない。

標準フロー:

```text
生成
  ↓
assets/monsters/generated/ へ格納
  ↓
DQ1Editor image modeで読込
  ↓
nearest / quantization / palette調整
  ↓
pixel edit
  ↓
approved候補PNG + manifest更新案を書出し
  ↓
ユーザー確認後 approved/ へ配置・manifest反映
```

半自動運用では「生成とリポジトリ格納」までを自動寄りにし、最終ドット調整と採否判断はユーザーが行う。

---

## 3. ロスター設計

約40種を次の系統へ分散する。

| 系統 | 目安数 | 例となる抽象モチーフ |
|---|---:|---|
| 軟体・小動物 | 5 | ゲル、虫、甲殻、小獣 |
| 鳥・飛行 | 4 | コウモリ型、鳥型、羽虫型 |
| 植物・菌類 | 4 | 花、茸、根、蔓 |
| 人型・亜人 | 6 | 小鬼、盗賊型、獣人、兵士型 |
| アンデッド | 5 | 骨、亡霊、腐敗体、鎧霊 |
| 獣・爬虫類 | 5 | 狼型、蜥蜴型、蛇型、甲獣 |
| 魔法生物・物質 | 5 | 石像、鎧、炎体、結晶体 |
| 上位魔族・大型 | 4 | 角獣、翼獣、魔人型 |
| ボス級 | 2 | 大型固有シルエット |

これは固定表ではなく、全体の見た目が偏らないための配分目安である。

---

## 4. 初回バッチ

半自動パイプライン確認用として、まず8体を作る。

1. `moss_blob` — 苔をまとった丸い軟体生物
2. `ember_moth` — 発光する小型蛾型魔物
3. `thorn_pod` — 棘のある歩行植物
4. `cave_gnawer` — 大顎の洞窟小獣
5. `rust_squire` — 錆びた小型鎧の亡霊
6. `bone_crow` — 骨格状の飛行鳥
7. `mud_lizard` — 泥色の二足蜥蜴
8. `crystal_imp` — 結晶角を持つ小型魔族

初回バッチではシルエットの重複を避け、8系統に近い見た目を意図的に散らす。

---

## 5. 画像規格

### 5.1 generated 原画像

生成直後は編集余地を残すため、低解像度へ直接固定しすぎない。

- PNG
- 正方形キャンバス
- 透明背景を優先
- 1体のみ
- 中央配置
- 足元または下端を概ね揃える
- 強い遠近や背景演出は付けない

生成時点では十分な解像度を持たせ、DQ1Editor側で縮小・量子化する。

### 5.2 editorでの推奨仕上げ

ゲーム用候補:

- 32×32
- 48×48
- 64×64

初回は48×48を標準作業サイズとする。

色数の目安:

- 小型: 8〜16色
- 中型: 16〜32色
- ボス: 32色程度まで

透明を1色として別管理してよい。

---

## 6. 格納構成

```text
assets/
└─ monsters/
   ├─ generated/
   │  └─ batch-001/
   │     ├─ moss_blob.png
   │     ├─ ember_moth.png
   │     ├─ thorn_pod.png
   │     ├─ cave_gnawer.png
   │     ├─ rust_squire.png
   │     ├─ bone_crow.png
   │     ├─ mud_lizard.png
   │     └─ crystal_imp.png
   ├─ approved/
   └─ manifest.json
```

`generated/` はAI生成・未調整素材。

`approved/` はユーザーがドット編集等を終え、ゲーム素材として採用したものだけを置く。

---

## 7. 命名規則

ファイル名とIDは同一stemを使う。

```text
lower_snake_case.png
```

例:

```text
moss_blob.png
rust_squire.png
```

色替え・派生は:

```text
moss_blob_red.png
moss_blob_elder.png
```

のように派生をsuffixで表す。

---

## 8. manifest

`assets/monsters/manifest.json` で素材を管理する。

最低限:

```json
{
  "version": 1,
  "monsters": [
    {
      "id": "moss_blob",
      "name": "Moss Blob",
      "status": "generated",
      "family": "soft-body",
      "path": "assets/monsters/generated/batch-001/moss_blob.png",
      "batch": "batch-001",
      "recommended_size": [48, 48],
      "recommended_colors": 16,
      "tags": ["small", "early-game"]
    }
  ]
}
```

採用後は元の `path` を残したまま、次を追加する。

```json
{
  "status": "approved",
  "approved_path": "assets/monsters/approved/moss_blob.png"
}
```

将来追加可能なfield:

- `palette`
- `source_prompt_id`
- `notes`
- `variant_of`
- `difficulty_tier`
- `biome`

---

## 9. 半自動作業フロー

### AI / ChatGPT側

1. roster方針に従ってモンスター案を選ぶ
2. 画像を生成する
3. 固定命名へ変換する
4. `assets/monsters/generated/<batch>/` へPNG格納
5. `manifest.json` を追加・更新する
6. 生成済み数と未生成枠を記録する

### ユーザー側

1. DQ1Editor image modeの `Monsters` 一覧から素材を選ぶ
2. manifestの推奨サイズ・推奨色数を初期値として読み込む
3. 必要に応じてnearest縮小・量子化
4. pixel edit
5. 必要に応じてCELL / TOOL layerへ送る
6. `approved PNG` で `<id>.png` を書き出す
7. `manifest更新JSON` でその個体を `status: approved` / `approved_path` 付きにしたmanifest更新案を書き出す
8. PNGを `assets/monsters/approved/` へ配置し、更新案を確認して正式 `manifest.json` へ反映する

browser側はGitHubへ自動commitしない。最終採用の意思決定とリポジトリ反映を分離する。

---

## 10. 生成品質基準

採用候補として最低限:

- 1体だけ描かれている
- 背景と分離しやすい
- 四肢や突起が低解像度でも潰れにくい
- 左右非対称要素は必要最小限
- 主要色が過剰に多くない
- 小さくしても「何の魔物か」が読める
- 8体を並べたときシルエットが重複しすぎない

AI生成段階で完璧なpixel artである必要はない。**DQ1Editorで縮小・量子化・手修正しやすいことを優先する。**

---

## 11. 初回実施結果

`batch-001` は実施済み。

格納先:

```text
assets/monsters/generated/batch-001/
```

格納済み:

- `moss_blob.png`
- `ember_moth.png`
- `thorn_pod.png`
- `cave_gnawer.png`
- `rust_squire.png`
- `bone_crow.png`
- `mud_lizard.png`
- `crystal_imp.png`

合わせて `assets/monsters/manifest.json` を作成し、8体を `status: generated` として登録済み。

初回バッチは半自動パイプラインの疎通確認を優先した48×48透明PNGのプロトタイプであり、`approved` 素材ではない。DQ1Editor image modeで目視・修正し、採用判断後に昇格する。

---

## 12. manifest連動Monster素材ブラウザ

`editor.html` のimage modeへ、リポジトリ内の `assets/monsters/manifest.json` を直接読む `Monsters` 素材ブラウザを実装済み。

機能:

- image mode開始時にmanifestを自動取得
- `manifest再読込`
- 名前 / ID / tagの部分検索
- `family` 絞り込み
- `status` (`generated` / `approved`) 絞り込み
- manifest記載PNGのサムネイル表示
- クリックした素材を既存 `loadImageSource()` 経由でimage modeへ読込
- `recommended_size` を幅 / 高さへ反映
- `recommended_colors` を色数へ反映
- `approved_path` が存在する場合はそちらを優先

既存のローカルファイル、drag & drop、`webkitdirectory` 素材一覧とは別stateとして扱い、それらの機能を置き換えない。

manifestとPNGはsame-originの相対URLで取得するため、`editor.html` は `file://` 直開きではなく Live Server や `python -m http.server` 等のHTTPサーバ経由で利用する。

### 12.1 asset validation

`test/monster-assets.test.mjs` を追加済み。

自動確認:

- manifest version
- monster IDのlower_snake_case / 重複なし
- path重複なし
- manifest参照PNGの存在
- PNG signature
- PNG実寸と `recommended_size` の一致
- `status` が `generated` / `approved` のいずれか
- `family` / `tags` の基本型

### 12.2 approval export workflow

Monsters一覧から素材を開いた場合、image modeは編集中個体のmetadataを保持する。

保持対象はimage JSONにも含めるため、画像JSONを保存して後日再開しても対象monster IDを復元できる。

編集後に次を利用できる。

- `approved PNG`
  - 現在のpixel workspaceを `<id>.png` として書き出す
- `manifest更新JSON`
  - 現在のmanifestを複製し、対象個体だけを `status: approved` に変更
  - `approved_path: assets/monsters/approved/<id>.png` を設定
  - `manifest.approved.<id>.json` として書き出す

重要なのは、この操作が**候補ファイルの書出しまで**であること。`approved/` への配置やGitHub commitは自動実行しない。

`test/monster-approval.test.mjs` で、承認UI、monster IDの引継ぎ、image JSON metadataへの保存、approved path生成を静的確認する。

実装時はstatic HTML/JavaScript check、monster asset test、monster approval test、既存Node test全体、`git diff --check` が成功した。

---

## 13. 現段階で自動化しないもの

- `approved/` への自動ファイル配置
- editorからGitHubへの自動commit
- 外部AI APIのeditor内組込み
- ユーザー確認なしの量子化・ドット修正
- ユーザー確認なしの `status: approved` 確定

このため現在の運用は引き続き**半自動**であり、生成・格納・manifest登録まではAI側、最終編集・採否判断はユーザー側とする。

## Review queue

40体のgenerated素材は `editor.html` のReview queueで順送り確認する。レビュー判定はmanifest statusとは分離し、ブラウザlocalStorage `dq1editor-monster-review-v1` に保存する。

判定は以下の3種。

- `candidate`: 現状を採用候補とする
- `needs-edit`: image modeで修正してから再確認する
- `hold`: 判断保留

`review JSON` は `dq1editor-monster-review` version 1として40体分の判定を出力し、別ブラウザ・別セッションから再読込できる。`次の未判定` で未レビュー個体だけを順送りできる。この段階では `approved` へ自動変更しない。candidateをimage modeで確認・必要なら修正し、approved PNGとmanifest更新案を書き出した後に採用する。
