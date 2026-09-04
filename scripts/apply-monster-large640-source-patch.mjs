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
  '<select id="monsterRepoSource" aria-label="開くモンスター素材版"><option value="approved">現在採用版</option><option value="working">作業版 generated</option></select>',
  '<select id="monsterRepoSource" aria-label="開くモンスター素材版"><option value="approved">現在採用版</option><option value="working">作業版 generated</option><option value="large640">640版</option></select>',
  "640 source option",
);

replaceOnce(
  `        function monsterRepoSourceMode() {\n          return document.getElementById("monsterRepoSource")?.value === "working" ? "working" : "approved";\n        }`,
  `        function monsterRepoSourceMode() {\n          const value = document.getElementById("monsterRepoSource")?.value;\n          if (value === "working") return "working";\n          if (value === "large640") return "large640";\n          return "approved";\n        }`,
  "three-way source mode",
);

replaceOnce(
  `        function monsterRepoPath(item, source = monsterRepoSourceMode()) {\n          const selected = source === "working" ? item?.path : (item?.approved_path || item?.path);\n          const raw = String(selected || "").replace(/^\\.?\\//, "");\n          return raw ? \`./\${raw}\` : "";\n        }`,
  `        function monsterRepoPath(item, source = monsterRepoSourceMode()) {\n          const selected = source === "working"\n            ? item?.path\n            : source === "large640"\n              ? \`assets/monsters/large/640/\${item?.id}.png\`\n              : (item?.approved_path || item?.path);\n          const raw = String(selected || "").replace(/^\\.?\\//, "");\n          return raw ? \`./\${raw}\` : "";\n        }`,
  "640 source path",
);

replaceOnce(
  `        function monsterRepoSourceLabel(item, source = monsterRepoSourceMode()) {\n          if (source === "working") return "working/generated";\n          const revision = Number.isInteger(item?.approved_revision)\n            ? \`r\${String(item.approved_revision).padStart(3, "0")}\`\n            : "revision ?";\n          return \`current/approved · \${revision}\`;\n        }`,
  `        function monsterRepoSourceLabel(item, source = monsterRepoSourceMode()) {\n          if (source === "working") return "working/generated";\n          const revision = Number.isInteger(item?.approved_revision)\n            ? \`r\${String(item.approved_revision).padStart(3, "0")}\`\n            : "revision ?";\n          if (source === "large640") return \`large/640 · from approved \${revision}\`;\n          return \`current/approved · \${revision}\`;\n        }`,
  "640 source label",
);

replaceOnce(
  '            const sourceLabel = item?.source_kind === "working" ? "working/generated" : "current/approved";',
  '            const sourceLabel = item?.source_kind === "working" ? "working/generated" : item?.source_kind === "large640" ? "large/640 derivative" : "current/approved";',
  "editing source label",
);

replaceOnce(
  '            source_kind: item.source_kind === "working" ? "working" : "approved",',
  '            source_kind: item.source_kind === "working" ? "working" : item.source_kind === "large640" ? "large640" : "approved",',
  "identity snapshot 640 provenance",
);

replaceOnce(
  '          const source = options.source === "working" ? "working" : "approved";',
  '          const source = options.source === "working" ? "working" : options.source === "large640" ? "large640" : "approved";',
  "load 640 source",
);

writeFileSync(path, text, "utf8");
console.log("monster 640 browser source patch applied");
