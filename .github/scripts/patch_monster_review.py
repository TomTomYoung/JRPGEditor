from pathlib import Path

editor_path = Path('editor.html')
text = editor_path.read_text(encoding='utf-8')

html_anchor = '        <div id="monsterRepoAssetList" aria-label="リポジトリ内モンスター素材一覧"></div>\n        <div class="hr"></div>'
html_insert = '''        <div id="monsterRepoAssetList" aria-label="リポジトリ内モンスター素材一覧"></div>
        <div class="row" style="margin-top:8px"><span class="pill">Review queue</span><button id="monsterReviewPrev" type="button">← 前</button><span id="monsterReviewProgress" class="mono small">0 / 0</span><button id="monsterReviewNext" type="button">次 →</button></div>
        <div class="row" style="margin-top:6px"><button id="monsterReviewCandidate" type="button">candidate</button><button id="monsterReviewNeedsEdit" type="button">要修正</button><button id="monsterReviewHold" type="button">保留</button><button id="monsterReviewClear" type="button">判定解除</button></div>
        <div class="row" style="margin-top:6px"><input id="monsterReviewNote" type="text" placeholder="レビュー注記（任意）" style="flex:1 1 180px;min-width:0" /><button id="monsterReviewExport" type="button">review JSON</button></div>
        <div id="monsterReviewCurrent" class="muted small" style="margin-top:6px">レビュー対象未読込</div>
        <div id="monsterReviewSummary" class="muted small" style="margin-top:3px">candidate 0 / 要修正 0 / 保留 0 / 未判定 0</div>
        <div class="hr"></div>'''
if 'id="monsterReviewCandidate"' not in text:
    if html_anchor not in text:
        raise SystemExit('HTML anchor not found')
    text = text.replace(html_anchor, html_insert, 1)

js_anchor = '''        const MONSTER_MANIFEST_URL = "./assets/monsters/manifest.json";
        const monsterRepoState = { items: [], manifest: null, loaded: false, loading: false };
'''
js_insert = '''        const MONSTER_MANIFEST_URL = "./assets/monsters/manifest.json";
        const monsterRepoState = { items: [], manifest: null, loaded: false, loading: false };
        const MONSTER_REVIEW_STORAGE_KEY = "dq1editor-monster-review-v1";
        const monsterReviewState = { decisions: {}, currentId: null };

        function loadMonsterReviewState() {
          try {
            const raw = localStorage.getItem(MONSTER_REVIEW_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.version === 1 && parsed.decisions && typeof parsed.decisions === "object") {
              monsterReviewState.decisions = parsed.decisions;
              monsterReviewState.currentId = typeof parsed.currentId === "string" ? parsed.currentId : null;
            }
          } catch (error) {
            console.warn("monster review state load failed", error);
          }
        }

        function saveMonsterReviewState() {
          try {
            localStorage.setItem(MONSTER_REVIEW_STORAGE_KEY, JSON.stringify({
              version: 1,
              currentId: monsterReviewState.currentId,
              decisions: monsterReviewState.decisions,
            }));
          } catch (error) {
            console.warn("monster review state save failed", error);
          }
        }

        function monsterReviewItems() {
          return monsterRepoState.items.filter(item => item && item.status === "generated");
        }

        function monsterReviewCurrentItem() {
          const items = monsterReviewItems();
          if (!items.length) return null;
          let item = items.find(candidate => candidate.id === monsterReviewState.currentId);
          if (!item) {
            item = items[0];
            monsterReviewState.currentId = item.id;
          }
          return item;
        }

        function monsterReviewCounts() {
          const counts = { candidate: 0, "needs-edit": 0, hold: 0, unreviewed: 0 };
          for (const item of monsterReviewItems()) {
            const decision = monsterReviewState.decisions[item.id]?.decision;
            if (decision === "candidate" || decision === "needs-edit" || decision === "hold") counts[decision]++;
            else counts.unreviewed++;
          }
          return counts;
        }

        function updateMonsterReviewUi() {
          const items = monsterReviewItems();
          const item = monsterReviewCurrentItem();
          const progress = document.getElementById("monsterReviewProgress");
          const current = document.getElementById("monsterReviewCurrent");
          const summary = document.getElementById("monsterReviewSummary");
          const note = document.getElementById("monsterReviewNote");
          const index = item ? items.findIndex(candidate => candidate.id === item.id) : -1;
          if (progress) progress.textContent = item ? `${index + 1} / ${items.length}` : `0 / ${items.length}`;
          const review = item ? monsterReviewState.decisions[item.id] : null;
          if (current) current.textContent = item ? `${item.name || item.id} [${item.id}] — ${review?.decision || "未判定"}` : "レビュー対象なし";
          if (note) note.value = review?.note || "";
          const counts = monsterReviewCounts();
          if (summary) summary.textContent = `candidate ${counts.candidate} / 要修正 ${counts["needs-edit"]} / 保留 ${counts.hold} / 未判定 ${counts.unreviewed}`;
          for (const id of ["monsterReviewPrev", "monsterReviewNext", "monsterReviewCandidate", "monsterReviewNeedsEdit", "monsterReviewHold", "monsterReviewClear", "monsterReviewExport"]) {
            const control = document.getElementById(id);
            if (control) control.disabled = !items.length;
          }
        }

        async function openMonsterReviewOffset(offset) {
          const items = monsterReviewItems();
          if (!items.length) return;
          const current = monsterReviewCurrentItem();
          let index = Math.max(0, items.findIndex(item => current && item.id === current.id));
          index = (index + offset + items.length) % items.length;
          monsterReviewState.currentId = items[index].id;
          saveMonsterReviewState();
          updateMonsterReviewUi();
          try {
            await loadMonsterRepoAsset(items[index]);
          } catch (error) {
            setMonsterRepoStatus(error?.message || String(error), "error");
          }
        }

        function setMonsterReviewDecision(decision) {
          const item = monsterReviewCurrentItem();
          if (!item) return;
          const note = document.getElementById("monsterReviewNote")?.value.trim() || "";
          if (!decision) delete monsterReviewState.decisions[item.id];
          else monsterReviewState.decisions[item.id] = {
            decision,
            note,
            updated_at: new Date().toISOString(),
          };
          saveMonsterReviewState();
          updateMonsterReviewUi();
        }

        function exportMonsterReviewPlan() {
          const payload = {
            format: "dq1editor-monster-review",
            version: 1,
            exported_at: new Date().toISOString(),
            manifest_generated_at: monsterRepoState.manifest?.generated_at || null,
            decisions: monsterReviewItems().map(item => ({
              id: item.id,
              name: item.name || item.id,
              batch: item.batch || null,
              family: item.family || null,
              decision: monsterReviewState.decisions[item.id]?.decision || "unreviewed",
              note: monsterReviewState.decisions[item.id]?.note || "",
            })),
          };
          const blob = new Blob([JSON.stringify(payload, null, 2) + "\\n"], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = "dq1editor-monster-review.json";
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          URL.revokeObjectURL(url);
          imageStatus("monster review JSONを書き出しました。");
        }

        loadMonsterReviewState();
'''
if 'MONSTER_REVIEW_STORAGE_KEY' not in text:
    if js_anchor not in text:
        raise SystemExit('JS anchor not found')
    text = text.replace(js_anchor, js_insert, 1)

render_anchor = '          if (monsterRepoState.loaded) setMonsterRepoStatus(`${items.length} / ${monsterRepoState.items.length} 体を表示`, "ok");\n        }'
render_replace = '          if (monsterRepoState.loaded) setMonsterRepoStatus(`${items.length} / ${monsterRepoState.items.length} 体を表示`, "ok");\n          updateMonsterReviewUi();\n        }'
if 'updateMonsterReviewUi();\n        }\n\n        async function loadMonsterRepoManifest' not in text:
    if render_anchor not in text:
        raise SystemExit('render anchor not found')
    text = text.replace(render_anchor, render_replace, 1)

listener_anchor = '''        document.getElementById("monsterRepoReload")?.addEventListener("click", loadMonsterRepoManifest);
        loadMonsterRepoManifest();
'''
listener_insert = '''        document.getElementById("monsterRepoReload")?.addEventListener("click", loadMonsterRepoManifest);
        document.getElementById("monsterReviewPrev")?.addEventListener("click", () => openMonsterReviewOffset(-1));
        document.getElementById("monsterReviewNext")?.addEventListener("click", () => openMonsterReviewOffset(1));
        document.getElementById("monsterReviewCandidate")?.addEventListener("click", () => setMonsterReviewDecision("candidate"));
        document.getElementById("monsterReviewNeedsEdit")?.addEventListener("click", () => setMonsterReviewDecision("needs-edit"));
        document.getElementById("monsterReviewHold")?.addEventListener("click", () => setMonsterReviewDecision("hold"));
        document.getElementById("monsterReviewClear")?.addEventListener("click", () => setMonsterReviewDecision(null));
        document.getElementById("monsterReviewExport")?.addEventListener("click", exportMonsterReviewPlan);
        loadMonsterRepoManifest();
'''
if 'monsterReviewPrev")?.addEventListener' not in text:
    if listener_anchor not in text:
        raise SystemExit('listener anchor not found')
    text = text.replace(listener_anchor, listener_insert, 1)

editor_path.write_text(text, encoding='utf-8')

Path('test/monster-review.test.mjs').write_text('''import test from "node:test";\nimport assert from "node:assert/strict";\nimport { readFileSync } from "node:fs";\n\nconst editor = readFileSync("editor.html", "utf8");\n\ntest("monster review queue is wired into image mode", () => {\n  for (const token of [\n    "monsterReviewPrev",\n    "monsterReviewNext",\n    "monsterReviewCandidate",\n    "monsterReviewNeedsEdit",\n    "monsterReviewHold",\n    "monsterReviewClear",\n    "monsterReviewExport",\n    "MONSTER_REVIEW_STORAGE_KEY",\n    "dq1editor-monster-review-v1",\n    "exportMonsterReviewPlan",\n    "decision: monsterReviewState.decisions[item.id]?.decision || \\\"unreviewed\\\"",\n  ]) {\n    assert.ok(editor.includes(token), `missing review queue token: ${token}`);\n  }\n});\n\ntest("review decisions are separate from manifest approval", () => {\n  assert.ok(editor.includes('setMonsterReviewDecision("candidate")'));\n  assert.ok(editor.includes('setMonsterReviewDecision("needs-edit")'));\n  assert.ok(editor.includes('setMonsterReviewDecision("hold")'));\n  assert.ok(editor.includes('status === "generated"'));\n});\n''', encoding='utf-8')

pipeline = Path('doc/monster-asset-pipeline.md')
if pipeline.exists():
    p = pipeline.read_text(encoding='utf-8')
    section = '''\n## Review queue\n\n40体のgenerated素材は `editor.html` のReview queueで順送り確認する。レビュー判定はmanifest statusとは分離し、ブラウザlocalStorage `dq1editor-monster-review-v1` に保存する。\n\n判定は以下の3種。\n\n- `candidate`: 現状を採用候補とする\n- `needs-edit`: image modeで修正してから再確認する\n- `hold`: 判断保留\n\n`review JSON` は `dq1editor-monster-review` version 1として40体分の判定を出力する。この段階では `approved` へ自動変更しない。candidateをimage modeで確認・必要なら修正し、approved PNGとmanifest更新案を書き出した後に採用する。\n'''
    if '## Review queue' not in p:
        pipeline.write_text(p.rstrip() + '\n' + section, encoding='utf-8')

readme = Path('doc/README.md')
if readme.exists():
    p = readme.read_text(encoding='utf-8')
    p = p.replace('- approved候補PNG / manifest更新案の書出し\n', '- approved候補PNG / manifest更新案の書出し\n- generated 40体のReview queue（candidate / 要修正 / 保留、localStorage保存、review JSON出力）\n')
    p = p.replace('monster asset pipelineは40 / 40体 generated到達。次段階は調整・approved化。', 'monster asset pipelineは40 / 40体 generated到達。次段階はReview queueで選別し、candidateから調整・approved化。')
    readme.write_text(p, encoding='utf-8')
