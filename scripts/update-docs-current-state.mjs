import { readFileSync, writeFileSync } from "node:fs";

function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`missing anchor: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`non-unique anchor: ${label}`);
  return text.slice(0, first) + after + text.slice(first + before.length);
}

function replaceRegex(text, regex, after, label) {
  const matches = [...text.matchAll(regex)];
  if (matches.length !== 1) throw new Error(`${label}: expected 1 match, got ${matches.length}`);
  return text.replace(regex, after);
}

// HANDOFF
{
  const path = "doc/HANDOFF.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(
    text,
    "Track Cの仕様正本:\n\n```text\ndoc/tileset-atlas-editor-spec.md\n```",
    "Track Cの仕様正本:\n\n```text\ndoc/tileset-atlas-editor-spec.md\n```\n\nCodex向けの現在工程指示:\n\n```text\ndoc/codex-track-c-instructions.md\n```",
    "handoff codex instructions",
  );
  text = replaceOnce(
    text,
    "C0は PR #34 で実装・masterへmerge済み。**再実装しない。** C1もpure moduleとして実装済み。",
    "C0は PR #34、C1は PR #35 で実装・masterへmerge済み。**C0/C1を再実装しない。** C2は既存pure APIを利用して `tileset.html` UIを追加する。",
    "handoff merged PRs",
  );
  text = replaceOnce(
    text,
    "主要commit / PR:\n\n```text\ndbfb1fd315af65dcc2377d8a9151e3bfa6c903e8  Implement Track C0 tileset model\nc88f874b5b298d01117a8db2d0ccc3845daf4d1a  Merge PR #34\nPR #34  Implement Track C0: tileset model, validation, and legacy-grid adapter\n```\n\nNode tests workflow run #79 (`33843479497`) は success。",
    "主要commit / PR:\n\n```text\ndbfb1fd315af65dcc2377d8a9151e3bfa6c903e8  Implement Track C0 tileset model\nc88f874b5b298d01117a8db2d0ccc3845daf4d1a  Merge PR #34\n08451aaa02d8c1d846e767770a2adeb562be0dcb  Implement Track C1 tileset atlas core\n65e5f147f0543fa05ee5b58f84ad4c6221ae4c27  Merge PR #35\nPR #34  Implement Track C0: tileset model, validation, and legacy-grid adapter\nPR #35  Implement Track C1 tileset slicer, deterministic packer, and atlas core\n```\n\nmaster `65e5f147f0543fa05ee5b58f84ad4c6221ae4c27` の Node tests workflow run #83 (`33866068386`) は success。",
    "handoff commits and CI",
  );
  writeFileSync(path, text, "utf8");
}

// progress
{
  const path = "doc/progress.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(
    text,
    "仕様正本:\n\n```text\ndoc/tileset-atlas-editor-spec.md\n```",
    "仕様正本:\n\n```text\ndoc/tileset-atlas-editor-spec.md\n```\n\nCodex現在工程指示:\n\n```text\ndoc/codex-track-c-instructions.md\n```",
    "progress codex instructions",
  );
  text = replaceOnce(
    text,
    "実装済みのC0 model/validation/legacy adapterとC1 slicer/atlas/row-major packerを土台に、次は`tileset.html` UIを実装する。",
    "実装済みのC0 model/validation/legacy adapterとC1 slicer/atlas/row-major packerを土台に、次はC2 `tileset.html` UIを実装する。C0=PR #34、C1=PR #35。master実装基準は `65e5f147f0543fa05ee5b58f84ad4c6221ae4c27`。",
    "progress Track C baseline",
  );
  text = replaceOnce(
    text,
    "確認済み:\n\n```text\nrun #14 33836305903  success  browser source/revision UX後\nrun #20 33836485215  success  status command/tests後\nrun #29 33836841714  success  changed-only filter + diff test + one-time workflow cleanup後\nrun #41 33837849084  success  640 derivative set/docs後\n```",
    "確認済み:\n\n```text\nrun #14 33836305903  success  browser source/revision UX後\nrun #20 33836485215  success  status command/tests後\nrun #29 33836841714  success  changed-only filter + diff test + one-time workflow cleanup後\nrun #41 33837849084  success  640 derivative set/docs後\nrun #83 33866068386  success  Track C1 merge後のmaster full CI\n```",
    "progress CI",
  );
  writeFileSync(path, text, "utf8");
}

// current-spec
{
  const path = "doc/current-spec.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(
    text,
    "runtime確認基準:\n\n```text\n56c5bcfa6967372f7d761d2b1c0bee5a89b7bfdf\n```",
    "runtime / Track C core確認基準:\n\n```text\n65e5f147f0543fa05ee5b58f84ad4c6221ae4c27\n```\n\nNode tests workflow run #83 (`33866068386`) success。",
    "current-spec runtime baseline",
  );
  text = replaceOnce(
    text,
    "- `src/unified-import-plan.mjs`",
    "- `src/unified-import-plan.mjs`\n- `src/tileset-model.mjs`\n- `src/tileset-validation.mjs`\n- `src/tileset-legacy-adapter.mjs`\n- `src/tileset-slicer.mjs`\n- `src/tileset-packer.mjs`\n- `src/tileset-atlas.mjs`",
    "current-spec module list",
  );
  text = replaceRegex(
    text,
    /## 5\. Monsters repository browser[\s\S]*?---\n\n## 9\. legacy visual map\/cell I\/O/,
    `## 5. Monsters repository browser\n\n\`editor.html\` image modeにリポジトリ内monster browserがある。\n\nsource:\n\n\`\`\`text\nassets/monsters/manifest.json\n\`\`\`\n\n現在のsource切替:\n\n- \`現在採用版\` = \`approved_path\`\n- \`作業版 generated\` = \`path\`\n- \`640版\` = \`assets/monsters/large/640/<id>.png\`\n\n機能:\n\n- name / ID / tag検索\n- family / status filter\n- thumbnail\n- source/revision表示\n- working/approved PNGのバイト比較\n- \`working≠approved\` / \`working=approved\` 表示\n- changed-only filter\n- diff summary\n- Review queueの「次の変更あり」\n- selected sourceをimage modeへ読込\n\n\`source_kind\` は \`approved\` / \`working\` / \`large640\`。\n\n---\n\n## 6. monster approval / revision\n\n現在の正式状態:\n\n\`\`\`text\napproved 40 / 40\nrejected  0 / 40\ncurrent revision r001 × 40\nr002+ 0\nlarge/640 40 / 40\n\`\`\`\n\nasset層:\n\n\`\`\`text\ngenerated/<batch>/<id>.png = working source\napproved/<id>.png          = current accepted\nrevisions/rNNN/<id>.png    = immutable accepted snapshot\nlarge/640/<id>.png         = current approved派生640版\n\`\`\`\n\n差し替えは \`scripts/monster-revision.mjs\` の status / plan / approveで管理し、ユーザー明示採用なしにrevisionを進めない。\n\n---\n\n## 7. Monster Review queue\n\nreview decisionとmanifest approvalは別。\n\n現在のbrowser review stateはv2でworking画像fingerprintへ紐づく。\n\n- working画像変更後の旧判定はstaleとして保持\n- stale判定はUI上未判定扱い\n- 再レビュー時に旧判定をhistoryへ退避\n- review JSON exportはv2\n- importはv1/v2両対応\n- approved済み個体もworking版を再レビュー可能\n\n2026-09-04一次レビュー時のcandidate/hold記録は品質評価履歴であり、現在の正式採用状態を表さない。全40体はユーザー判断で正式採用済み。\n\n---\n\n## 8. monster PNG / approved set validation\n\nmonster testsはPNG signature/IHDRだけでなくIDAT zlib展開まで確認する。approved setについては current approved と current revision snapshot の一致、40体全採用、revision path整合等も検証する。\n\n---\n\n## 9. legacy visual map/cell I/O`,
    "current-spec monster sections",
  );
  text = replaceRegex(
    text,
    /## 14\. tests[\s\S]*?---\n\n## 15\. 未実装 \/ 次段階/,
    `## 14. tests\n\n基本:\n\n\`\`\`bash\nnode test/p0-static-check.mjs\nnode --test test/*.test.mjs\ngit diff --check\n\`\`\`\n\n主要tileset tests:\n\n- \`tileset-model.test.mjs\`\n- \`tileset-validation.test.mjs\`\n- \`tileset-legacy-adapter.test.mjs\`\n- \`tileset-slicer.test.mjs\`\n- \`tileset-packer.test.mjs\`\n- \`tileset-atlas.test.mjs\`\n\nTrack C C1 merge後のmaster Node tests workflow run #83 (\`33866068386\`) success。\n\n実ブラウザE2Eは限定的。C2では \`tileset-browser-static.test.mjs\` を追加予定。\n\n---\n\n## 15. 未実装 / 次段階`,
    "current-spec tests",
  );
  text = replaceRegex(
    text,
    /### monster track直近[\s\S]*?### unified track P0/,
    `### monster track直近\n\n基盤は完成済み。実際にworking差し替え指示が来た個体だけ次revisionへ進める。revision approve後は640派生版を再ビルドする。\n\n### Track C直近\n\nC0/C1完了。次はC2 \`tileset.html\` UI。Codex指示は \`doc/codex-track-c-instructions.md\`。\n\n### unified track P0`,
    "current-spec next work",
  );
  text = replaceRegex(
    text,
    /## 16\. Track C planned — tileset \/ map chip \/ atlas editor[\s\S]*$/,
    `## 16. Track C — tileset / map chip / atlas editor\n\n状態: **C0/C1完了、C2未実装**。\n\nC0 PR #34:\n\n- \`dq1editor-tileset\` version 1 manifest model\n- stable logical tile ID\n- manifest validation / parse / serialize\n- duplicate ID / overlap / bounds validation\n- legacy fixed-grid row-major adapter\n\nC1 PR #35:\n\n- \`sliceImageGrid()\`\n- \`assignSliceIds()\`\n- \`packRowMajor()\`\n- \`moveTileRect()\`\n- \`swapTileRects()\`\n- \`applyAtlasLayout()\`\n- \`buildAtlasPixels()\`\n\n重要不変条件:\n\n- tile IDとatlas rectは分離\n- reorder / move / repackでtile IDを変更しない\n- legacy row-major変換時は既存tile IDを維持\n- map/gameplay stateをpure tileset処理から変更しない\n\n現在の \`index.html\` はまだlegacy grid PNG consumer。manifest tileset consumerはC4で実装予定。\n\n次はC2 \`tileset.html\` UI。C3 pixel editor、C4 index consumerにはまだ進んでいない。\n\n仕様: \`doc/tileset-atlas-editor-spec.md\`\nCodex工程指示: \`doc/codex-track-c-instructions.md\`\n`,
    "current-spec Track C",
  );
  writeFileSync(path, text, "utf8");
}

// README
{
  const path = "doc/README.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(
    text,
    "- [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md) — Track C: map chip / tileset / atlas editorの大型仕様",
    "- [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md) — Track C: map chip / tileset / atlas editorの大型仕様\n- [codex-track-c-instructions.md](./codex-track-c-instructions.md) — Codex向けTrack C現在工程（C2）実装指示",
    "README codex link",
  );
  text = replaceRegex(
    text,
    /### B\. monster asset pipeline[\s\S]*?### C\. tileset \/ map chip \/ atlas editor/,
    `### B. monster asset pipeline\n\n現在:\n\n- production roster 40\n- approved 40 / 40\n- rejected 0\n- current revision r001 × 40\n- 640×640派生版 40 / 40\n- Monsters browser: approved / working / large640切替\n- working/approved差分表示 + changed-only filter\n- Review queue fingerprint対応\n- revision status / plan / approve CLI\n\n一次レビュー時のhold/needs-editは履歴として保持するが、現在は全40体正式採用済み。\n\n### C. tileset / map chip / atlas editor`,
    "README Track B",
  );
  text = replaceOnce(
    text,
    "状態: **C0/C1 pure core完了・C2 UI未実装**。\n\n現状は `index.html` にlegacy grid tilesetの読込・選択・map paintのみ存在する。専用chip editor / atlas editorは未実装。\n\n仕様: [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md)",
    "状態: **C0/C1 pure core完了・C2 UI未実装**。\n\n- PR #34: model / validation / legacy row-major adapter\n- PR #35: slicer / deterministic row-major packer / atlas core\n- master実装基準: `65e5f147f0543fa05ee5b58f84ad4c6221ae4c27`\n- CI run #83 `33866068386`: success\n\n現状の `index.html` はlegacy grid tileset consumerのまま。次はC2 `tileset.html` UI。C3 chip pixel editor / C4 manifest consumer integrationは未実装。\n\n仕様: [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md)\nCodex指示: [codex-track-c-instructions.md](./codex-track-c-instructions.md)",
    "README Track C",
  );
  text = replaceOnce(
    text,
    "- monster review `candidate` とmanifest `approved` を混同しない\n- `eclipse_titan` のholdは美術方向確認まで維持",
    "- monster review履歴とmanifest `approved` を混同しない\n- monster 40体は全採用済み。旧hold/needs-editは履歴\n- Track Cではtile IDとatlas物理位置を混同しない",
    "README boundaries",
  );
  writeFileSync(path, text, "utf8");
}

console.log("documentation synchronized to current master state");
