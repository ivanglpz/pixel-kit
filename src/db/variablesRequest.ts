import { canManageProjects } from "@/domain/organization-permissions";
import {
  parseVariableChanges,
  type VariableCollection,
  type VariableOpRejectReason,
} from "@/editor/variables";
import { findMembership } from "./organizationMembers";
import { applyVariableChanges, listOrganizationVariables } from "./variables";

export type VariablesReply<Ok> =
  | { readonly status: 200; readonly body: Ok }
  | {
      readonly status: number;
      readonly body: {
        readonly error: string;
        readonly reason: string;
        readonly index?: number;
      };
    };

type ChangesReply = VariablesReply<{ readonly collection: VariableCollection }>;

const CONFLICT_REASONS: readonly VariableOpRejectReason[] = [
  "duplicate-id",
  "duplicate-name",
];

function failure(status: number, error: string, reason: string): ChangesReply {
  return { status, body: { error, reason } };
}

export async function saveVariableChanges(
  userId: string,
  rawChanges: unknown,
): Promise<ChangesReply> {
  const changes = parseVariableChanges(rawChanges);
  if (changes === null) {
    return failure(400, "Invalid changes", "invalid-changes");
  }
  const membership = await findMembership(userId, changes.organizationId);
  if (membership === null) return failure(404, "Not found", "not-found");
  if (!canManageProjects(membership.role)) {
    return failure(403, "Not authorized", "forbidden");
  }

  const result = await applyVariableChanges(
    membership.organizationId,
    changes.collectionId,
    changes.ops,
  );
  switch (result.kind) {
    case "applied":
      return { status: 200, body: { collection: result.collection } };
    case "rejected":
      return {
        status: CONFLICT_REASONS.includes(result.reason) ? 409 : 400,
        body: {
          error: `Operation ${result.index} was rejected (${result.reason})`,
          reason: result.reason,
          index: result.index,
        },
      };
    case "not-found":
      return failure(404, "Collection not found", "not-found");
    case "conflict":
      return failure(
        409,
        "The variables were changed somewhere else",
        "conflict",
      );
  }
}

type ListReply = VariablesReply<{
  readonly collections: readonly VariableCollection[];
}>;

export async function listVariables(
  userId: string,
  organizationId: unknown,
): Promise<ListReply> {
  if (typeof organizationId !== "string") {
    return {
      status: 400,
      body: { error: "Missing organizationId", reason: "invalid-query" },
    };
  }
  const membership = await findMembership(userId, organizationId);
  if (membership === null) {
    return { status: 404, body: { error: "Not found", reason: "not-found" } };
  }
  const collections = await listOrganizationVariables(
    membership.organizationId,
  );
  return { status: 200, body: { collections } };
}
