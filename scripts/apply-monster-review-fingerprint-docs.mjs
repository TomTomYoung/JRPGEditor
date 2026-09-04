import { readFileSync, writeFileSync } from "node:fs";

function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0) throw new Error(`patch anchor missing: ${label}`);
  if (text.indexOf(before, first + before.length) >= 0) throw new Error(`patch anchor is not unique: ${label}`);
  return text.slice(0, first) + after + text.slice(first + before.length);
}

{
  const path = "doc/HANDOFF.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(text,
    `editor: approved / working / large640 3ソース切替\n  ↓\nCI成功   ← 現在ここ`,
    `editor: approved / working / large640 3ソース切替\n  ↓\nreview decisionをworking画像fingerprintへ紐付け\n  ↓\n画像変更時は旧判定を未判定扱い + 履歴保持\n  ↓\nCI成功   ← 現在ここ`,
    "pipeline fingerprint state");
  text = replaceOnce(text,
    `- \`次の変更あり\` はsource selectをworkingへ切り替えて対象を開く`,
    `- \`次の変更あり\` はsource selectをworkingへ切り替えて対象を開く\n- review localStorageはv2で \`working_fingerprint\` を保存\n- v1 review stateは初回fingerprint取得時に現行working fingerprintを補完して移行\n- decision fingerprintと現行working fingerprintが不一致ならcandidate/needs-edit/holdをUI上は未判定扱い\n- stale判定は削除せず保持し、再レビュー時にhistoryへ退避\n- review JSON exportはv2。importはv1/v2両対応`,
    "fingerprint editor bullets");
  text = replaceOnce(text,
    `### 5.1 残っているreview state課題\n\nReview queueのlocalStorage decisionは現在monster ID単位。\n\nそのため、同じIDのworking PNGを後から差し替えた場合、古い \`candidate\` / \`hold\` がUI上残る可能性がある。\n\n次のTrack B優先候補は、review decisionへworking画像fingerprintを保存し、画像内容が変わったら旧判定を自動で未判定扱いにすること。\n\nこの変更でもreview履歴そのものは削除せず、approval/revisionとは分離する。`,
    `### 5.1 review state fingerprint対応済み\n\nReview queueのlocalStorage decisionはmonster IDだけでなくworking画像fingerprintへ紐づく。\n\n- storage schemaはv2\n- v1 stateは現行working fingerprintを初回補完して互換移行\n- working画像が変わりfingerprint不一致になった旧判定は削除せずstaleとして保持\n- stale判定はcandidate/needs-edit/hold件数に含めず、UI上は未判定\n- 再レビュー時には旧stale recordをhistoryへ退避\n- approval/revisionとは引き続き独立\n\n実装commit: \`135916b311e9e16bc1c3bc602599041994890c35\`。`,
    "replace stale review issue");
  text = replaceOnce(text,
    `81c69f5e3e9ddf991b56f451ba4b4aac88f3851b  editor 640 source integration`,
    `81c69f5e3e9ddf991b56f451ba4b4aac88f3851b  editor 640 source integration\n135916b311e9e16bc1c3bc602599041994890c35  review fingerprint binding`,
    "major fingerprint commit");
  text = replaceOnce(text,
    `  test/monster-diff-filter.test.mjs \\\n  test/monster-large-assets.test.mjs`,
    `  test/monster-diff-filter.test.mjs \\\n  test/monster-large-assets.test.mjs \\\n  test/monster-review-fingerprint.test.mjs`,
    "fingerprint test list");
  text = replaceOnce(text,
    `1. Review queueの判定をworking画像fingerprintへ紐づけ、画像変更後の古いcandidate/holdを未判定扱いにする\n2. 実際に修正指示が来た個体だけr002以降へ進める\n3. r002+採用後は \`node scripts/build-monster-640.mjs\` で640版も再生成\n4. 派生版を同時利用したい場合は新IDを追加\n5. roster追加が必要になった時だけbatch/manifestを拡張`,
    `1. revision approveと640派生再生成の連携を整理し、r002+採用時のlarge更新忘れをさらに減らす\n2. 実際に修正指示が来た個体だけr002以降へ進める\n3. r002+採用後は \`node scripts/build-monster-640.mjs\` で640版も再生成\n4. 派生版を同時利用したい場合は新IDを追加\n5. roster追加が必要になった時だけbatch/manifestを拡張`,
    "next work after fingerprint");
  text = replaceOnce(text,
    `採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigation / 640派生生成 / 640 source browsingの基盤は完成済み。これを作り直さない。`,
    `採用 / revision / rollback / CI / source切替 / CLI差分抽出 / editor差分表示 / changed-only navigation / 640派生生成 / 640 source browsing / review fingerprint失効判定の基盤は完成済み。これを作り直さない。`,
    "completion statement");
  writeFileSync(path, text, "utf8");
}

{
  const path = "doc/progress.md";
  let text = readFileSync(path, "utf8");
  text = replaceOnce(text,
    `- Review queueの \`次の変更あり\` でchanged workingへ直接移動\n- \`次の変更あり\` は対象をworking sourceで開く`,
    `- Review queueの \`次の変更あり\` でchanged workingへ直接移動\n- \`次の変更あり\` は対象をworking sourceで開く\n- review decisionをworking画像fingerprintへ紐付け\n- working画像変更後の旧判定はstaleとして保持しつつ未判定扱い\n- v1 localStorage review stateをv2へ互換移行\n- 再レビュー時に旧stale recordをhistoryへ保存`,
    "progress fingerprint bullets");
  text = replaceOnce(text,
    `test/monster-diff-filter.test.mjs`,
    `test/monster-diff-filter.test.mjs\ntest/monster-review-fingerprint.test.mjs`,
    "progress fingerprint test");
  text = replaceOnce(text,
    `1. Review queueの判定をworking画像内容のfingerprintへ紐づけ、画像変更後の古いcandidate/holdを未判定扱いにする\n2. 実際に修正指示が来た個体だけr002へ進める`,
    `1. revision approveと640派生再生成の連携を整理する\n2. 実際に修正指示が来た個体だけr002へ進める`,
    "progress next work");
  text = replaceOnce(text,
    `採用/revision/rollback/CI/source切替/CLI差分抽出/editor差分表示/changed-only navigationの基盤は完成済み。`,
    `採用/revision/rollback/CI/source切替/CLI差分抽出/editor差分表示/changed-only navigation/640派生/review fingerprint失効判定の基盤は完成済み。`,
    "progress completion");
  writeFileSync(path, text, "utf8");
}

console.log("monster review fingerprint docs patched");
