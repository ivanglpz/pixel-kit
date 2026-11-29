import { Types, type ClientSession } from "mongoose";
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
import {
  VariableCollectionModel,
  type VariableCollectionDocument,
} from "./schemas/variableCollections";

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

type StoredCollection = Omit<
  VariableCollectionDocument,
  "createdAt" | "updatedAt"
>;

function toVariableCollection(
  stored: StoredCollection,
): VariableCollection | null {
  const parsed = parseVariableCollection({
    id: stored.collectionId,
    organizationId: stored.organizationId.toString(),
    name: stored.name,
    modes: stored.modes,
    defaultModeId: stored.defaultModeId,
    variables: stored.variables,
    rev: stored.rev,
  });
  return parsed.kind === "ok" ? parsed.collection : null;
}

function toStoredFields(collection: VariableCollection) {
  return {
    name: collection.name,
    modes: collection.modes.map((mode) => ({ id: mode.id, name: mode.name })),
    defaultModeId: collection.defaultModeId,
    variables: [...collection.variables],
    rev: collection.rev,
  };
}

export async function listOrganizationVariables(
  organizationId: string,
): Promise<readonly VariableCollection[]> {
  const stored = await VariableCollectionModel.find({
    organizationId: new Types.ObjectId(organizationId),
  })
    .sort({ _id: 1 })
    .lean<StoredCollection[]>();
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

async function findTargetCollection(
  organizationId: string,
  collectionId: string | null,
): Promise<StoredCollection | null> {
  return VariableCollectionModel.findOne({
    organizationId: new Types.ObjectId(organizationId),
    ...(collectionId === null ? {} : { collectionId }),
  })
    .sort({ _id: 1 })
    .lean<StoredCollection>();
}

async function createCollection(
  organizationId: string,
  ops: readonly VariableOp[],
  now: string,
): Promise<VariableChangeOutcome> {
  const empty = createDefaultCollection({
    collectionId: createId(),
    organizationId,
    modeIds: [createId(), createId()],
  });
  const applied = applyVariableOps(empty, ops, now);
  if (applied.kind === "rejected") return applied;
  await VariableCollectionModel.create({
    collectionId: applied.collection.id,
    organizationId: new Types.ObjectId(organizationId),
    ...toStoredFields(applied.collection),
  });
  return { kind: "applied", collection: applied.collection };
}

async function attemptChange(
  organizationId: string,
  collectionId: string | null,
  ops: readonly VariableOp[],
  attemptsLeft: number,
): Promise<VariableChangeOutcome> {
  if (attemptsLeft === 0) return { kind: "conflict" };
  const now = new Date().toISOString();
  const stored = await findTargetCollection(organizationId, collectionId);
  if (stored === null) {
    return collectionId === null
      ? createCollection(organizationId, ops, now)
      : { kind: "not-found" };
  }
  const current = toVariableCollection(stored);
  if (current === null) return { kind: "not-found" };
  const applied = applyVariableOps(current, ops, now);
  if (applied.kind === "rejected") return applied;
  if (applied.collection === current) {
    return { kind: "applied", collection: current };
  }

  const written = await VariableCollectionModel.updateOne(
    {
      organizationId: new Types.ObjectId(organizationId),
      collectionId: current.id,
      rev: current.rev,
    },
    { $set: toStoredFields(applied.collection) },
  );
  return written.matchedCount === 1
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

export async function deleteOrganizationVariables(
  organizationId: Types.ObjectId,
  session: ClientSession,
): Promise<void> {
  await VariableCollectionModel.deleteMany({ organizationId }, { session });
}
