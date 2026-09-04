import { readFileSync, writeFileSync } from "node:fs";

const path = "editor.html";
let text = readFileSync(path, "utf8");

function replaceOnce(before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`patch anchor missing: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`patch anchor is not unique: ${label}`);
  text = text.slice(0, first) + after + text.slice(first + before.length);
}

replaceOnce(
  '          <select id="monsterRepoSource" aria-label="開くモンスター素材版"><option value="approved">現在採用版</option><option value="working">作業版 generated</option></select>',
  '          <select id="monsterRepoSource" aria-label="開くモンスター素材版"><option value="approved">現在採用版</option><option value="working">作業版 generated</option></select>\n          <label class="small"><input id="monsterRepoChangedOnly" type="checkbox" />変更ありだけ</label>',
  "changed-only control",
);

replaceOnce(
  '        const monsterRepoState = { items: [], manifest: null, loaded: false, loading: false };',
  '        const monsterRepoState = { items: [], manifest: null, loaded: false, loading: false, diffLoading: false, diffById: new Map() };',
  "monster repository diff state",
);

replaceOnce(
  `        function monsterRepoSourceLabel(item, source = monsterRepoSourceMode()) {\n          if (source === "working") return "working/generated";\n          const revision = Number.isInteger(item?.approved_revision)\n            ? \`r\${String(item.approved_revision).padStart(3, "0")}\`\n            : "revision ?";\n          return \`current/approved · \${revision}\`;\n        }`,
  `        function monsterRepoSourceLabel(item, source = monsterRepoSourceMode()) {\n          if (source === "working") return "working/generated";\n          const revision = Number.isInteger(item?.approved_revision)\n            ? \`r\${String(item.approved_revision).padStart(3, "0")}\`\n            : "revision ?";\n          return \`current/approved · \${revision}\`;\n        }\n\n        function monsterRepoDiffState(item) {\n          return monsterRepoState.diffById.get(item?.id) || "unknown";\n        }\n\n        function monsterRepoDiffLabel(item) {\n          const state = monsterRepoDiffState(item);\n          if (state === "changed") return "working≠approved";\n          if (state === "same") return "working=approved";\n          if (state === "checking") return "差分確認中";\n          if (state === "error") return "差分確認失敗";\n          return "差分未確認";\n        }\n\n        function monsterRepoBytesEqual(left, right) {\n          if (left.byteLength !== right.byteLength) return false;\n          for (let i = 0; i < left.byteLength; i++) if (left[i] !== right[i]) return false;\n          return true;\n        }\n\n        async function compareMonsterRepoSources(item) {\n          const workingUrl = monsterRepoPath(item, "working");\n          const approvedUrl = monsterRepoPath(item, "approved");\n          if (!workingUrl || !approvedUrl) return "error";\n          if (workingUrl === approvedUrl) return "same";\n          const [workingResponse, approvedResponse] = await Promise.all([\n            fetch(workingUrl, { cache: "no-store" }),\n            fetch(approvedUrl, { cache: "no-store" }),\n          ]);\n          if (!workingResponse.ok || !approvedResponse.ok) return "error";\n          const [workingBuffer, approvedBuffer] = await Promise.all([\n            workingResponse.arrayBuffer(),\n            approvedResponse.arrayBuffer(),\n          ]);\n          return monsterRepoBytesEqual(new Uint8Array(workingBuffer), new Uint8Array(approvedBuffer)) ? "same" : "changed";\n        }\n\n        async function refreshMonsterRepoDiffState() {\n          if (monsterRepoState.diffLoading) return;\n          monsterRepoState.diffLoading = true;\n          monsterRepoState.diffById.clear();\n          const items = monsterRepoState.items.slice();\n          for (const item of items) monsterRepoState.diffById.set(item.id, "checking");\n          renderMonsterRepoAssets();\n          try {\n            const concurrency = 6;\n            for (let i = 0; i < items.length; i += concurrency) {\n              await Promise.all(items.slice(i, i + concurrency).map(async item => {\n                try { monsterRepoState.diffById.set(item.id, await compareMonsterRepoSources(item)); }\n                catch (error) { console.warn(\`monster diff check failed: \${item.id}\`, error); monsterRepoState.diffById.set(item.id, "error"); }\n              }));\n              renderMonsterRepoAssets();\n            }\n          } finally {\n            monsterRepoState.diffLoading = false;\n            renderMonsterRepoAssets();\n          }\n        }\n\n        function monsterRepoDiffSummary() {\n          let changed = 0, same = 0, error = 0, checking = 0;\n          for (const item of monsterRepoState.items) {\n            const state = monsterRepoDiffState(item);\n            if (state === "changed") changed++;\n            else if (state === "same") same++;\n            else if (state === "error") error++;\n            else if (state === "checking") checking++;\n          }\n          return { changed, same, error, checking };\n        }`,
  "monster diff helpers",
);

replaceOnce(
  `          const status = document.getElementById("monsterRepoStatus")?.value || "";\n          return monsterRepoState.items.filter(item => {\n            if (family && item.family !== family) return false;\n            if (status && item.status !== status) return false;`,
  `          const status = document.getElementById("monsterRepoStatus")?.value || "";\n          const changedOnly = document.getElementById("monsterRepoChangedOnly")?.checked || false;\n          return monsterRepoState.items.filter(item => {\n            if (family && item.family !== family) return false;\n            if (status && item.status !== status) return false;\n            if (changedOnly && monsterRepoDiffState(item) !== "changed") return false;`,
  "changed-only filter logic",
);

replaceOnce(
  '            button.title = `${item.name || item.id}\\n${item.family || ""} / ${item.status || ""}\\n${monsterRepoSourceLabel(item, source)}\\n${(item.tags || []).join(", ")}`;',
  '            button.title = `${item.name || item.id}\\n${item.family || ""} / ${item.status || ""}\\n${monsterRepoSourceLabel(item, source)}\\n${monsterRepoDiffLabel(item)}\\n${(item.tags || []).join(", ")}`;',
  "monster card diff title",
);

replaceOnce(
  '            meta.textContent = [item.family, item.status, monsterRepoSourceLabel(item, source)].filter(Boolean).join(" · ");',
  '            meta.textContent = [item.family, item.status, monsterRepoSourceLabel(item, source), monsterRepoDiffLabel(item)].filter(Boolean).join(" · ");',
  "monster card diff metadata",
);

replaceOnce(
  '          if (monsterRepoState.loaded) setMonsterRepoStatus(`${items.length} / ${monsterRepoState.items.length} 体を表示`, "ok");',
  '          if (monsterRepoState.loaded) { const diff = monsterRepoDiffSummary(); setMonsterRepoStatus(`${items.length} / ${monsterRepoState.items.length} 体を表示 · working差分 ${diff.changed} · 一致 ${diff.same}${diff.checking ? ` · 確認中 ${diff.checking}` : ""}${diff.error ? ` · 判定失敗 ${diff.error}` : ""}`, diff.error ? "error" : "ok"); }',
  "monster diff summary status",
);

replaceOnce(
  `            monsterRepoState.manifest = manifest;\n            monsterRepoState.items = manifest.monsters.filter(item => item && item.id && (item.path || item.approved_path));\n            monsterRepoState.loaded = true;\n            rebuildMonsterRepoFamilyOptions();\n            renderMonsterRepoAssets();`,
  `            monsterRepoState.manifest = manifest;\n            monsterRepoState.items = manifest.monsters.filter(item => item && item.id && (item.path || item.approved_path));\n            monsterRepoState.loaded = true;\n            rebuildMonsterRepoFamilyOptions();\n            renderMonsterRepoAssets();\n            await refreshMonsterRepoDiffState();`,
  "refresh diff state after manifest load",
);

replaceOnce(
  '        for (const id of ["monsterRepoSearch", "monsterRepoFamily", "monsterRepoStatus", "monsterRepoSource"]) {',
  '        for (const id of ["monsterRepoSearch", "monsterRepoFamily", "monsterRepoStatus", "monsterRepoSource", "monsterRepoChangedOnly"]) {',
  "changed-only render listener",
);

writeFileSync(path, text, "utf8");
console.log("monster working/approved diff filter patch applied");
