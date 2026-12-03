import { MAX_VARIABLES_PER_COLLECTION } from "./parse";
import type {
  Variable,
  VariableCollection,
  VariableMode,
  VariableOp,
  VariableValue,
} from "./types";

export const DEFAULT_COLLECTION_NAME = "Tokens";
export const DEFAULT_MODE_NAMES = ["Light", "Dark"] as const;

export type VariableOpRejectReason =
  | "duplicate-id"
  | "duplicate-name"
  | "unknown-variable"
  | "unknown-mode"
  | "missing-mode-value"
  | "type-mismatch"
  | "too-many-variables";

export type VariableOpsResult =
  | { readonly kind: "ok"; readonly collection: VariableCollection }
  | {
      readonly kind: "rejected";
      readonly index: number;
      readonly reason: VariableOpRejectReason;
    };

type OpOutcome =
  | { readonly kind: "ok"; readonly collection: VariableCollection }
  | { readonly kind: "rejected"; readonly reason: VariableOpRejectReason };

export interface DefaultCollectionIds {
  readonly collectionId: string;
  readonly organizationId: string;
  readonly modeIds: readonly [string, string];
}

export function createDefaultCollection(
  ids: DefaultCollectionIds,
): VariableCollection {
  const [lightId, darkId] = ids.modeIds;
  const [lightName, darkName] = DEFAULT_MODE_NAMES;
  const light: VariableMode = { id: lightId, name: lightName };
  const dark: VariableMode = { id: darkId, name: darkName };
  const modes: readonly VariableMode[] = [light, dark];
  return {
    id: ids.collectionId,
    organizationId: ids.organizationId,
    name: DEFAULT_COLLECTION_NAME,
    modes,
    defaultModeId: light.id,
    variables: [],
    rev: 0,
  };
}

function findLive(
  collection: VariableCollection,
  variableId: string,
): Variable | null {
  return (
    collection.variables.find(
      (variable) => variable.id === variableId && variable.deletedAt === null,
    ) ?? null
  );
}

function isNameTaken(
  collection: VariableCollection,
  name: string,
  exceptId: string | null,
): boolean {
  return collection.variables.some(
    (variable) =>
      variable.deletedAt === null &&
      variable.id !== exceptId &&
      variable.name === name,
  );
}

function checkValues(
  collection: VariableCollection,
  variable: Pick<Variable, "type">,
  values: Readonly<Record<string, VariableValue>>,
): VariableOpRejectReason | null {
  const modeIds = Object.keys(values);
  if (
    !modeIds.every((modeId) =>
      collection.modes.some((mode) => mode.id === modeId),
    )
  ) {
    return "unknown-mode";
  }
  return Object.values(values).every((value) => value.kind === variable.type)
    ? null
    : "type-mismatch";
}

function replaceVariable(
  collection: VariableCollection,
  next: Variable,
): VariableCollection {
  return {
    ...collection,
    variables: collection.variables.map((variable) =>
      variable.id === next.id ? next : variable,
    ),
  };
}

function rejectWith(reason: VariableOpRejectReason): OpOutcome {
  return { kind: "rejected", reason };
}

function createVariable(
  collection: VariableCollection,
  variable: Variable,
): OpOutcome {
  if (collection.variables.some((candidate) => candidate.id === variable.id)) {
    return rejectWith("duplicate-id");
  }
  if (isNameTaken(collection, variable.name, null)) {
    return rejectWith("duplicate-name");
  }
  const live = collection.variables.filter(
    (candidate) => candidate.deletedAt === null,
  );
  if (live.length >= MAX_VARIABLES_PER_COLLECTION) {
    return rejectWith("too-many-variables");
  }
  const problem = checkValues(collection, variable, variable.values);
  if (problem !== null) return rejectWith(problem);
  if (
    !collection.modes.every((mode) => Object.hasOwn(variable.values, mode.id))
  ) {
    return rejectWith("missing-mode-value");
  }
  return {
    kind: "ok",
    collection: {
      ...collection,
      variables: [...collection.variables, { ...variable, deletedAt: null }],
    },
  };
}

function updateVariable(
  collection: VariableCollection,
  op: Extract<VariableOp, { kind: "updateVariable" }>,
): OpOutcome {
  const current = findLive(collection, op.variableId);
  if (current === null) return rejectWith("unknown-variable");
  if (op.name !== null && isNameTaken(collection, op.name, current.id)) {
    return rejectWith("duplicate-name");
  }
  const problem =
    op.values === null ? null : checkValues(collection, current, op.values);
  if (problem !== null) return rejectWith(problem);
  return {
    kind: "ok",
    collection: replaceVariable(collection, {
      ...current,
      name: op.name ?? current.name,
      values:
        op.values === null
          ? current.values
          : { ...current.values, ...op.values },
    }),
  };
}

function deleteVariable(
  collection: VariableCollection,
  variableId: string,
  now: string,
): OpOutcome {
  const current = findLive(collection, variableId);
  if (current === null) return rejectWith("unknown-variable");
  return {
    kind: "ok",
    collection: replaceVariable(collection, { ...current, deletedAt: now }),
  };
}

function renameMode(
  collection: VariableCollection,
  modeId: string,
  name: string,
): OpOutcome {
  if (!collection.modes.some((mode) => mode.id === modeId)) {
    return rejectWith("unknown-mode");
  }
  return {
    kind: "ok",
    collection: {
      ...collection,
      modes: collection.modes.map((mode) =>
        mode.id === modeId ? { ...mode, name } : mode,
      ),
    },
  };
}

function applyVariableOp(
  collection: VariableCollection,
  op: VariableOp,
  now: string,
): OpOutcome {
  switch (op.kind) {
    case "createVariable":
      return createVariable(collection, op.variable);
    case "updateVariable":
      return updateVariable(collection, op);
    case "deleteVariable":
      return deleteVariable(collection, op.variableId, now);
    case "renameMode":
      return renameMode(collection, op.modeId, op.name);
  }
}

export function applyVariableOps(
  collection: VariableCollection,
  ops: readonly VariableOp[],
  now: string,
): VariableOpsResult {
  const initial: VariableOpsResult = { kind: "ok", collection };
  const result = ops.reduce<VariableOpsResult>((current, op, index) => {
    if (current.kind === "rejected") return current;
    const outcome = applyVariableOp(current.collection, op, now);
    return outcome.kind === "rejected"
      ? { kind: "rejected", index, reason: outcome.reason }
      : outcome;
  }, initial);
  if (result.kind === "rejected" || ops.length === 0) return result;
  return {
    kind: "ok",
    collection: { ...result.collection, rev: collection.rev + 1 },
  };
}
