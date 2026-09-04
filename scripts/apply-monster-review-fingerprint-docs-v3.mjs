import { readFileSync, writeFileSync } from "node:fs";
function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`patch anchor missing: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`patch anchor is not unique: ${label}`);
  return text.slice(0, first) + after + text.slice(first + before.length);
}
let handoff = readFileSync("doc/HANDOFF.md", "utf8");
handoff = replaceOnce(handoff, `editor: approved / working / large640 3ソース切替\n  ↓\nCI成功   ← 現在ここ`, `editor: approved / working / large640 3ソース切替\n  ↓\nreview decisionをworking画像fingerprintへ紐付け\n  ↓\n画像変更時は旧判定を未判定扱い + 履歴保持\n  ↓\nCI成功   ← 現在ここ`, "pipeline");
handoff = replaceOnce(handoff, `- \`次の変更あり\` はsource selectをworkingへ切り替えて対象を開く`, `- \`次の変更あり\` はsource selectをworkingへ切り替えて対象を開く\n- review localStorageはv2で \`working_fingerprint\` を保存\n- v1 review stateは初回fingerprint取得時に現行working fingerprintを補完して移行\n- fingerprint不一致の旧判定はUI上未判定、record自体はstaleとして保持\n- 再レビュー時にstale recordをhistoryへ退避\n- review JSON exportはv2、importはv1/v2両対応`, "editor bullets");
handoff = replaceOnce(handoff, `### 5.1 残っているreview state課題\n\nReview queueのlocalStorage decisionは現在monster ID単位。\n\nそのため、同じIDのworking PNGを後から差し替えた場合、古い \`candidate\` / \`hold\` がUI上残る可能性がある。\n\n次のTrack B優先候補は、review decisionへworking画像fingerprintを保存し、画像内容が変わったら旧判定を自動で未判定扱いにすること。\n\nこの変更でもreview履歴そのものは削除せず、approval/revisionとは分離する。`, `### 5.1 review state fingerprint対応済み\n\nReview queueのdecisionはmonster IDだけでなくworking画像fingerprintへ紐づく。\n\n- storage schemaはv2\n- v1 stateは現行working fingerprintを初回補完して互換移行\n- fingerprint不一致の旧判定は削除せずstaleとして保持\n- stale判定はcandidate/needs-edit/hold件数に含めずUI上は未判定\n- 再レビュー時は旧stale recordをhistoryへ退避\n- approval/revisionとは独立\n\n実装commit: \`135916b311e9e16bc1c3bc602599041994890c35\`。`, "section 5.1");
handoff = replaceOnce(handoff, `81c69f5e3e9ddf991b56f451ba4b4aac88f3851b  editor 640 source integration`, `81c69f5e3e9ddf991b56f451ba4b4aac88f3851b  editor 640 source integration\n135916b311e9e16bc1c3bc602599041994890c35  review fingerprint binding`, "commit list");
handoff = replaceOnce(handoff, `  test/monster-large-assets.test.mjs`, `  test/monster-large-assets.test.mjs \\\n  test/monster-review-fingerprint.test.mjs`, "handoff test list");
handoff = replaceOnce(handoff, `1. Review queueの判定をworking画像fingerprintへ紐づけ、画像変更後の古いcandidate/holdを未判定扱いにする\n2. 実際に修正指示が来た個体だけr002以降へ進める`, `1. revision approveと640派生再生成の連携を整理し、r002+採用時のlarge更新忘れをさらに減らす\n2. 実際に修正指示が来た個体だけr002以降へ進める`, "next work");
handoff = replaceOnce(handoff, `採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigation / 640派生生成 / 640 source browsingの基盤は完成済み。これを作り直さない。`, `採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigation / 640派生生成 / 640 source browsing / review fingerprint失効判定の基盤は完成済み。これを作り直さない。`, "completion");
writeFileSync("doc/HANDOFF.md", handoff, "utf8");

let progress = readFileSync("doc/progress.md", "utf8");
progress = replaceOnce(progress, `- Review queueの \`次の変更あり\` でchanged workingへ直接移動\n- 640版を開いてもreview/approval/revisionは自動変更しない`, `- Review queueの \`次の変更あり\` でchanged workingへ直接移動\n- review decisionをworking画像fingerprintへ紐付け\n- working画像変更後の旧判定はstaleとして保持しつつ未判定扱い\n- v1 localStorage review stateをv2へ互換移行\n- 再レビュー時に旧stale recordをhistoryへ保存\n- 640版を開いてもreview/approval/revisionは自動変更しない`, "progress bullets");
progress = replaceOnce(progress, `test/monster-browser-source.test.mjs\ntest/monster-diff-filter.test.mjs\ntest/monster-large-assets.test.mjs`, `test/monster-browser-source.test.mjs\ntest/monster-diff-filter.test.mjs\ntest/monster-large-assets.test.mjs\ntest/monster-review-fingerprint.test.mjs`, "progress tests");
progress = replaceOnce(progress, `1. Review queueの判定をworking画像内容のfingerprintへ紐づけ、画像変更後の古いcandidate/holdを未判定扱いにする\n2. 実際に修正指示が来た個体だけr002へ進める`, `1. revision approveと640派生再生成の連携を整理する\n2. 実際に修正指示が来た個体だけr002へ進める`, "progress next");
progress = replaceOnce(progress, `採用/revision/rollback/CI/source切替/CLI差分抽出/editor差分表示/changed-only navigation/640派生生成/640 source browsingの基盤は完成済み。`, `採用/revision/rollback/CI/source切替/CLI差分抽出/editor差分表示/changed-only navigation/640派生生成/640 source browsing/review fingerprint失効判定の基盤は完成済み。`, "progress completion");
writeFileSync("doc/progress.md", progress, "utf8");
console.log("fingerprint docs patched v3");
