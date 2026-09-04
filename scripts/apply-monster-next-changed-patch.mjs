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
  '<div class="row" style="margin-top:8px"><span class="pill">Review queue</span><button id="monsterReviewPrev" type="button">← 前</button><span id="monsterReviewProgress" class="mono small">0 / 0</span><button id="monsterReviewNext" type="button">次 →</button><button id="monsterReviewNextUnreviewed" type="button">次の未判定</button></div>',
  '<div class="row" style="margin-top:8px"><span class="pill">Review queue</span><button id="monsterReviewPrev" type="button">← 前</button><span id="monsterReviewProgress" class="mono small">0 / 0</span><button id="monsterReviewNext" type="button">次 →</button><button id="monsterReviewNextUnreviewed" type="button">次の未判定</button><button id="monsterReviewNextChanged" type="button">次の変更あり</button></div>',
  "next changed review button",
);

replaceOnce(
  '          for (const id of ["monsterReviewPrev", "monsterReviewNext", "monsterReviewNextUnreviewed", "monsterReviewCandidate", "monsterReviewNeedsEdit", "monsterReviewHold", "monsterReviewClear", "monsterReviewExport"]) {',
  '          for (const id of ["monsterReviewPrev", "monsterReviewNext", "monsterReviewNextUnreviewed", "monsterReviewNextChanged", "monsterReviewCandidate", "monsterReviewNeedsEdit", "monsterReviewHold", "monsterReviewClear", "monsterReviewExport"]) {',
  "review control enable state",
);

replaceOnce(
  '        async function importMonsterReviewPlan(file) {',
  `        async function openNextChangedMonster() {\n          const items = monsterReviewItems();\n          if (!items.length) return;\n          const current = monsterReviewCurrentItem();\n          const start = Math.max(0, items.findIndex(item => current && item.id === current.id));\n          let target = null;\n          for (let step = 1; step <= items.length; step++) {\n            const item = items[(start + step) % items.length];\n            if (monsterRepoDiffState(item) === "changed") {\n              target = item;\n              break;\n            }\n          }\n          if (!target) {\n            imageStatus(monsterRepoState.diffLoading ? "working差分を確認中です。" : "変更ありのworking素材はありません。");\n            return;\n          }\n          monsterReviewState.currentId = target.id;\n          const sourceSelect = document.getElementById("monsterRepoSource");\n          if (sourceSelect) sourceSelect.value = "working";\n          saveMonsterReviewState();\n          updateMonsterReviewUi();\n          renderMonsterRepoAssets();\n          try {\n            await loadMonsterRepoAsset(target, { source: "working" });\n          } catch (error) {\n            setMonsterRepoStatus(error?.message || String(error), "error");\n          }\n        }\n\n        async function importMonsterReviewPlan(file) {`,
  "next changed review navigation",
);

replaceOnce(
  '        document.getElementById("monsterReviewNextUnreviewed")?.addEventListener("click", openNextUnreviewedMonster);',
  '        document.getElementById("monsterReviewNextUnreviewed")?.addEventListener("click", openNextUnreviewedMonster);\n        document.getElementById("monsterReviewNextChanged")?.addEventListener("click", openNextChangedMonster);',
  "next changed review listener",
);

writeFileSync(path, text, "utf8");
console.log("monster next-changed review navigation patch applied");
