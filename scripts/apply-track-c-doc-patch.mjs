import { readFileSync, writeFileSync } from "node:fs";

function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`missing anchor: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`non-unique anchor: ${label}`);
  return text.slice(0, first) + after + text.slice(first + before.length);
}

// HANDOFF
{
  const path = "doc/HANDOFF.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(text, "## 1. 現在の2トラック", "## 1. 現在の3トラック", "handoff track count");
  const marker = "## 2. monster assetの4層";
  const section = `### Track C: tileset / map chip / atlas editor\n\n現状の \`index.html\` は、1枚のtileset PNGを単一tile sizeで等間隔grid分割し、atlas上のrow-major indexをそのまま \`tile_id\` として利用する。タイル選択・map paintはあるが、tile自体の専用編集、stable ID、atlas layout編集、repack、manifest、animation/autotile等は未実装。\n\nTrack Cは大型機能として仕様化済み。正本:\n\n\`\`\`text\ndoc/tileset-atlas-editor-spec.md\n\`\`\`\n\n最重要原則:\n\n- \`tile_id\` をatlas物理位置から分離する\n- reorder/repackしてもtile IDを変えない\n- legacy grid PNG modeを維持する\n- terrain/passable等gameplay semanticsをvisual tileから暗黙推測しない\n- 主要UIは新規 \`tileset.html\` とし、巨大化した \`editor.html\` へ直接詰め込まない\n\n実装順序:\n\n1. C0 pure tileset model / validation / legacy adapter\n2. C1 slicer / atlas core / deterministic packing\n3. C2 \`tileset.html\` UI\n4. C3 map chip pixel editor\n5. C4 \`index.html\` manifest tileset consumer integration\n6. C5 advanced atlas / bundle\n7. C6 animation\n8. C7 autotile\n\n**現在は仕様確定・未実装。**\n\n`;
  if (!text.includes(section)) text = replaceOnce(text, marker, section + marker, "handoff Track C insertion");
  writeFileSync(path, text, "utf8");
}

// progress
{
  const path = "doc/progress.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(text, "現在は2トラック並行:\n\n- Track A: unified editor\n- Track B: monster asset pipeline", "現在は3トラック並行:\n\n- Track A: unified editor\n- Track B: monster asset pipeline\n- Track C: tileset / map chip / atlas editor", "progress track list");
  const marker = "## 3. tests / CI";
  const section = `## 3. Track C — tileset / map chip / atlas editor\n\n状態: **仕様確定・未実装**。\n\n現状の \`index.html\` はtileset PNGを固定gridとして読むconsumer機能のみ。tile selection / map paintは可能だが、chip編集・stable ID・atlas layout編集・manifest・repack等は未実装。\n\n仕様正本:\n\n\`\`\`text\ndoc/tileset-atlas-editor-spec.md\n\`\`\`\n\n設計中心:\n\n\`\`\`text\nmap cell.tile_id\n  -> stable logical tile ID\n  -> tileset manifest tiles[].id\n  -> atlas rect\n  -> atlas.png\n\`\`\`\n\n実装開始時はC0 pure data modelから行う。atlas UIから先に作らない。\n\n---\n\n`;
  if (!text.includes("## 3. Track C — tileset / map chip / atlas editor")) text = replaceOnce(text, marker, section + "## 4. tests / CI", "progress Track C insertion");
  // Following headings are intentionally left as-is except tests heading replacement above; this is a planning doc, not strict numbered API.
  writeFileSync(path, text, "utf8");
}

// current-spec
{
  const path = "doc/current-spec.md";
  let text = readFileSync(path, "utf8");
  const appendix = `\n---\n\n## 16. Track C planned — tileset / map chip / atlas editor\n\n現状確認:\n\n- \`index.html\` はtileset画像load、単一 \`tileSize\`、自動 \`tilesPerRow\`、click tile選択、\`tile_id\` map paintを実装済み\n- \`tile_id\` はatlas上のrow-major indexに直接依存\n- dedicated chip editor / atlas editor / tileset manifest / stable tile ID / repack / animation / autotileは未実装\n\n大型機能としての仕様は \`doc/tileset-atlas-editor-spec.md\` に固定。\n\nTrack Cでは既存map互換のため \`tile_id\` integerを維持しつつ、atlas rectからlogical IDを分離する。legacy PNG modeは残し、manifest tilesetは明示導入する。\n`;
  if (!text.includes("## 16. Track C planned — tileset / map chip / atlas editor")) text += appendix;
  writeFileSync(path, text, "utf8");
}

// doc README
{
  const path = "doc/README.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(text, "現在地、2つの作業トラック", "現在地、3つの作業トラック", "README handoff description");
  text = replaceOnce(text, "- [unified-editor-design.md](./unified-editor-design.md) — gameplay / visual統合データモデル、migration、import/export/apply境界", "- [unified-editor-design.md](./unified-editor-design.md) — gameplay / visual統合データモデル、migration、import/export/apply境界\n- [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md) — Track C: map chip / tileset / atlas editorの大型仕様", "README spec link");
  text = replaceOnce(text, "## 現在の2トラック", "## 現在の3トラック", "README track count");
  const marker = "## runtime基準";
  const section = `### C. tileset / map chip / atlas editor\n\n状態: **仕様確定・未実装**。\n\n現状は \`index.html\` にlegacy grid tilesetの読込・選択・map paintのみ存在する。専用chip editor / atlas editorは未実装。\n\n仕様: [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md)\n\n`;
  if (!text.includes("### C. tileset / map chip / atlas editor")) text = replaceOnce(text, marker, section + marker, "README Track C section");
  writeFileSync(path, text, "utf8");
}

console.log("Track C documentation patch applied");
