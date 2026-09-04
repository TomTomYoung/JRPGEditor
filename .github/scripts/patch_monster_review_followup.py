from pathlib import Path

editor_path = Path('editor.html')
text = editor_path.read_text(encoding='utf-8')

old_row = '<div class="row" style="margin-top:8px"><span class="pill">Review queue</span><button id="monsterReviewPrev" type="button">← 前</button><span id="monsterReviewProgress" class="mono small">0 / 0</span><button id="monsterReviewNext" type="button">次 →</button></div>'
new_row = '<div class="row" style="margin-top:8px"><span class="pill">Review queue</span><button id="monsterReviewPrev" type="button">← 前</button><span id="monsterReviewProgress" class="mono small">0 / 0</span><button id="monsterReviewNext" type="button">次 →</button><button id="monsterReviewNextUnreviewed" type="button">次の未判定</button></div>'
if 'id="monsterReviewNextUnreviewed"' not in text:
    if old_row not in text:
        raise SystemExit('review row anchor not found')
    text = text.replace(old_row, new_row, 1)

old_io = '<div class="row" style="margin-top:6px"><input id="monsterReviewNote" type="text" placeholder="レビュー注記（任意）" style="flex:1 1 180px;min-width:0" /><button id="monsterReviewExport" type="button">review JSON</button></div>'
new_io = '<div class="row" style="margin-top:6px"><input id="monsterReviewNote" type="text" placeholder="レビュー注記（任意）" style="flex:1 1 180px;min-width:0" /><button id="monsterReviewExport" type="button">review JSON</button><label class="file-button">review JSON読込<input id="monsterReviewImportFile" type="file" accept="application/json" style="display:none" /></label></div>'
if 'id="monsterReviewImportFile"' not in text:
    if old_io not in text:
        raise SystemExit('review io anchor not found')
    text = text.replace(old_io, new_io, 1)

asset_anchor = '        async function loadMonsterRepoAsset(item) {\n          const url = monsterRepoPath(item);'
asset_replace = '        async function loadMonsterRepoAsset(item) {\n          if (item?.status === "generated" && item.id) {\n            monsterReviewState.currentId = item.id;\n            saveMonsterReviewState();\n            updateMonsterReviewUi();\n          }\n          const url = monsterRepoPath(item);'
if 'monsterReviewState.currentId = item.id;\n            saveMonsterReviewState();\n            updateMonsterReviewUi();\n          }\n          const url = monsterRepoPath(item);' not in text:
    if asset_anchor not in text:
        raise SystemExit('asset load anchor not found')
    text = text.replace(asset_anchor, asset_replace, 1)

function_anchor = '        function setMonsterReviewDecision(decision) {'
extra_functions = '''        async function openNextUnreviewedMonster() {
          const items = monsterReviewItems();
          if (!items.length) return;
          const current = monsterReviewCurrentItem();
          const start = Math.max(0, items.findIndex(item => current && item.id === current.id));
          let target = null;
          for (let step = 1; step <= items.length; step++) {
            const item = items[(start + step) % items.length];
            const decision = monsterReviewState.decisions[item.id]?.decision;
            if (decision !== "candidate" && decision !== "needs-edit" && decision !== "hold") {
              target = item;
              break;
            }
          }
          if (!target) {
            imageStatus("未判定モンスターはありません。");
            return;
          }
          monsterReviewState.currentId = target.id;
          saveMonsterReviewState();
          updateMonsterReviewUi();
          try {
            await loadMonsterRepoAsset(target);
          } catch (error) {
            setMonsterRepoStatus(error?.message || String(error), "error");
          }
        }

        async function importMonsterReviewPlan(file) {
          if (!file) return;
          const payload = JSON.parse(await file.text());
          if (!payload || payload.format !== "dq1editor-monster-review" || payload.version !== 1 || !Array.isArray(payload.decisions)) {
            throw new Error("review JSON形式が不正です");
          }
          const allowedIds = new Set(monsterReviewItems().map(item => item.id));
          const nextDecisions = {};
          for (const row of payload.decisions) {
            if (!row || !allowedIds.has(row.id)) continue;
            if (row.decision !== "candidate" && row.decision !== "needs-edit" && row.decision !== "hold") continue;
            nextDecisions[row.id] = {
              decision: row.decision,
              note: typeof row.note === "string" ? row.note : "",
              updated_at: new Date().toISOString(),
            };
          }
          monsterReviewState.decisions = nextDecisions;
          if (!allowedIds.has(monsterReviewState.currentId)) monsterReviewState.currentId = monsterReviewItems()[0]?.id || null;
          saveMonsterReviewState();
          updateMonsterReviewUi();
          imageStatus(`monster review JSONを読み込みました: ${Object.keys(nextDecisions).length}件`);
        }

'''
if 'async function openNextUnreviewedMonster()' not in text:
    if function_anchor not in text:
        raise SystemExit('function anchor not found')
    text = text.replace(function_anchor, extra_functions + function_anchor, 1)

controls_old = '["monsterReviewPrev", "monsterReviewNext", "monsterReviewCandidate", "monsterReviewNeedsEdit", "monsterReviewHold", "monsterReviewClear", "monsterReviewExport"]'
controls_new = '["monsterReviewPrev", "monsterReviewNext", "monsterReviewNextUnreviewed", "monsterReviewCandidate", "monsterReviewNeedsEdit", "monsterReviewHold", "monsterReviewClear", "monsterReviewExport"]'
if controls_old in text:
    text = text.replace(controls_old, controls_new, 1)

listener_anchor = '        document.getElementById("monsterReviewNext")?.addEventListener("click", () => openMonsterReviewOffset(1));\n'
listener_insert = '        document.getElementById("monsterReviewNext")?.addEventListener("click", () => openMonsterReviewOffset(1));\n        document.getElementById("monsterReviewNextUnreviewed")?.addEventListener("click", openNextUnreviewedMonster);\n'
if 'monsterReviewNextUnreviewed")?.addEventListener' not in text:
    if listener_anchor not in text:
        raise SystemExit('next listener anchor not found')
    text = text.replace(listener_anchor, listener_insert, 1)

export_listener = '        document.getElementById("monsterReviewExport")?.addEventListener("click", exportMonsterReviewPlan);\n'
import_listener = '''        document.getElementById("monsterReviewExport")?.addEventListener("click", exportMonsterReviewPlan);
        document.getElementById("monsterReviewImportFile")?.addEventListener("change", async event => {
          try {
            await importMonsterReviewPlan(event.target.files?.[0]);
          } catch (error) {
            imageStatus(error?.message || String(error));
          } finally {
            event.target.value = "";
          }
        });
'''
if 'monsterReviewImportFile")?.addEventListener' not in text:
    if export_listener not in text:
        raise SystemExit('import listener anchor not found')
    text = text.replace(export_listener, import_listener, 1)

editor_path.write_text(text, encoding='utf-8')

test_path = Path('test/monster-review.test.mjs')
test_path.write_text('''import test from "node:test";\nimport assert from "node:assert/strict";\nimport { readFileSync } from "node:fs";\n\nconst editor = readFileSync("editor.html", "utf8");\n\ntest("monster review queue is wired into image mode", () => {\n  for (const token of [\n    "monsterReviewPrev",\n    "monsterReviewNext",\n    "monsterReviewNextUnreviewed",\n    "monsterReviewCandidate",\n    "monsterReviewNeedsEdit",\n    "monsterReviewHold",\n    "monsterReviewClear",\n    "monsterReviewExport",\n    "monsterReviewImportFile",\n    "MONSTER_REVIEW_STORAGE_KEY",\n    "dq1editor-monster-review-v1",\n    "exportMonsterReviewPlan",\n    "importMonsterReviewPlan",\n    "openNextUnreviewedMonster",\n  ]) {\n    assert.ok(editor.includes(token), `missing review queue token: ${token}`);\n  }\n});\n\ntest("review decisions remain separate from manifest approval", () => {\n  assert.ok(editor.includes('setMonsterReviewDecision("candidate")'));\n  assert.ok(editor.includes('setMonsterReviewDecision("needs-edit")'));\n  assert.ok(editor.includes('setMonsterReviewDecision("hold")'));\n  assert.ok(editor.includes('status === "generated"'));\n});\n\ntest("direct repository asset load synchronizes review target", () => {\n  assert.ok(editor.includes('if (item?.status === "generated" && item.id)'));\n  assert.ok(editor.includes('monsterReviewState.currentId = item.id'));\n});\n\ntest("review JSON import validates format and decision vocabulary", () => {\n  assert.ok(editor.includes('payload.format !== "dq1editor-monster-review"'));\n  assert.ok(editor.includes('row.decision !== "candidate"'));\n  assert.ok(editor.includes('row.decision !== "needs-edit"'));\n  assert.ok(editor.includes('row.decision !== "hold"'));\n});\n''', encoding='utf-8')

pipeline = Path('doc/monster-asset-pipeline.md')
if pipeline.exists():
    p = pipeline.read_text(encoding='utf-8')
    old = '`review JSON` は `dq1editor-monster-review` version 1として40体分の判定を出力する。'
    new = '`review JSON` は `dq1editor-monster-review` version 1として40体分の判定を出力し、別ブラウザ・別セッションから再読込できる。`次の未判定` で未レビュー個体だけを順送りできる。'
    if old in p:
        p = p.replace(old, new, 1)
    pipeline.write_text(p, encoding='utf-8')
