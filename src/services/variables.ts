import { isAxiosError } from "axios";
import {
  parseVariableCollection,
  type VariableChanges,
  type VariableCollection,
  type VariableOpRejectReason,
} from "@/editor/variables";
import type { VariableChangeFailure } from "@/utils/variables";
import { api } from "./axios";

export const VARIABLES_QUERY_KEY = "variables";
export const VARIABLES_STALE_TIME_MS = 30 * 1000;
export const VARIABLES_REFETCH_MS = 15 * 1000;

const READ_TIMEOUT_MS = 30_000;
const WRITE_TIMEOUT_MS = 30_000;

const SERVER_REASONS = ["conflict", "forbidden", "not-found"] as const;
const OP_REASONS: readonly VariableOpRejectReason[] = [
  "duplicate-id",
  "duplicate-name",
  "unknown-variable",
  "unknown-mode",
  "missing-mode-value",
  "type-mismatch",
  "too-many-variables",
];

export class VariableChangeError extends Error {
  readonly reason: VariableChangeFailure;

  constructor(reason: VariableChangeFailure) {
    super(`The variable change failed (${reason})`);
    this.name = "VariableChangeError";
    this.reason = reason;
  }
}

function isFields(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function shapeError(what: string): Error {
  return new Error(`The ${what} response has an unexpected shape`);
}

function toVariableCollection(value: unknown): VariableCollection | null {
  const parsed = parseVariableCollection(value);
  return parsed.kind === "ok" ? parsed.collection : null;
}

function toCollections(data: unknown): readonly VariableCollection[] {
  if (!isFields(data) || !Array.isArray(data.collections)) {
    throw shapeError("variables");
  }
  return data.collections.flatMap((item: unknown) => {
    const collection = toVariableCollection(item);
    return collection === null ? [] : [collection];
  });
}

function toChangedCollection(data: unknown): VariableCollection {
  const collection = isFields(data)
    ? toVariableCollection(data.collection)
    : null;
  if (collection === null) throw shapeError("variable change");
  return collection;
}

function readFailure(data: unknown): VariableChangeFailure {
  if (!isFields(data)) return "unknown";
  const { reason } = data;
  return (
    OP_REASONS.find((candidate) => candidate === reason) ??
    SERVER_REASONS.find((candidate) => candidate === reason) ??
    "unknown"
  );
}

function toVariableChangeError(error: unknown): VariableChangeError {
  if (!isAxiosError(error)) return new VariableChangeError("unknown");
  if (error.response === undefined) return new VariableChangeError("network");
  return new VariableChangeError(readFailure(error.response.data));
}

export async function fetchOrganizationVariables(
  organizationId: string,
  signal: AbortSignal | null,
): Promise<readonly VariableCollection[]> {
  const response = await api.get<unknown>(
    `/variables/list?${new URLSearchParams({ organizationId }).toString()}`,
    { timeout: READ_TIMEOUT_MS, ...(signal === null ? {} : { signal }) },
  );
  return toCollections(response.data);
}

export async function sendVariableChanges(
  changes: VariableChanges,
): Promise<VariableCollection> {
  try {
    const response = await api.patch<unknown>(
      "/variables/changes",
      {
        organizationId: changes.organizationId,
        collectionId: changes.collectionId,
        baseRev: changes.baseRev,
        ops: [...changes.ops],
      },
      { timeout: WRITE_TIMEOUT_MS },
    );
    return toChangedCollection(response.data);
  } catch (error) {
    throw error instanceof VariableChangeError
      ? error
      : toVariableChangeError(error);
  }
}
