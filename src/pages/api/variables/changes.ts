import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { applyVariableChanges } from "@/db/variables";
import {
  parseVariableChanges,
  type VariableCollection,
  type VariableOpRejectReason,
} from "@/editor/variables";
import { canManageProjects } from "@/domain/organization-permissions";
import type { NextApiRequest, NextApiResponse } from "next";

type ErrorReason =
  | "method-not-allowed"
  | "invalid-changes"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "server-error";

type ResponseData =
  | { readonly collection: VariableCollection }
  | { readonly error: string; readonly reason: ErrorReason }
  | {
      readonly error: string;
      readonly reason: VariableOpRejectReason;
      readonly index: number;
    };

const CONFLICT_REASONS: readonly VariableOpRejectReason[] = [
  "duplicate-id",
  "duplicate-name",
];

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "PATCH") {
    return res
      .status(405)
      .json({ error: "Method not allowed", reason: "method-not-allowed" });
  }

  const changes = parseVariableChanges(req.body);
  if (changes === null) {
    return res
      .status(400)
      .json({ error: "Invalid changes", reason: "invalid-changes" });
  }

  try {
    const membership = await findMembership(req.userId, changes.organizationId);
    if (membership === null) {
      return res.status(404).json({ error: "Not found", reason: "not-found" });
    }
    if (!canManageProjects(membership.role)) {
      return res
        .status(403)
        .json({ error: "Not authorized", reason: "forbidden" });
    }

    const result = await applyVariableChanges(
      membership.organizationId,
      changes.collectionId,
      changes.ops,
    );
    switch (result.kind) {
      case "applied":
        return res.status(200).json({ collection: result.collection });
      case "rejected":
        return res
          .status(CONFLICT_REASONS.includes(result.reason) ? 409 : 400)
          .json({
            error: `Operation ${result.index} was rejected (${result.reason})`,
            reason: result.reason,
            index: result.index,
          });
      case "not-found":
        return res
          .status(404)
          .json({ error: "Collection not found", reason: "not-found" });
      case "conflict":
        return res.status(409).json({
          error: "The variables were changed somewhere else",
          reason: "conflict",
        });
    }
  } catch (error) {
    console.error("Variable changes error:", error);
    return res
      .status(500)
      .json({ error: "Internal Server Error", reason: "server-error" });
  }
}

export default withAuth(handler);
