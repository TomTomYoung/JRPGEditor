import { readFileSync, writeFileSync } from "node:fs";

const MASTER = "9cda49dfb94180c327fc1f98c45cdd48fc695a6c";
const CI_RUN = "33963398550";
const TRACK_C_RUNTIME = "0f959dc57a8054a36a87af0c42dd3d875ab15005";

function read(path) { return readFileSync(path, "utf8"); }
function write(path, text) { writeFileSync(path, text); }
function replaceBetween(text, start, end, replacement) {
  const a = text.indexOf(start);
  if (a < 0) throw new Error(`start marker not found: ${start}`);
  const b = text.indexOf(end, a + start.length);
  if (b < 0) throw new Error(`end marker not found: ${end}`);
  return text.slice(0, a) + replacement + text.slice(b);
}

// HANDOFF
{
  const path = "doc/HANDOFF.md";
  let text = read(path);
  const trackA = `### Track A: unified editor\n\n\`index.html\` のgameplay dataと \`editor.html\` のvisual dataを unified v2 で扱う開発。\n\n現在地:\n\n\`\`\`text\neditor state\n  ↓\nforward adapter\n  ↓\nunified v2\n  ↓\nexport / read-only preview\n  ↓\nmigration preview\n  ↓\napplication plan\n  ↓\ngameplay actual apply   完了\n  ↓\nvisual actual apply     完了\n  ↓\nvisual map/cell JSON v2 non-destructive round-trip   ← 次\n\`\`\`\n\n次の実装優先順位:\n\n1. gameplay unified import apply **完了**\n2. visual unified import apply **完了**\n3. visual map/cell JSON v2 non-destructive round-trip **次**\n4. unified import/export UX整理\n5. その後に入口/UI統合\n\n主要PR:\n\n- PR #29: image mode\n- PR #30: asset browser / palette / selection / layer transfer\n- PR #31: unified map v2 / migration / validation\n- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync\n- PR #33: unified export / migration preview / import application plan\n- PR #38: gameplay actual apply / visual actual apply / browser integration / apply tests\n\n最新overall master:\n\n\`\`\`text\n${MASTER}  Merge PR #38\n\`\`\`\n\nPR #38 merge後 Node tests workflow run #111 (\`${CI_RUN}\`) は **success / 116 tests pass / 0 fail**。\n\napply実装:\n\n- \`src/unified-gameplay-import.mjs\`: plan認可 → gameplay candidate構築 → schema validation → detached state返却\n- \`index.html\`: preview/plan後の明示Apply、validation後atomic assignment、visual/editor state保持\n- \`src/unified-visual-import.mjs\`: plan認可 → async PNG decode → detached visual candidate構築\n- \`editor.html\`: 明示Apply、CELL runtime再構築、失敗時rollback、gameplay保持\n\n**両applyを再実装しない。Track Aの次はvisual editor専用map/cell JSON v2。**\n\n`;
  text = replaceBetween(text, "### Track A: unified editor", "### Track B: monster asset pipeline", trackA);

  const trackC = `### Track C: tileset / map chip / atlas editor\n\nTrack C runtimeはPR #37までのコードが基準。PR #38はTrack Aのファイルとdocを変更しており、Track Cのhardening gapを閉じていない。\n\nTrack C runtime基準:\n\n\`\`\`text\n${TRACK_C_RUNTIME}  Merge PR #37\n\`\`\`\n\noverall masterは \`${MASTER}\`。PR #38 merge後full CIは **116/116 pass**。\n\nTrack Cの仕様正本:\n\n\`\`\`text\ndoc/tileset-atlas-editor-spec.md\n\`\`\`\n\nCodex向け現在工程:\n\n\`\`\`text\ndoc/codex-track-c-instructions.md\n\`\`\`\n\n### 実装済み milestone\n\n1. C0 model / validation / legacy adapter — PR #34\n2. C1 slicer / deterministic row-major packer / atlas core — PR #35\n3. C2 \`tileset.html\` UI — PR #36/#37\n4. C3 chip pixel editor — PR #36/#37\n5. C4 \`index.html\` manifest consumer — PR #36/#37\n6. C5 advanced atlas / bundle主要機能 — PR #37\n7. C6 animation — PR #37\n8. C7 explicit bitmask-4 autotile — PR #37\n\n主要実装:\n\n- deterministic compact packing / power-of-two option\n- map usage count\n- tile duplicate / individual chip PNG export / multi-select rect arrangement\n- usage情報がある場合のreferenced delete拒否\n- deterministic ZIP bundle\n- animation validation / CRUD / frame resolution / preview / gameplay rendering\n- explicit bitmask-4 autotile validation / CRUD / gameplay brush\n\n### 重要: C0〜C7主要機能実装済み ≠ 仕様完全完了\n\n残るhardening gap:\n\n- **blank tile add未実装**\n- duplicateが現状 \`max(existing id)+1\` のため、最大ID削除後に**削除済みIDを再利用し得る**\n- usage map未読込でもdelete可能で、reference state unknownを安全側へ倒していない\n- usage確認は読み込んだmap単位で、複数map横断の安全保証ではない\n- atlas drag move未実装\n- atlas canvas resize / row-column append / empty-slot操作未実装\n- slicer高度optionの一部未実装\n- browser実E2E未整備\n\n### 次のTrack C作業\n\n**post-PR37 spec-gap hardening**。新しいC番号を増やさず、既存仕様の不変条件とacceptance criteriaを閉じる。\n\n優先:\n\n1. stable ID allocator永続化 / deleted ID非再利用保証\n2. blank tile add\n3. unknown-reference delete拒否 / reference boundary整理\n4. atlas drag / resize / row-column append\n5. lifecycle / semantic round-trip tests\n6. browser smoke/E2E\n\n**C0〜C7を作り直さない。**\n\n`;
  text = replaceBetween(text, "### Track C: tileset / map chip / atlas editor", "## 2. monster assetの4層", trackC);

  text = text.replace(
    "10. `src/unified-import-plan.mjs`\n11. 関連tests",
    "10. `src/unified-import-plan.mjs`\n11. `src/unified-gameplay-import.mjs`\n12. `src/unified-visual-import.mjs`\n13. 関連tests"
  );

  const nextSection = `## 9. 次に何をするか\n\nユーザーが単に「つづけて」「続き」と言う場合は直前に明示されたTrackを継続する。直近mergeはTrack A PR #38だが、Track Cのspec-gap hardeningも未完なので、依頼語で切り分ける。\n\nTrack Aの次候補:\n\n1. **visual map/cell JSON v2 non-destructive round-trip**\n2. editor visual DTOをpure module化\n3. map v2 / cell v2の保存・読込\n4. legacy visual v1 backward compatibilityを維持\n5. CELL layer order/type/name/visible/opacity/blend/affine/filters/text/current-layer metadataをround-trip\n6. TOOL / Undo / selection / asset browser stateは保存しない\n7. semantic round-trip / failure atomicity / browser static tests\n\nTrack Bの次候補:\n\n1. revision approveと640派生再生成の連携を整理し、r002+採用時のlarge更新忘れをさらに減らす\n2. 実際に修正指示が来た個体だけr002以降へ進める\n3. r002+採用後は \`node scripts/build-monster-640.mjs\` で640版も再生成\n4. 派生版を同時利用したい場合は新IDを追加\n5. roster追加が必要になった時だけbatch/manifestを拡張\n\nTrack Cの次候補:\n\n1. **post-PR37 spec-gap hardening**\n2. stable ID allocator永続化 / deleted ID非再利用保証\n3. blank tile add\n4. reference state unknown時のdelete拒否\n5. atlas drag / resize / row-column append\n6. lifecycle / semantic round-trip tests\n7. browser smoke/E2E\n\n切替:\n\n- \`tileset\` / \`atlas\` / \`map chip\` → Track C hardening\n- \`unified\` / \`import\` / \`visual map/cell\` → Track A P2\n- monster / 640 / revision / review → Track B\n\n**Track Aのgameplay/visual actual apply、Track CのC0〜C7主要機能、Track B基盤を作り直さない。**\n\n`;
  text = replaceBetween(text, "## 9. 次に何をするか", "## 10. 禁止事項", nextSection);
  write(path, text);
}

// progress.md
{
  const path = "doc/progress.md";
  let text = read(path);
  const trackA = `## 1. Track A — unified editor\n\n主要実装:\n\n- PR #29: image mode\n- PR #30: asset browser / quantization / palette / selection / transform / image→layer\n- PR #31: unified map v2 / migration / validation\n- PR #32: gameplay/visual forward adapters / read-only preview / current-cell sync\n- PR #33: unified export / preview handoff / migration preview / import application plan\n- PR #38: gameplay/visual actual apply + browser integration + apply tests\n\n最新overall master:\n\n\`\`\`text\n${MASTER}\n\`\`\`\n\n現在:\n\n\`\`\`text\nindex/editor state\n  ↓\nforward adapter\n  ↓\nunified v2\n  ↓\nJSON export / preview\n  ↓\nmigration preview\n  ↓\ntarget別 application plan\n  ↓\ngameplay state apply   完了\n  ↓\nvisual state apply     完了\n  ↓\nvisual map/cell JSON v2 non-destructive round-trip   ← 次\n\`\`\`\n\nPR #38で追加:\n\n- \`src/unified-gameplay-import.mjs\`\n- \`src/unified-visual-import.mjs\`\n- gameplay明示Apply / schema validation / atomic map replace\n- visual明示Apply / async PNG decode / detached candidate / rollback\n- opposite domain preservation\n- browser/static + pure Node tests\n\n次:\n\n1. P0 gameplay unified import apply（完了）\n2. P1 visual unified import apply（完了）\n3. **P2 visual map/cell JSON v2 non-destructive round-trip（次）**\n4. P3 unified import/export UX整理・入口統合\n\n`;
  text = replaceBetween(text, "## 1. Track A — unified editor", "## 2. Track B — monster asset pipeline", trackA);

  const trackC = `## 3. Track C — tileset / map chip / atlas editor\n\n状態: **C0〜C7主要機能実装済み。spec-gap hardening未完。**\n\n- #34 C0 model / validation / legacy adapter\n- #35 C1 slicer / deterministic packer / atlas core\n- #36 C2 UI + C3 pixel editor baseline + C4 manifest consumer baseline\n- #37 C5 compact/bundle + C6 animation + C7 autotile、およびC2〜C4拡張\n\nTrack C runtime基準:\n\n\`\`\`text\n${TRACK_C_RUNTIME}\n\`\`\`\n\nPR #38はTrack Cコードを変更していないため、前回確認したhardening gapは継続。\n\n実装済み:\n\n- legacy grid / manifest tileset dual consumer\n- stable ID → atlas rect rendering\n- slicer / row-major / compact / power-of-two packing\n- chip pixel editor / history / selection / transforms / repeat preview\n- duplicate / tile PNG export / multi-select arrange\n- map usage count + usage情報がある場合のreferenced delete拒否\n- deterministic ZIP bundle\n- animation validation / CRUD / preview / gameplay frame resolution\n- explicit bitmask-4 autotile rule / gameplay brush\n\n未完 / hardening対象:\n\n- blank tile add\n- deleted ID非再利用の永続保証\n- usage/reference state unknown時のdelete拒否\n- 複数map横断のreference safety境界\n- atlas drag move\n- atlas resize / row-column append / empty-slot系\n- slicer高度optionの一部\n- browser smoke/E2E\n\n次は **post-PR37 spec-gap hardening**。C0〜C7を再実装しない。\n\n`;
  text = replaceBetween(text, "## 3. Track C — tileset / map chip / atlas editor", "## 4. tests / CI", trackC);

  if (!text.includes(`run #111 ${CI_RUN}`)) {
    text = text.replace(
      "run #105 33957628029 success  PR #37 merge後 / 105 tests pass / C5-C7主要機能",
      "run #105 33957628029 success  PR #37 merge後 / 105 tests pass / C5-C7主要機能\nrun #111 33963398550 success  PR #38 merge後 / 116 tests pass / gameplay+visual actual apply"
    );
  }

  const next = `## 5. 次作業\n\nTrack Aを続ける場合:\n\n1. **visual map/cell JSON v2 non-destructive round-trip**\n2. editor visual DTOのpure serialize/parse/validate\n3. map/cell v2 save/load UI\n4. legacy v1 backward compatibility\n5. CELL layer metadata/current-layer round-trip\n6. TOOL / Undo / selectionは非永続\n7. semantic round-trip / regression tests\n\nTrack Bを続ける場合:\n\n1. revision approveと640派生再生成の連携整理\n2. 実修正個体だけr002+へ進める\n3. r002+採用後に640版再生成\n4. 必要時だけ新ID/roster追加\n\nTrack Cを続ける場合:\n\n1. **post-PR37 spec-gap hardening**\n2. stable ID allocator永続化 / deleted ID非再利用\n3. blank add\n4. unknown-reference delete拒否\n5. atlas drag / resize / row-column append\n6. lifecycle / round-trip tests\n7. browser smoke/E2E\n\n切替:\n\n- \`tileset\` / \`atlas\` / \`map chip\` → Track C\n- \`unified\` / \`import\` / \`visual map/cell\` → Track A\n- monster / 640 / revision / review → Track B\n\n`;
  const idx = text.indexOf("## 5. 次作業");
  if (idx < 0) throw new Error("progress next section missing");
  text = text.slice(0, idx) + next;
  write(path, text);
}

// current-spec.md
{
  const path = "doc/current-spec.md";
  let text = read(path);
  text = text.replace(
    /runtime \/ Track C確認基準:[\s\S]*?unified editor主要実装基準:[\s\S]*?```text\nPR #33 merge d01dd975e8e8f113a619d6d3d95d42282859ff1a\n```/,
    `overall master確認基準:\n\n\`\`\`text\n${MASTER}\n\`\`\`\n\nNode tests workflow run #111 (\`${CI_RUN}\`) success。**116 tests / 116 pass / 0 fail**。\n\nTrack C runtime基準:\n\n\`\`\`text\n${TRACK_C_RUNTIME}  PR #37 merge\n\`\`\`\n\nunified editor主要実装基準:\n\n\`\`\`text\nPR #38 merge ${MASTER}\n\`\`\``
  );
  text = text.replace(
    "- `src/unified-import-plan.mjs`\n- `src/tileset-model.mjs`",
    "- `src/unified-import-plan.mjs`\n- `src/unified-gameplay-import.mjs`\n- `src/unified-visual-import.mjs`\n- `src/tileset-model.mjs`"
  );
  text = text.replace(
    "### 未完成\n\nunified JSONから `index.html` gameplay stateへのactual applyは未実装。",
    "### unified import apply\n\n- unified/legacy gameplay → preview/plan → 明示Apply\n- candidateをeditor schemaでvalidation後にatomic replace\n- visual/editor stateを保持\n- size mismatch / cross-domain / schema invalidをreject\n\n`src/unified-gameplay-import.mjs` と `test/unified-gameplay-import*.test.mjs` で検証する。"
  );

  const tail = `## 12. unified preview / import / apply\n\n\`unified-preview.html\` はread-only。\n\n\`src/unified-import-preview.mjs\`:\n\n- v2 / legacy gameplay / legacy visual / unknown\n- version / size / migration changes / defaults / information loss / validation error\n\n\`src/unified-import-plan.mjs\`:\n\n- gameplay / visual target\n- replace/preserve\n- decode operations\n- warnings / rejection reasons\n- size mismatch / cross-domain legacy reject\n\nactual apply:\n\n- \`src/unified-gameplay-import.mjs\`: gameplay plan→candidate→validation→detached state\n- \`index.html\`: 明示Apply、atomic map assignment、visual/editor state保持\n- \`src/unified-visual-import.mjs\`: visual plan→async PNG decode→detached candidate\n- \`editor.html\`: 明示Apply、CELL runtime reconstruction、rollback、gameplay保持\n\n**gameplay/visual actual applyは両方実装済み。** 次はvisual map/cell JSON v2 non-destructive round-trip。\n\n---\n\n## 13. browser integration\n\n### unified export\n\n\`index.html\` / \`editor.html\` からunified JSON download可能。\n\n### explicit import apply\n\n- gameplay: \`gameplayUnifiedImportFile\` → preview/plan → \`applyGameplayUnifiedImport\`\n- visual: \`visualUnifiedImportFile\` → plan → \`visualUnifiedImportApply\`\n- file selection/previewだけではstateを変更しない\n- rejection/decode/validation failure時はpartial mutationを残さない\n\n### preview handoff\n\n\`src/unified-export-browser.mjs\`: same-origin storage → preview open → one-shot consume → cleanup。\n\n### current-cell sync\n\n\`BroadcastChannel\`で3画面の \`x/y\` のみ同期。map data/layers/current layer/tool/Undoは同期しない。\n\n---\n\n## 14. tests\n\n基本:\n\n\`\`\`bash\nnode test/p0-static-check.mjs\nnode --test test/*.test.mjs\ngit diff --check\n\`\`\`\n\nPR #38 merge後 Node tests workflow run #111 (\`${CI_RUN}\`) success。**116/116 pass**。\n\n主要unified apply tests:\n\n- \`unified-gameplay-import.test.mjs\`\n- \`unified-gameplay-import-browser.test.mjs\`\n- \`unified-visual-import.test.mjs\`\n- \`unified-visual-import-browser.test.mjs\`\n\n主要tileset tests:\n\n- model / validation / legacy adapter / slicer / packer / atlas\n- pixel-editor-core / browser static / manifest consumer / map refs\n- io / animation / autotile\n\nbrowser実E2Eは限定的。pure Node tests + static assertionsが中心。\n\n---\n\n## 15. 未実装 / 次段階\n\n### Track A直近\n\n**visual map/cell JSON v2 non-destructive round-trip**。\n\n- editor visual DTO v2\n- map v2 / cell v2 save/load\n- legacy v1 backward compatibility\n- CELL layersのtype/order/name/visible/opacity/blend/affine/filters/text metadata保持\n- current layer metadataの安全なround-trip\n- TOOL / Undo / selection / asset browser stateは保存しない\n- semantic round-trip tests\n\n### Track B直近\n\n基盤は完成済み。実際にworking差し替え指示が来た個体だけ次revisionへ進める。r002+採用後は640派生版を再ビルドする。\n\n### Track C直近\n\nC0〜C7主要機能は実装済みだがhardening未完。\n\n- stable ID allocator永続化 / deleted ID非再利用\n- blank tile add\n- unknown-reference delete拒否\n- atlas drag / resize / row-column append\n- lifecycle / semantic round-trip tests\n- browser smoke/E2E\n\n---\n\n## 16. Track C — tileset / map chip / atlas editor\n\n状態: **C0〜C7主要機能実装済み。spec-gap hardening未完。**\n\nPR #34 — C0: model / validation / legacy adapter。\n\nPR #35 — C1: slicer / deterministic row-major packing / atlas rect core。\n\nPR #36 — C2/C3/C4 baseline: \`tileset.html\` / pixel editor / manifest consumer。\n\nPR #37 — C5/C6/C7主要機能:\n\n- \`packCompact()\` / power-of-two\n- map usage count\n- duplicate / tile PNG export / multi-select arrangement\n- usage情報がある場合のreferenced delete拒否\n- deterministic ZIP bundle\n- animation validation / CRUD / frame resolution\n- explicit bitmask-4 autotile rules / gameplay brush\n\n重要不変条件:\n\n- tile IDとatlas rectは分離\n- reorder / move / repack / compactでtile IDを変更しない\n- legacy row-major互換を維持\n- gameplay semanticsをvisual tileから推測しない\n- deleted IDを自動再利用しない\n\n現実装のgap:\n\n- blank addなし\n- duplicateは \`max(existing id)+1\` でdeleted-max-IDを再利用し得る\n- reference state unknownでもdelete可能\n- atlas drag / resize / appendなし\n- browser E2E未整備\n\n仕様: \`doc/tileset-atlas-editor-spec.md\`\nCodex工程指示: \`doc/codex-track-c-instructions.md\`\n`;
  text = replaceBetween(text, "## 12. unified preview / import inspection", "## 16. Track C — tileset / map chip / atlas editor", tail);
  write(path, text);
}

// README.md
{
  const path = "doc/README.md";
  let text = read(path);
  const a = `### A. unified editor\n\n主要実装:\n\n- PR #29: image mode\n- PR #30: asset browser / palette / selection / layer transfer\n- PR #31: unified map v2 / migration / validation\n- PR #32: editor-state forward adapters / read-only preview / current-cell sync\n- PR #33: unified JSON export / migration preview / import application plan\n- PR #38: gameplay/visual actual apply + browser integration\n\n現在:\n\n\`\`\`text\nunified JSON\n  ↓\nvalidation / migration\n  ↓\npreview\n  ↓\napplication plan\n  ↓\ngameplay actual apply   完了\n  ↓\nvisual actual apply     完了\n  ↓\nvisual map/cell JSON v2 non-destructive round-trip   ← 次\n\`\`\`\n\n`;
  text = replaceBetween(text, "### A. unified editor", "### B. monster asset pipeline", a);

  const c = `### C. tileset / map chip / atlas editor\n\n状態: **C0〜C7主要機能実装済み、spec-gap hardening未完。**\n\n- PR #34: model / validation / legacy adapter\n- PR #35: slicer / deterministic row-major packer / atlas core\n- PR #36: \`tileset.html\` / chip pixel editor / manifest consumer baseline\n- PR #37: compact/bundle / animation / explicit bitmask-4 autotile、およびC2〜C4拡張\n- Track C runtime: \`${TRACK_C_RUNTIME}\`\n\n未完: stable ID allocator永続化、blank add、unknown-reference delete safety、atlas drag/resize、browser E2E。\n\n仕様: [tileset-atlas-editor-spec.md](./tileset-atlas-editor-spec.md)\nCodex指示: [codex-track-c-instructions.md](./codex-track-c-instructions.md)\n\n`;
  text = replaceBetween(text, "### C. tileset / map chip / atlas editor", "## runtime / Track C基準", c);

  const runtime = `## runtime / CI基準\n\noverall master:\n\n\`\`\`text\n${MASTER}\n\`\`\`\n\nNode tests workflow run #111 (\`${CI_RUN}\`) success。**116 tests pass**。\n\nTrack C runtimeはPR #37の \`${TRACK_C_RUNTIME}\`。PR #38はTrack A apply実装を追加し、Track Cコード自体は変更していない。\n\n`;
  text = replaceBetween(text, "## runtime / Track C基準", "## 現在の構成", runtime);

  text = text.replace(
    "- unified v2 export\n- unified preview handoff",
    "- unified v2 export\n- unified preview handoff\n- gameplay unified import plan + explicit atomic apply"
  );
  text = text.replace(
    "- unified v2 export / preview handoff",
    "- unified v2 export / preview handoff\n- visual unified import plan + async decode + explicit apply / rollback"
  );
  text = text.replace(
    "- import planはあるがactual applyは未完成",
    "- gameplay/visual actual applyは実装済み。次はvisual map/cell JSON v2"
  );
  write(path, text);
}

// unified-editor-design.md
{
  const path = "doc/unified-editor-design.md";
  let text = read(path);
  text = text.replace(
    /主要実装基準:[\s\S]*?```text\nPR #33 merge d01dd975e8e8f113a619d6d3d95d42282859ff1a\n```/,
    `主要実装基準:\n\n\`\`\`text\nPR #38 merge ${MASTER}\n\`\`\``
  );
  text = text.replace(
    "- target別application plan\n\n未完成:\n\n- application plan → actual gameplay state apply（実装済み）\n- application plan → actual visual state apply\n- visual editor専用non-destructive map/cell JSON v2",
    "- target別application plan\n- gameplay actual apply\n- visual actual apply\n\n未完成:\n\n- visual editor専用non-destructive map/cell JSON v2\n- unified import/export UX整理 / final entry integration"
  );

  const tail = `## 14. application plan / actual apply\n\n\`src/unified-import-plan.mjs\` はgameplay/visual target、replace/preserve、decode operation、warnings/rejections、size mismatch、cross-domain legacy rejectionを管理する。\n\n### gameplay actual apply — 実装済み\n\n\`src/unified-gameplay-import.mjs\`:\n\n- applicable gameplay planのみ受理\n- unified mapからeditor gameplay map candidate構築\n- injected \`validateMap\` 必須\n- validation failureで現state不変\n- success時もdetached stateを返す\n\n\`index.html\` はpreview/plan後の明示Applyでcandidate validation後にatomic assignmentし、visual/editor stateを保持する。\n\n### visual actual apply — 実装済み\n\n\`src/unified-visual-import.mjs\`:\n\n- applicable visual planのみ受理\n- PNG data URL decodeをcallback注入\n- baked/raster/grid/text metadataをdetached candidateへ構築\n- decode failureで現state不変\n\n\`editor.html\` は明示ApplyでCELL runtimeを再構築し、失敗時snapshot rollbackを行う。gameplayは保持する。\n\n**両actual applyを再実装しない。**\n\n---\n\n## 15. visual map/cell JSON v2 — 次\n\nunified mapとは別にeditor-only non-destructive save formatが必要。\n\n目的:\n\n- legacy visual v1 flattened PNGの情報損失を解消\n- editor単独workspaceを正式gameplay semanticsから分離\n- visual DTOをunifiedMap.visualとのadapter境界にする\n\n保存対象候補:\n\n- cell resolution / map size / background / display settings\n- baked\n- CELL layer order / id / type / name\n- visible / opacity / blend\n- affine / filters\n- raster/grid content\n- text metadata\n- current CELL layer metadata\n\n原則保存しない:\n\n- TOOL layers\n- Undo/Redo history\n- selection\n- image workspace / asset browser state\n\n要件:\n\n- v2 map save → load → saveでsemantic equality\n- v2 cell save/loadも同様\n- legacy v1読込を維持\n- malformed/unsupported dataでpartial mutationなし\n- unsupported layerを暗黙flattenしない\n- gameplay stateを変更しない\n\n---\n\n## 16. current-cell同期\n\n\`BroadcastChannel\`で共有するのはx/yのみ。map data、gameplay、visual layers、current layer、tool、Undoは共有しない。\n\n---\n\n## 17. test strategy\n\npure moduleはNode tests優先。PR #38 merge時点でfull suiteは **116/116 pass**。\n\nactual apply tests:\n\n- gameplay candidate/schema/atomicity/target isolation\n- visual decode/metadata/atomicity/gameplay preservation\n- browser explicit-apply static checks\n\n次のv2 round-tripで追加:\n\n- map/cell semantic equality\n- current-layer fallback\n- malformed/unknown version rejection\n- legacy v1 compatibility\n- gameplay preservation\n\n実ブラウザE2Eは補完。\n\n---\n\n## 18. 非対象\n\n- index/editor即時全面統合\n- visual→gameplay推測\n- gameplay→visual自動生成\n- unified Undo\n- TOOL persistence\n- monster asset生成/レビュー\n- external AI API\n- cloud sync\n- React/Vue全面移植\n\n---\n\n## 19. 実装順序\n\nTrack A:\n\n1. gameplay unified import apply（完了）\n2. visual unified import apply（完了）\n3. **editor visual map/cell JSON v2（次）**\n4. unified import/export UX\n5. browser regression/E2E強化\n6. 必要なら段階的module分割\n7. 最後に入口/UI統合\n\nデータ境界とapply境界は完成済み。次はeditor-only visual persistence境界を完成させる。\n`;
  text = replaceBetween(text, "## 14. application plan", "## 20. 実装順序", tail);
  write(path, text);
}

// Codex Track A instruction: rewrite to current next task.
{
  const path = "doc/codex-image-mode-instructions.md";
  const text = `# Codex向け作業指示書: DQ1Editor Track A 次期作業\n\n最終更新: 2026-09-05 (JST)\n対象: \`master\`\n対象Track: **Track A — unified editor**\n現在工程: **P2 visual map/cell JSON v2 non-destructive round-trip**\n\n## 0. スコープ判定\n\n- unified / import / visual map/cell / map editor → Track A\n- tileset / atlas / map chip → Track C（\`doc/codex-track-c-instructions.md\`）\n- monster / 640 / revision / review → Track B\n\n単に「つづけて」の場合は \`doc/HANDOFF.md\` の直前Trackルールを優先する。\n\n## 1. 最初に読む\n\n1. \`doc/HANDOFF.md\`\n2. \`doc/progress.md\`\n3. \`doc/current-spec.md\`\n4. \`doc/unified-editor-design.md\`\n5. この文書\n6. \`editor.html\`\n7. \`src/unified-map.mjs\`\n8. \`src/unified-map-adapters.mjs\`\n9. \`src/unified-import-preview.mjs\`\n10. \`src/unified-import-plan.mjs\`\n11. \`src/unified-gameplay-import.mjs\`\n12. \`src/unified-visual-import.mjs\`\n13. legacy visual map/cell I/O実装\n14. 関連tests\n\n## 2. 現在地\n\n最新overall master:\n\n\`\`\`text\n${MASTER}\n\`\`\`\n\nPR #38で以下は完了済み。**再実装しない。**\n\n- gameplay actual apply\n- visual actual apply\n- explicit apply UI\n- plan rejection / size mismatch / cross-domain rejection\n- gameplay schema validation + atomic replacement\n- visual async PNG decode + detached candidate + rollback\n- opposite-domain preservation\n\nCI run #111 (\`${CI_RUN}\`): **116/116 pass**。\n\n## 3. NEXT TASK\n\n# visual map/cell JSON v2 non-destructive round-trip\n\nlegacy visual v1はflattened PNGでlayer情報を失う。v2ではeditor visual workspaceを非破壊で保存/復元する。\n\nunified mapそのものをeditor-only save formatとして流用せず、**visual DTO v2を定義し、必要に応じてunifiedMap.visualへadapterする**。\n\n## 4. 保存対象\n\n最低限:\n\n- format/version\n- cell resolution\n- map cols/rows\n- background/display settingsの必要部分\n- baked cell image\n- CELL layers[]\n- layer order\n- id / type / name\n- visible / opacity / blendMode\n- affine\n- filters\n- raster/grid PNG content\n- text string/font/color\n- cellCurrentIdまたは同等current-layer metadata\n\n## 5. 保存しない\n\n- TOOL layers\n- Undo/Redo history\n- selection\n- transient drag/gizmo state\n- image workspace\n- asset browser state\n- monster review state\n- gameplay semantics\n\nこれらをv2データから捏造しない。\n\n## 6. 必須設計\n\n### pure DTO/module優先\n\nserialize/parse/validate/normalizeはDOM非依存にする。Canvas→PNG / PNG→runtime imageはcallback注入。\n\n候補module名は既存命名に合わせる。既存名を無意味に変更しない。\n\n### map v2 / cell v2\n\n両方を非破壊round-trip可能にする。cell export/importがmap全体へ不要な副作用を出さない。\n\n### backward compatibility\n\nlegacy visual map/cell v1読込を維持する。v1はlossyであることをUI/仕様で明示し、存在しないlayer stackを捏造しない。\n\n### atomicity\n\nparse/decode/validationを完了してdetached candidateを構築してからruntimeをreplaceする。失敗時は現stateを保持する。\n\n### gameplay isolation\n\nvisual map/cell I/Oからtile_id / terrain / passable / encounter / event等を変更しない。\n\n## 7. acceptance criteria\n\n1. visual map v2 save→load→saveでsemantic equality\n2. visual cell v2 save→load→saveでsemantic equality\n3. raster/grid/text layer metadataを保持\n4. baked contentを保持\n5. layer order / id / current-layer metadataを保持または安全fallback\n6. TOOL/Undo/selectionを永続化しない\n7. legacy v1 importを維持\n8. malformed/unsupported versionをreject\n9. decode failureでpartial mutationなし\n10. gameplay state不変\n11. existing gameplay/visual unified applyを壊さない\n12. full Node/static/whitespace checks pass\n\n## 8. tests\n\n必須:\n\n- pure DTO validation/round-trip\n- raster/grid/text mixed layers\n- current-layer valid/invalid fallback\n- map v2 round-trip\n- cell v2 round-trip\n- v1 compatibility\n- malformed/version rejection\n- async decode failure atomicity\n- gameplay preservation\n- browser/static wiring\n\n検証:\n\n\`\`\`bash\nnode test/p0-static-check.mjs\nnode --test test/*.test.mjs\ngit diff --check\n\`\`\`\n\n## 9. 今回やらない\n\n- gameplay/visual actual applyの作り直し\n- index/editor全面統合\n- TOOL persistence\n- unified Undo\n- BroadcastChannelでmap data共有\n- tileset hardening\n- monster変更\n- React/Vue移植\n\n## 10. PR単位\n\n1 PR = visual map/cell JSON v2 round-trip。unified UX全面統合を混ぜない。\n\nPR本文に:\n\n- v2 format/schema\n- map/cell boundaries\n- preserved fields\n- intentionally non-persistent fields\n- legacy v1 behavior\n- atomicity\n- gameplay isolation\n- tests\n- browser verification\n- known limitations\n\nを記載して停止する。\n`;
  write(path, text);
}

// Track C instruction: update only overall master/CI context; task remains hardening.
{
  const path = "doc/codex-track-c-instructions.md";
  let text = read(path);
  text = text.replace(
    `master runtime基準:\n\n\`\`\`text\n${TRACK_C_RUNTIME}\n\`\`\`\n\nCI run #105 (\`33957628029\`): success / 105 tests pass。`,
    `Track C runtime基準:\n\n\`\`\`text\n${TRACK_C_RUNTIME}  PR #37 merge\n\`\`\`\n\noverall master: \`${MASTER}\` (PR #38)。PR #38はTrack Cコードを変更していない。\n\nlatest full CI run #111 (\`${CI_RUN}\`): success / 116 tests pass。`
  );
  write(path, text);
}

// Tileset spec: preserve Track C code baseline while updating repository context.
{
  const path = "doc/tileset-atlas-editor-spec.md";
  let text = read(path);
  text = text.replace(
    `最新runtime: \`${TRACK_C_RUNTIME}\` (PR #37 merge)。CI run #105 \`33957628029\` は105 tests pass。`,
    `Track C runtime: \`${TRACK_C_RUNTIME}\` (PR #37 merge)。overall masterは \`${MASTER}\` (PR #38) だがPR #38はTrack Cコードを変更していない。latest full CI run #111 \`${CI_RUN}\` は116 tests pass。`
  );
  write(path, text);
}
