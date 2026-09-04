function assertMonsterId(id) {
  if (typeof id !== "string" || !/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(id)) {
    throw new Error(`invalid monster id: ${id}`);
  }
  return id;
}

export function formatMonsterRevision(revision) {
  if (!Number.isInteger(revision) || revision < 1 || revision > 999) {
    throw new Error(`invalid monster revision: ${revision}`);
  }
  return `r${String(revision).padStart(3, "0")}`;
}

export function monsterRevisionPath(id, revision) {
  assertMonsterId(id);
  return `assets/monsters/revisions/${formatMonsterRevision(revision)}/${id}.png`;
}

export function monsterApprovedPath(id) {
  assertMonsterId(id);
  return `assets/monsters/approved/${id}.png`;
}

export function planMonsterRevision(manifest, id) {
  if (!manifest || !Array.isArray(manifest.monsters)) {
    throw new Error("manifest.monsters must be an array");
  }
  assertMonsterId(id);
  const monster = manifest.monsters.find(item => item && item.id === id);
  if (!monster) throw new Error(`monster not found in manifest: ${id}`);
  if (monster.status !== "approved") {
    throw new Error(`monster is not currently approved: ${id}`);
  }
  if (typeof monster.path !== "string" || !monster.path) {
    throw new Error(`monster working path is missing: ${id}`);
  }
  if (!Number.isInteger(monster.approved_revision) || monster.approved_revision < 1) {
    throw new Error(`approved_revision is invalid: ${id}`);
  }

  const currentRevision = monster.approved_revision;
  const currentRevisionPath = monsterRevisionPath(id, currentRevision);
  if (monster.approved_revision_path !== currentRevisionPath) {
    throw new Error(`approved_revision_path does not match approved_revision: ${id}`);
  }
  const approvedPath = monsterApprovedPath(id);
  if (monster.approved_path !== approvedPath) {
    throw new Error(`approved_path is not canonical: ${id}`);
  }

  const nextRevision = currentRevision + 1;
  return {
    id,
    name: monster.name || id,
    status: monster.status,
    working_path: monster.path,
    approved_path: approvedPath,
    current_revision: currentRevision,
    current_revision_path: currentRevisionPath,
    next_revision: nextRevision,
    next_revision_label: formatMonsterRevision(nextRevision),
    next_revision_path: monsterRevisionPath(id, nextRevision),
  };
}

export function applyMonsterRevisionMetadata(manifest, id, revision) {
  const plan = planMonsterRevision(manifest, id);
  if (revision !== plan.next_revision) {
    throw new Error(
      `revision must advance exactly once for ${id}: expected ${plan.next_revision}, got ${revision}`,
    );
  }
  const next = structuredClone(manifest);
  const index = next.monsters.findIndex(item => item && item.id === id);
  next.monsters[index] = {
    ...next.monsters[index],
    status: "approved",
    approved_path: plan.approved_path,
    approved_revision: revision,
    approved_revision_path: plan.next_revision_path,
  };
  return next;
}

export function buildMonsterApprovalRecord({
  plan,
  approvedAt,
  note = "",
  sourceSha256 = null,
  previousApprovedSha256 = null,
}) {
  if (!plan || typeof plan.id !== "string") {
    throw new Error("revision plan is required");
  }
  if (typeof approvedAt !== "string" || !approvedAt) {
    throw new Error("approvedAt is required");
  }
  return {
    format: "dq1editor-monster-approval",
    version: 1,
    approved_at: approvedAt,
    approved_by: "user",
    scope: "single-monster-revision",
    id: plan.id,
    name: plan.name,
    from_revision: plan.current_revision,
    revision: plan.next_revision,
    working_path: plan.working_path,
    approved_path: plan.approved_path,
    revision_path: plan.next_revision_path,
    source_sha256: sourceSha256,
    previous_approved_sha256: previousApprovedSha256,
    note,
  };
}
