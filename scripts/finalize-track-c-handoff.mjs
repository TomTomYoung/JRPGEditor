import { readFileSync, writeFileSync } from "node:fs";

function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`missing anchor: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`non-unique anchor: ${label}`);
  return text.slice(0, first) + after + text.slice(first + before.length);
}

{
  const path = "doc/HANDOFF.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(
    text,
    "ユーザーが単に「つづけて」「続き」と言う場合は直前Track Bを継続。",
    "ユーザーが単に「つづけて」「続き」と言う場合は直前に明示されたTrackを継続する。現在の直前Trackは Track C。",
    "handoff continue track",
  );
  const anchor = "**採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigation / 640派生生成 / 640 source browsing / review fingerprint失効判定の基盤は完成済み。これを作り直さない。**";
  const trackC = `Track Cの次候補:\n\n1. C0: \`src/tileset-model.mjs\` / validation / legacy grid adapterをpure moduleで実装\n2. C1: slicer / atlas rect model / deterministic packingを実装\n3. C2: \`tileset.html\` のTile Library / Slice / Atlas UIを実装\n4. C3: map chip pixel editorを既存image mode primitive再利用で実装\n5. C4: \`index.html\` をmanifest tileset consumerへ拡張し、legacy PNG modeと共存\n\n`;
  if (!text.includes("Track Cの次候補:")) text = replaceOnce(text, anchor, trackC + anchor, "handoff Track C next");
  writeFileSync(path, text, "utf8");
}

{
  const path = "doc/progress.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(text, "直前作業は Track B。", "直前作業は Track C。", "progress current track");
  text = replaceOnce(text, "## 4. 次作業", "## 5. 次作業", "progress heading");
  const anchor = "unified/import/Codex/map editorが明示された場合はTrack A P0へ戻る。";
  const next = `Track Cを続ける場合:\n\n1. C0 pure tileset model / validation / legacy grid adapter\n2. C1 slicer / atlas core / deterministic packing\n3. C2 \`tileset.html\` UI\n4. C3 chip pixel editor\n5. C4 \`index.html\` manifest tileset consumer integration\n\n\`tileset\` / \`atlas\` / \`map chip\` が明示された場合はTrack Cへ進む。\n\n`;
  if (!text.includes("Track Cを続ける場合:")) text = replaceOnce(text, anchor, next + anchor, "progress Track C next");
  writeFileSync(path, text, "utf8");
}

console.log("Track C handoff finalized");
