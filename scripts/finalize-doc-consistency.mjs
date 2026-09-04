import { readFileSync, writeFileSync } from "node:fs";

function replaceOnce(path, before, after, label) {
  const text = readFileSync(path, "utf8");
  const index = text.indexOf(before);
  if (index < 0) throw new Error(`missing anchor: ${label}`);
  if (text.indexOf(before, index + before.length) >= 0) throw new Error(`non-unique anchor: ${label}`);
  writeFileSync(path, text.slice(0, index) + after + text.slice(index + before.length), "utf8");
}

replaceOnce(
  "doc/HANDOFF.md",
  "現状の `index.html` は、1枚のtileset PNGを単一tile sizeで等間隔grid分割し、atlas上のrow-major indexをそのまま `tile_id` として利用する。タイル選択・map paintはあるが、専用 `tileset.html` UI、atlas packing、map chip pixel editor、manifest consumer統合、animation/autotile等はまだ未実装。",
  "現状の `index.html` は、1枚のtileset PNGを単一tile sizeで等間隔grid分割し、atlas上のrow-major indexをそのまま `tile_id` として利用する。タイル選択・map paintはある。Track CではC0/C1のpure model・slicer・deterministic row-major packing・atlas coreまで実装済みで、専用 `tileset.html` UI、map chip pixel editor、manifest consumer統合、animation/autotile等はまだ未実装。",
  "handoff Track C summary",
);

replaceOnce(
  "doc/README.md",
  "- [monster-review-2026-09-04.md](./monster-review-2026-09-04.md) — 40体一次レビュー結果、needs-edit/hold、次の修正対象",
  "- [monster-review-2026-09-04.md](./monster-review-2026-09-04.md) — 40体一次レビューの履歴（当時のneeds-edit/holdを含む。現在は40体すべて正式採用済み）",
  "README monster review history",
);

replaceOnce(
  "doc/README.md",
  "## runtime基準\n\nmonster一次レビュー終了時に確認したruntime基準:\n\n```text\n56c5bcfa6967372f7d761d2b1c0bee5a89b7bfdf\n```\n\nこの後のdoc-only commitはruntime挙動を変更しない。",
  "## runtime / Track C core基準\n\n現在のTrack C C0/C1実装基準:\n\n```text\n65e5f147f0543fa05ee5b58f84ad4c6221ae4c27\n```\n\nNode tests workflow run #83 (`33866068386`) success。以後のdoc-only commitはこのruntime挙動を変更しない。",
  "README runtime baseline",
);

console.log("documentation consistency finalized");
