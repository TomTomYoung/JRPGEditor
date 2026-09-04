#!/usr/bin/env node

import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname } from "node:path";
import {
  applyMonsterRevisionMetadata,
  buildMonsterApprovalRecord,
  formatMonsterRevision,
  planMonsterRevision,
} from "../src/monster-revision.mjs";

const MANIFEST_PATH = "assets/monsters/manifest.json";

function usage() {
  console.log(`Usage:
  node scripts/monster-revision.mjs status [--changed-only]
  node scripts/monster-revision.mjs plan <id>
  node scripts/monster-revision.mjs approve <id> --user-approved [--note <text>]

status:
  Read-only. Checks every approved monster and reports whether its working/generated
  PNG differs from the current approved PNG. Use --changed-only to list only assets
  that have pending working changes.

plan:
  Read-only. Shows the current approved revision, the working/generated source,
  whether the working PNG differs from the current approved PNG, and the next
  revision path.

approve:
  Requires --user-approved. Refuses unchanged assets and refuses to overwrite an
  existing revision. Copies the working PNG to the next immutable revision and
  current approved path, advances manifest metadata by exactly one revision, and
  writes a machine-readable approval record.
`);
}

function parseArgs(argv) {
  const [command, maybeId, ...tail] = argv;
  const rest = command === "status" ? [maybeId, ...tail].filter(Boolean) : tail;
  const id = command === "status" ? null : maybeId;
  let userApproved = false;
  let changedOnly = false;
  let note = "";
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--user-approved") {
      userApproved = true;
      continue;
    }
    if (arg === "--changed-only") {
      changedOnly = true;
      continue;
    }
    if (arg === "--note") {
      if (i + 1 >= rest.length) throw new Error("--note requires text");
      note = rest[++i];
      continue;
    }
    throw new Error(`unknown argument: ${arg}`);
  }
  return { command, id, userApproved, changedOnly, note };
}

function loadManifest() {
  return JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
}

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function validatePlanFiles(plan) {
  for (const [label, path] of [
    ["working", plan.working_path],
    ["approved", plan.approved_path],
    ["current revision", plan.current_revision_path],
  ]) {
    if (!existsSync(path)) throw new Error(`${label} file does not exist: ${path}`);
  }
  const approvedHash = sha256(plan.approved_path);
  const revisionHash = sha256(plan.current_revision_path);
  if (approvedHash !== revisionHash) {
    throw new Error(
      `current approved PNG differs from ${formatMonsterRevision(plan.current_revision)} archive: ${plan.id}`,
    );
  }
  const workingHash = sha256(plan.working_path);
  return {
    working_sha256: workingHash,
    approved_sha256: approvedHash,
    changed: workingHash !== approvedHash,
  };
}

function approvalRecordPath(plan, approvedAt) {
  const day = approvedAt.slice(0, 10);
  return `assets/monsters/approvals/approval-${day}-${plan.id}-${plan.next_revision_label}.json`;
}

function writeJsonAtomic(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(temp, path);
}

function copyFileAtomic(source, destination) {
  mkdirSync(dirname(destination), { recursive: true });
  const temp = `${destination}.tmp`;
  copyFileSync(source, temp);
  renameSync(temp, destination);
}

function printPlan(plan, fileState) {
  console.log(
    JSON.stringify(
      {
        ...plan,
        ...fileState,
      },
      null,
      2,
    ),
  );
}

function statusMonsters(manifest, { changedOnly = false } = {}) {
  if (!manifest || !Array.isArray(manifest.monsters)) {
    throw new Error("manifest.monsters must be an array");
  }
  const rows = [];
  for (const monster of manifest.monsters) {
    if (!monster || monster.status !== "approved") continue;
    const plan = planMonsterRevision(manifest, monster.id);
    const state = validatePlanFiles(plan);
    rows.push({
      id: plan.id,
      name: plan.name,
      current_revision: plan.current_revision,
      next_revision: plan.next_revision,
      working_path: plan.working_path,
      approved_path: plan.approved_path,
      changed: state.changed,
      working_sha256: state.working_sha256,
      approved_sha256: state.approved_sha256,
    });
  }
  const changed = rows.filter(row => row.changed);
  const visible = changedOnly ? changed : rows;
  console.log(
    JSON.stringify(
      {
        total_approved: rows.length,
        changed_count: changed.length,
        unchanged_count: rows.length - changed.length,
        changed_only: changedOnly,
        monsters: visible,
      },
      null,
      2,
    ),
  );
}

function approveMonster({ manifest, plan, fileState, note }) {
  if (!fileState.changed) {
    throw new Error(`${plan.id}: working PNG is identical to the current approved PNG; revision not advanced`);
  }
  if (existsSync(plan.next_revision_path)) {
    throw new Error(`next revision already exists; refusing overwrite: ${plan.next_revision_path}`);
  }

  const approvedAt = new Date().toISOString();
  const recordPath = approvalRecordPath(plan, approvedAt);
  if (existsSync(recordPath)) {
    throw new Error(`approval record already exists; refusing overwrite: ${recordPath}`);
  }

  const nextManifest = applyMonsterRevisionMetadata(manifest, plan.id, plan.next_revision);
  const record = buildMonsterApprovalRecord({
    plan,
    approvedAt,
    note,
    sourceSha256: fileState.working_sha256,
    previousApprovedSha256: fileState.approved_sha256,
  });

  let revisionWritten = false;
  let approvedWritten = false;
  try {
    copyFileAtomic(plan.working_path, plan.next_revision_path);
    revisionWritten = true;
    copyFileAtomic(plan.working_path, plan.approved_path);
    approvedWritten = true;
    writeJsonAtomic(MANIFEST_PATH, nextManifest);
    writeJsonAtomic(recordPath, record);
  } catch (error) {
    if (revisionWritten && existsSync(plan.next_revision_path)) rmSync(plan.next_revision_path);
    if (approvedWritten) {
      copyFileAtomic(plan.current_revision_path, plan.approved_path);
    }
    throw error;
  }

  console.log(
    JSON.stringify(
      {
        approved: true,
        id: plan.id,
        revision: plan.next_revision,
        approved_path: plan.approved_path,
        revision_path: plan.next_revision_path,
        approval_record: recordPath,
      },
      null,
      2,
    ),
  );
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (args.command === "status") {
    const manifest = loadManifest();
    statusMonsters(manifest, { changedOnly: args.changedOnly });
  } else if (["plan", "approve"].includes(args.command) && args.id) {
    const manifest = loadManifest();
    const plan = planMonsterRevision(manifest, args.id);
    const fileState = validatePlanFiles(plan);
    if (args.command === "plan") {
      printPlan(plan, fileState);
    } else {
      if (!args.userApproved) {
        throw new Error("approve requires explicit --user-approved");
      }
      approveMonster({ manifest, plan, fileState, note: args.note });
    }
  } else {
    usage();
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error?.message || String(error));
  process.exitCode = 1;
}
