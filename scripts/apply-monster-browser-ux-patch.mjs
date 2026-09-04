import { readFileSync, writeFileSync } from "node:fs";

const path = "editor.html";
let text = readFileSync(path, "utf8");

function replaceOnce(before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`patch anchor missing: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) {
    throw new Error(`patch anchor is not unique: ${label}`);
  }
  text = text.slice(0, first) + after + text.slice(first + before.length);
}

replaceOnce(
  '      #monsterRepoFamily, #monsterRepoStatus { flex: 1 1 100px; min-width: 0; }',
  '      #monsterRepoFamily, #monsterRepoStatus, #monsterRepoSource { flex: 1 1 100px; min-width: 0; }',
  "monster source select css",
);

replaceOnce(
  '          <select id="monsterRepoStatus" aria-label="モンスターstatus"><option value="">全status</option><option value="generated">generated</option><option value="approved">approved</option></select>',
  '          <select id="monsterRepoStatus" aria-label="モンスターstatus"><option value="">全status</option><option value="generated">generated</option><option value="approved">approved</option></select>\n          <select id="monsterRepoSource" aria-label="開くモンスター素材版"><option value="approved">現在採用版</option><option value="working">作業版 generated</option></select>',
  "monster source select html",
);

replaceOnce(
  `          if (target) {\n            target.textContent = valid\n              ? \`編集中: \${item.name || item.id} [\${item.id}] / \${item.status || "unknown"}\`\n              : "Monster未選択";\n          }`,
  `          if (target) {\n            const sourceLabel = item?.source_kind === "working" ? "working/generated" : "current/approved";\n            const revisionLabel = Number.isInteger(item?.approved_revision)\n              ? \`r\${String(item.approved_revision).padStart(3, "0")}\`\n              : "revision ?";\n            target.textContent = valid\n              ? \`編集中: \${item.name || item.id} [\${item.id}] / \${sourceLabel} / \${revisionLabel}\`\n              : "Monster未選択";\n          }`,
  "monster edit target metadata",
);

replaceOnce(
  `            approved_path: typeof item.approved_path === "string" ? item.approved_path : "",\n            batch: typeof item.batch === "string" ? item.batch : "",`,
  `            approved_path: typeof item.approved_path === "string" ? item.approved_path : "",\n            approved_revision: Number.isInteger(item.approved_revision) ? item.approved_revision : null,\n            approved_revision_path: typeof item.approved_revision_path === "string" ? item.approved_revision_path : "",\n            source_kind: item.source_kind === "working" ? "working" : "approved",\n            batch: typeof item.batch === "string" ? item.batch : "",`,
  "monster metadata snapshot revision fields",
);

replaceOnce(
  `        }).catch(error => console.warn("Current cell sync is unavailable.", error));\n      })();\n\n\n        // Repository monster asset browser. Keeps local folder assets separate and reads`,
  `        }).catch(error => console.warn("Current cell sync is unavailable.", error));\n\n        // Repository monster asset browser. Keeps local folder assets separate and reads`,
  "move monster browser into image editor scope",
);

replaceOnce(
  `        function monsterReviewItems() {\n          return monsterRepoState.items.filter(item => item && item.status === "generated");\n        }`,
  `        function monsterReviewItems() {\n          return monsterRepoState.items.filter(item => item && item.id);\n        }`,
  "review all manifest monsters",
);

replaceOnce(
  `        function monsterRepoPath(item) {\n          const raw = String(item?.approved_path || item?.path || "").replace(/^\\.?\\//, "");\n          return raw ? \`./\${raw}\` : "";\n        }`,
  `        function monsterRepoSourceMode() {\n          return document.getElementById("monsterRepoSource")?.value === "working" ? "working" : "approved";\n        }\n\n        function monsterRepoPath(item, source = monsterRepoSourceMode()) {\n          const selected = source === "working" ? item?.path : (item?.approved_path || item?.path);\n          const raw = String(selected || "").replace(/^\\.?\\//, "");\n          return raw ? \`./\${raw}\` : "";\n        }\n\n        function monsterRepoSourceLabel(item, source = monsterRepoSourceMode()) {\n          if (source === "working") return "working/generated";\n          const revision = Number.isInteger(item?.approved_revision)\n            ? \`r\${String(item.approved_revision).padStart(3, "0")}\`\n            : "revision ?";\n          return \`current/approved · \${revision}\`;\n        }`,
  "monster source path helpers",
);

replaceOnce(
  `        async function loadMonsterRepoAsset(item) {\n          if (item?.status === "generated" && item.id) {\n            monsterReviewState.currentId = item.id;\n            saveMonsterReviewState();\n            updateMonsterReviewUi();\n          }\n          const url = monsterRepoPath(item);`,
  `        async function loadMonsterRepoAsset(item, options = {}) {\n          const source = options.source === "working" ? "working" : "approved";\n          if (item?.id) {\n            monsterReviewState.currentId = item.id;\n            saveMonsterReviewState();\n            updateMonsterReviewUi();\n          }\n          const url = monsterRepoPath(item, source);`,
  "load monster source mode",
);

replaceOnce(
  `          await loadImageSource(file, { monsterAsset: item });`,
  `          await loadImageSource(file, { monsterAsset: { ...item, source_kind: source } });`,
  "preserve loaded monster source kind",
);

replaceOnce(
  '          setMonsterRepoStatus(`${item.name || item.id} をimage modeへ読み込みました`, "ok");',
  '          setMonsterRepoStatus(`${item.name || item.id} (${monsterRepoSourceLabel(item, source)}) をimage modeへ読み込みました`, "ok");',
  "loaded monster source status",
);

replaceOnce(
  `          const items = filteredMonsterRepoItems();\n          for (const item of items) {`,
  `          const items = filteredMonsterRepoItems();\n          const source = monsterRepoSourceMode();\n          for (const item of items) {`,
  "render selected source mode",
);

replaceOnce(
  '            button.title = `${item.name || item.id}\\n${item.family || ""} / ${item.status || ""}\\n${(item.tags || []).join(", ")}`;',
  '            button.title = `${item.name || item.id}\\n${item.family || ""} / ${item.status || ""}\\n${monsterRepoSourceLabel(item, source)}\\n${(item.tags || []).join(", ")}`;',
  "monster card source title",
);

replaceOnce(
  '            img.src = monsterRepoPath(item);',
  '            img.src = monsterRepoPath(item, source);',
  "monster card source image",
);

replaceOnce(
  '            meta.textContent = [item.family, item.status].filter(Boolean).join(" · ");',
  '            meta.textContent = [item.family, item.status, monsterRepoSourceLabel(item, source)].filter(Boolean).join(" · ");',
  "monster card source metadata",
);

replaceOnce(
  `            button.addEventListener("click", async () => {\n              try { await loadMonsterRepoAsset(item); }`,
  `            button.addEventListener("click", async () => {\n              try { await loadMonsterRepoAsset(item, { source }); }`,
  "monster card source click",
);

replaceOnce(
  `        for (const id of ["monsterRepoSearch", "monsterRepoFamily", "monsterRepoStatus"]) {`,
  `        for (const id of ["monsterRepoSearch", "monsterRepoFamily", "monsterRepoStatus", "monsterRepoSource"]) {`,
  "monster source render listener",
);

replaceOnce(
  `        loadMonsterRepoManifest();\n\n      </script>`,
  `        loadMonsterRepoManifest();\n      })();\n\n      </script>`,
  "close editor scope after monster browser",
);

writeFileSync(path, text, "utf8");
console.log("monster browser source/revision UX patch applied");
