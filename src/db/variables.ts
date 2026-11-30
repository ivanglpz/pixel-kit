import { v4 as createId } from "uuid";
import {
  applyVariableOps,
  buildVariableIndex,
  createDefaultCollection,
  parseVariableCollection,
  type VariableCollection,
  type VariableIndex,
  type VariableOp,
  type VariableOpRejectReason,
} from "@/editor/variables";
import { getDatabase } from "./ports/database";
import type { VariableCollectionRecord } from "./ports/records";

const CHANGE_ATTEMPTS = 3;

export type VariableChangeOutcome =
  | { readonly kind: "applied"; readonly collection: VariableCollection }
  | {
      readonly kind: "rejected";
      readonly index: number;
      readonly reason: VariableOpRejectReason;
    }
  | { readonly kind: "not-found" }
  | { readonly kind: "conflict" };

function toVariableCollection(
  stored: VariableCollectionRecord,
): VariableCollection | null {
  const parsed = parseVariableCollection({
    id: stored.collectionId,
    organizationId: stored.organizationId,
    name: stored.name,
    modes: stored.modes,
    defaultModeId: stored.defaultModeId,
    variables: stored.variables,
    rev: stored.rev,
  });
  return parsed.kind === "ok" ? parsed.collection : null;
}

function toCollectionRecord(
  collection: VariableCollection,
): VariableCollectionRecord {
  return {
    collectionId: collection.id,
    organizationId: collection.organizationId,
    name: collection.name,
    modes: collection.modes,
    defaultModeId: collection.defaultModeId,
    variables: collection.variables,
    rev: collection.rev,
  };
}

export async function listOrganizationVariables(
  organizationId: string,
): Promise<readonly VariableCollection[]> {
  const db = await getDatabase();
  const stored = await db.variables.listByOrganization(organizationId);
  return stored.flatMap((item) => {
    const collection = toVariableCollection(item);
    return collection === null ? [] : [collection];
  });
}

export async function loadVariableIndex(
  organizationId: string,
): Promise<VariableIndex> {
  return buildVariableIndex(await listOrganizationVariables(organizationId));
}

async function ensureDefaultCollection(organizationId: string): Promise<void> {
  const empty = createDefaultCollection({
    collectionId: createId(),
    organizationId,
    modeIds: [createId(), createId()],
  });
  const db = await getDatabase();
  await db.variables.insertIfNameFree(toCollectionRecord(empty));
}

async function attemptChange(
  organizationId: string,
  collectionId: string | null,
  ops: readonly VariableOp[],
  attemptsLeft: number,
): Promise<VariableChangeOutcome> {
  if (attemptsLeft === 0) return { kind: "conflict" };
  const now = new Date().toISOString();
  const db = await getDatabase();
  const stored = await db.variables.findFirst(organizationId, collectionId);
  if (stored === null) {
    if (collectionId !== null) return { kind: "not-found" };
    await ensureDefaultCollection(organizationId);
    return attemptChange(organizationId, collectionId, ops, attemptsLeft - 1);
  }
  const current = toVariableCollection(stored);
  if (current === null) return { kind: "not-found" };
  const applied = applyVariableOps(current, ops, now);
  if (applied.kind === "rejected") return applied;
  if (applied.collection === current) {
    return { kind: "applied", collection: current };
  }

  const written = await db.variables.replaceAtRev(
    organizationId,
    current.id,
    current.rev,
    toCollectionRecord(applied.collection),
  );
  return written
    ? { kind: "applied", collection: applied.collection }
    : attemptChange(organizationId, collectionId, ops, attemptsLeft - 1);
}

export async function applyVariableChanges(
  organizationId: string,
  collectionId: string | null,
  ops: readonly VariableOp[],
): Promise<VariableChangeOutcome> {
  return attemptChange(organizationId, collectionId, ops, CHANGE_ATTEMPTS);
}
