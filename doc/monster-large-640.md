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
