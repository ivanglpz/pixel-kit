import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { listOrganizationVariables } from "@/db/variables";
import type { VariableCollection } from "@/editor/variables";
import type { NextApiRequest, NextApiResponse } from "next";

type ErrorReason =
  | "method-not-allowed"
  | "invalid-query"
  | "not-found"
  | "server-error";

type ResponseData =
  | { readonly collections: readonly VariableCollection[] }
  | { readonly error: string; readonly reason: ErrorReason };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res
      .status(405)
      .json({ error: "Method not allowed", reason: "method-not-allowed" });
  }

  const { organizationId } = req.query;
  if (typeof organizationId !== "string") {
    return res
      .status(400)
      .json({ error: "Missing organizationId", reason: "invalid-query" });
  }

  try {
    const membership = await findMembership(req.userId, organizationId);
    if (membership === null) {
      return res.status(404).json({ error: "Not found", reason: "not-found" });
    }
    const collections = await listOrganizationVariables(
      membership.organizationId,
    );
    return res.status(200).json({ collections });
  } catch (error) {
    console.error("Variable list error:", error);
    return res
      .status(500)
      .json({ error: "Internal Server Error", reason: "server-error" });
  }
}

export default withAuth(handler);
