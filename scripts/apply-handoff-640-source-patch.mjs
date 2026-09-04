import { readFileSync, writeFileSync } from "node:fs";

const path = "doc/HANDOFF.md";
let text = readFileSync(path, "utf8");

function replaceOnce(before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`patch anchor missing: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`patch anchor is not unique: ${label}`);
  text = text.slice(0, first) + after + text.slice(first + before.length);
}

replaceOnce(
  `Review queue: 次の変更あり navigation\n  ↓\nCI成功   ← 現在ここ`,
  `Review queue: 次の変更あり navigation\n  ↓\n640×640派生素材 40体生成\n  ↓\neditor: approved / working / large640 3ソース切替\n  ↓\nCI成功   ← 現在ここ`,
  "pipeline current state",
);

replaceOnce(
  `## 2. monster assetの3層`,
  `## 2. monster assetの4層`,
  "asset layer heading",
);

replaceOnce(
  `assets/monsters/revisions/rNNN/<id>.png\n  = immutable approval snapshot。旧版も残す。\n\`\`\``,
  `assets/monsters/revisions/rNNN/<id>.png\n  = immutable approval snapshot。旧版も残す。\n\nassets/monsters/large/640/<id>.png\n  = current approvedから決定的に生成する640×640派生素材。\n\`\`\`\n\n640版のmanifest / builder:\n\n\`\`\`text\nassets/monsters/large/manifest.json\nscripts/build-monster-640.mjs\ndoc/monster-large-640.md\n\`\`\``,
  "large asset layer",
);

replaceOnce(
  `- \`現在採用版\` / \`作業版 generated\` source切替`,
  `- \`現在採用版\` / \`作業版 generated\` / \`640版\` source切替`,
  "three source editor bullet",
);

replaceOnce(
  `- workingは \`path\` を使用\n- \`current/approved · rNNN\` 表示\n- \`working/generated\` 表示`,
  `- workingは \`path\` を使用\n- 640版は \`assets/monsters/large/640/<id>.png\` を使用\n- \`current/approved · rNNN\` 表示\n- \`working/generated\` 表示\n- \`large/640 · from approved rNNN\` 表示\n- \`source_kind\` は \`approved\` / \`working\` / \`large640\``,
  "large editor metadata",
);

replaceOnce(
  `- editor側のworking/approved比較は表示・絞り込み専用で、approval/revisionは自動更新しない`,
  `- editor側のworking/approved比較は表示・絞り込み専用で、approval/revisionは自動更新しない\n- 640版を開いてもreview / approval / revisionは自動更新しない`,
  "large editor safety",
);

replaceOnce(
  `9aaebdaf67f6fb10425856937dbd074cd358f596  next changed review navigation\n\`\`\``,
  `9aaebdaf67f6fb10425856937dbd074cd358f596  next changed review navigation\n91fc4800d88d4d7bd5a8ccd31dea2e30ff1585ce  40 monster 640 derivatives\n81c69f5e3e9ddf991b56f451ba4b4aac88f3851b  editor 640 source integration\n\`\`\``,
  "major commits",
);

replaceOnce(
  `  test/monster-browser-source.test.mjs \\\n  test/monster-diff-filter.test.mjs`,
  `  test/monster-browser-source.test.mjs \\\n  test/monster-diff-filter.test.mjs \\\n  test/monster-large-assets.test.mjs`,
  "monster test list",
);

replaceOnce(
  `6. \`doc/monster-revision-workflow.md\`\n7. \`doc/monster-roster.md\`\n8. \`assets/monsters/manifest.json\``,
  `6. \`doc/monster-revision-workflow.md\`\n7. \`doc/monster-large-640.md\`\n8. \`doc/monster-roster.md\`\n9. \`assets/monsters/manifest.json\``,
  "monster reading order",
);

replaceOnce(
  `2. 実際に修正指示が来た個体だけr002以降へ進める\n3. 派生版を同時利用したい場合は新IDを追加\n4. roster追加が必要になった時だけbatch/manifestを拡張`,
  `2. 実際に修正指示が来た個体だけr002以降へ進める\n3. r002+採用後は \`node scripts/build-monster-640.mjs\` で640版も再生成\n4. 派生版を同時利用したい場合は新IDを追加\n5. roster追加が必要になった時だけbatch/manifestを拡張`,
  "next work",
);

replaceOnce(
  `採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigationの基盤は完成済み。これを作り直さない。`,
  `採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigation / 640派生生成 / 640 source browsingの基盤は完成済み。これを作り直さない。`,
  "completion statement",
);

writeFileSync(path, text, "utf8");
console.log("HANDOFF 640 source patch applied");
