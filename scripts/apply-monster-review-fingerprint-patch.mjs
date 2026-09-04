import { readFileSync, writeFileSync } from "node:fs";

const path = "editor.html";
let text = readFileSync(path, "utf8");

function replaceOnce(before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`patch anchor missing: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`patch anchor is not unique: ${label}`);
  text = text.slice(0, first) + after + text.slice(first + before.length);
}

function replaceExactCount(before, after, expected, label) {
  const parts = text.split(before);
  const count = parts.length - 1;
  if (count !== expected) throw new Error(`${label}: expected ${expected} anchors, found ${count}`);
  text = parts.join(after);
}

replaceOnce(
  'const monsterRepoState = { items: [], manifest: null, loaded: false, loading: false, diffLoading: false, diffById: new Map() };',
  'const monsterRepoState = { items: [], manifest: null, loaded: false, loading: false, diffLoading: false, diffById: new Map(), workingFingerprintById: new Map() };',
  'working fingerprint state',
);

replaceOnce(
  'if (parsed && parsed.version === 1 && parsed.decisions && typeof parsed.decisions === "object") {',
  'if (parsed && (parsed.version === 1 || parsed.version === 2) && parsed.decisions && typeof parsed.decisions === "object") {',
  'review storage v1/v2 load',
);

replaceOnce(
  `localStorage.setItem(MONSTER_REVIEW_STORAGE_KEY, JSON.stringify({\n              version: 1,\n              currentId: monsterReviewState.currentId,\n              decisions: monsterReviewState.decisions,\n            }));`,
  `localStorage.setItem(MONSTER_REVIEW_STORAGE_KEY, JSON.stringify({\n              version: 2,\n              currentId: monsterReviewState.currentId,\n              decisions: monsterReviewState.decisions,\n            }));`,
  'review storage v2 save',
);

replaceOnce(
  `        function monsterReviewItems() {\n          return monsterRepoState.items.filter(item => item && item.id);\n        }`,
  `        function monsterWorkingFingerprint(itemOrId) {\n          const id = typeof itemOrId === "string" ? itemOrId : itemOrId?.id;\n          return id ? (monsterRepoState.workingFingerprintById.get(id) || null) : null;\n        }\n\n        function monsterReviewRecordState(item) {\n          const record = item?.id ? monsterReviewState.decisions[item.id] : null;\n          if (!record) return { active: null, stale: null, fingerprint: monsterWorkingFingerprint(item) };\n          const fingerprint = monsterWorkingFingerprint(item);\n          if (!fingerprint || !record.working_fingerprint || record.working_fingerprint === fingerprint) {\n            return { active: record, stale: null, fingerprint };\n          }\n          return { active: null, stale: record, fingerprint };\n        }\n\n        function backfillMonsterReviewFingerprint(item) {\n          const record = item?.id ? monsterReviewState.decisions[item.id] : null;\n          const fingerprint = monsterWorkingFingerprint(item);\n          if (!record || record.working_fingerprint || !fingerprint) return false;\n          record.working_fingerprint = fingerprint;\n          record.fingerprint_backfilled_at = new Date().toISOString();\n          return true;\n        }\n\n        function monsterReviewItems() {\n          return monsterRepoState.items.filter(item => item && item.id);\n        }`,
  'review fingerprint helpers',
);

replaceExactCount(
  'const decision = monsterReviewState.decisions[item.id]?.decision;',
  'const decision = monsterReviewRecordState(item).active?.decision;',
  2,
  'effective review decision reads',
);

replaceOnce(
  `          const review = item ? monsterReviewState.decisions[item.id] : null;\n          if (current) current.textContent = item ? \`\${item.name || item.id} [\${item.id}] — \${review?.decision || "未判定"}\` : "レビュー対象なし";\n          if (note) note.value = review?.note || "";`,
  `          const reviewState = item ? monsterReviewRecordState(item) : { active: null, stale: null, fingerprint: null };\n          const review = reviewState.active;\n          const staleSuffix = reviewState.stale ? \` — 旧判定 \${reviewState.stale.decision || "?"}（working画像変更で無効）\` : "";\n          if (current) current.textContent = item ? \`\${item.name || item.id} [\${item.id}] — \${review?.decision || "未判定"}\${staleSuffix}\` : "レビュー対象なし";\n          if (note) note.value = review?.note || "";`,
  'stale review UI',
);

replaceOnce(
  'if (!payload || payload.format !== "dq1editor-monster-review" || payload.version !== 1 || !Array.isArray(payload.decisions)) {',
  'if (!payload || payload.format !== "dq1editor-monster-review" || (payload.version !== 1 && payload.version !== 2) || !Array.isArray(payload.decisions)) {',
  'review import v1/v2',
);

replaceOnce(
  `            nextDecisions[row.id] = {\n              decision: row.decision,\n              note: typeof row.note === "string" ? row.note : "",\n              updated_at: new Date().toISOString(),\n            };`,
  `            nextDecisions[row.id] = {\n              decision: row.decision,\n              note: typeof row.note === "string" ? row.note : "",\n              working_fingerprint: typeof row.working_fingerprint === "string" && row.working_fingerprint ? row.working_fingerprint : monsterWorkingFingerprint(row.id),\n              updated_at: typeof row.updated_at === "string" ? row.updated_at : new Date().toISOString(),\n            };`,
  'review import fingerprint',
);

replaceOnce(
  `          if (!decision) delete monsterReviewState.decisions[item.id];\n          else monsterReviewState.decisions[item.id] = {\n            decision,\n            note,\n            updated_at: new Date().toISOString(),\n          };`,
  `          if (!decision) delete monsterReviewState.decisions[item.id];\n          else {\n            const previousState = monsterReviewRecordState(item);\n            const history = Array.isArray(previousState.stale?.history) ? previousState.stale.history.slice() : [];\n            if (previousState.stale) {\n              const { history: ignoredHistory, ...previousRecord } = previousState.stale;\n              history.push({ ...previousRecord, superseded_at: new Date().toISOString() });\n            }\n            monsterReviewState.decisions[item.id] = {\n              decision,\n              note,\n              working_fingerprint: monsterWorkingFingerprint(item),\n              updated_at: new Date().toISOString(),\n              ...(history.length ? { history } : {}),\n            };\n          }`,
  'review decision fingerprint',
);

replaceOnce(
  `            version: 1,\n            exported_at: new Date().toISOString(),`,
  `            version: 2,\n            exported_at: new Date().toISOString(),`,
  'review export v2',
);

replaceOnce(
  `              decision: monsterReviewState.decisions[item.id]?.decision || "unreviewed",\n              note: monsterReviewState.decisions[item.id]?.note || "",`,
  `              decision: monsterReviewRecordState(item).active?.decision || "unreviewed",\n              note: monsterReviewRecordState(item).active?.note || "",\n              working_fingerprint: monsterWorkingFingerprint(item),\n              stale_previous: monsterReviewRecordState(item).stale ? {\n                decision: monsterReviewRecordState(item).stale.decision || null,\n                note: monsterReviewRecordState(item).stale.note || "",\n                working_fingerprint: monsterReviewRecordState(item).stale.working_fingerprint || null,\n                updated_at: monsterReviewRecordState(item).stale.updated_at || null,\n              } : null,`,
  'review export effective fingerprint',
);

replaceOnce(
  `        async function compareMonsterRepoSources(item) {\n          const workingUrl = monsterRepoPath(item, "working");\n          const approvedUrl = monsterRepoPath(item, "approved");`,
  `        async function monsterRepoFingerprintBytes(bytes) {\n          if (globalThis.crypto?.subtle) {\n            const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);\n            return \`sha256:\${Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("")}\`;\n          }\n          let hash = 0x811c9dc5;\n          for (const value of bytes) { hash ^= value; hash = Math.imul(hash, 0x01000193) >>> 0; }\n          return \`fnv1a32:\${bytes.byteLength}:\${hash.toString(16).padStart(8, "0")}\`;\n        }\n\n        async function compareMonsterRepoSources(item) {\n          const workingUrl = monsterRepoPath(item, "working");\n          const approvedUrl = monsterRepoPath(item, "approved");`,
  'fingerprint function',
);

replaceOnce(
  `          const [workingBuffer, approvedBuffer] = await Promise.all([\n            workingResponse.arrayBuffer(),\n            approvedResponse.arrayBuffer(),\n          ]);\n          return monsterRepoBytesEqual(new Uint8Array(workingBuffer), new Uint8Array(approvedBuffer)) ? "same" : "changed";`,
  `          const [workingBuffer, approvedBuffer] = await Promise.all([\n            workingResponse.arrayBuffer(),\n            approvedResponse.arrayBuffer(),\n          ]);\n          const workingBytes = new Uint8Array(workingBuffer);\n          monsterRepoState.workingFingerprintById.set(item.id, await monsterRepoFingerprintBytes(workingBytes));\n          return monsterRepoBytesEqual(workingBytes, new Uint8Array(approvedBuffer)) ? "same" : "changed";`,
  'capture working fingerprint',
);

replaceOnce(
  `          monsterRepoState.diffLoading = true;\n          monsterRepoState.diffById.clear();`,
  `          monsterRepoState.diffLoading = true;\n          monsterRepoState.diffById.clear();\n          monsterRepoState.workingFingerprintById.clear();`,
  'clear fingerprints on refresh',
);

replaceOnce(
  `          try {\n            const concurrency = 6;`,
  `          let reviewFingerprintMigrated = false;\n          try {\n            const concurrency = 6;`,
  'track fingerprint migration',
);

replaceOnce(
  `                try { monsterRepoState.diffById.set(item.id, await compareMonsterRepoSources(item)); }\n                catch (error) { console.warn(\`monster diff check failed: \${item.id}\`, error); monsterRepoState.diffById.set(item.id, "error"); }`,
  `                try {\n                  monsterRepoState.diffById.set(item.id, await compareMonsterRepoSources(item));\n                  if (backfillMonsterReviewFingerprint(item)) reviewFingerprintMigrated = true;\n                }\n                catch (error) { console.warn(\`monster diff check failed: \${item.id}\`, error); monsterRepoState.diffById.set(item.id, "error"); }`,
  'backfill legacy fingerprints',
);

replaceOnce(
  `          } finally {\n            monsterRepoState.diffLoading = false;\n            renderMonsterRepoAssets();`,
  `          } finally {\n            if (reviewFingerprintMigrated) saveMonsterReviewState();\n            monsterRepoState.diffLoading = false;\n            renderMonsterRepoAssets();\n            updateMonsterReviewUi();`,
  'persist migrated fingerprints',
);

writeFileSync(path, text, "utf8");
console.log("monster review fingerprint patch applied");
