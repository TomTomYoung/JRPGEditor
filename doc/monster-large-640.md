# DQ1Editor 640×640 モンスター派生素材

最終更新: 2026-09-04 (JST)

## 目的

現在正式採用されている40体のモンスターPNGを、ID・造形・採用revisionとの対応を崩さず640×640キャンバスへ展開した大型派生素材セット。

元の48×48 / 64×64素材、`approved/`、`revisions/` は変更しない。

## 配置

```text
assets/monsters/large/640/<id>.png
assets/monsters/large/manifest.json
```

40体すべて640×640 RGBA PNG。

## 生成規則

`approved/<id>.png` をsourceとする。

```text
48×48 source
  -> nearest-neighbor 13倍 = 624×624
  -> 640×640透明canvas中央配置
  -> 周囲8px透明余白

64×64 source
  -> nearest-neighbor 10倍 = 640×640
```

非整数補間を使わず、元pixelの輪郭と色を維持する。

## editor.html での利用

Monsters browserのsource selectorは3種類:

```text
現在採用版
作業版 generated
640版
```

`640版` を選ぶと:

```text
assets/monsters/large/640/<id>.png
```

をimage workspaceへ読み込む。

表示ラベルは `large/640 · from approved rNNN`。workspaceの `source_kind` は `large640` として保持する。

重要:

- `large640` は採用revisionではない
- 640版を開いても `approved_revision` は進めない
- review / approved / revision metadataを自動変更しない
- working/approved差分判定は従来どおり元pixel素材同士で行う

## 再生成

```bash
node scripts/build-monster-640.mjs
```

builderは:

- current `approved_path` のみ読む
- 40体すべてを640版へ再生成
- `assets/monsters/large/manifest.json` を再生成
- source revision / source SHA-256 / output SHA-256を記録

## revision更新時

個体をr002以降へ正式採用して `approved/<id>.png` が変わった場合、640版も再ビルドする。

```bash
node scripts/build-monster-640.mjs
node --test test/monster-large-assets.test.mjs
```

`test/monster-large-assets.test.mjs` はlarge manifestのsource revision / source SHA-256を現行approvedと突き合わせるため、640版の更新忘れを検出する。

## 自動検証

```text
test/monster-large-assets.test.mjs
test/monster-browser-source.test.mjs
test/monster-approval.test.mjs
```

検証対象:

- 40体すべて640×640
- large manifestがcurrent approved revision/SHAと一致
- editorに `large640` source optionがある
- source provenanceがapproved/working/large640の3値で保持される

## 正本との関係

```text
working/generated
  ↓ user approval
approved/current
  ↓ deterministic derivative build
large/640
```

`large/640` は新しい採用revisionではない。採用状態の正本は従来どおり:

```text
assets/monsters/manifest.json
assets/monsters/approved/
assets/monsters/revisions/
assets/monsters/approvals/
```
