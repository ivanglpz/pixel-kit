import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import {
  findOrganizationVisibility,
  updateOrganizationVisibility,
} from "@/db/organizationVisibility";
import { canManageOrganizationSettings } from "@/domain/organization-permissions";
import type {
  OrganizationVisibility,
  VisibilityRejection,
} from "@/domain/organization-visibility";
import { decideVisibilityUpdate } from "@/domain/organization-visibility";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type VisibilityErrorReason =
  | VisibilityRejection
  | "not-member"
  | "not-manager"
  | "slug-taken";

type ResponseData =
  | { data: OrganizationVisibility }
  | { error: string; reason: VisibilityErrorReason }
  | { error: string };

type AuthedRequest = NextApiRequest & { userId: string };

async function readVisibility(
  req: AuthedRequest,
  res: NextApiResponse<ResponseData>,
) {
  const { organizationId } = sanitizeInput(req.query);
  const membership = await findMembership(req.userId, organizationId);
  if (membership === null) {
    return res.status(403).json({
      error: "Not a member of this organization",
      reason: "not-member",
    });
  }
  const visibility = await findOrganizationVisibility(
    membership.organizationId,
  );
  if (visibility === null) {
    return res.status(404).json({ error: "Organization not found" });
  }
  return res.status(200).json({ data: visibility });
}

async function writeVisibility(
  req: AuthedRequest,
  res: NextApiResponse<ResponseData>,
) {
  const { organizationId, isPublic, slug, description, websiteUrl } =
    sanitizeInput(req.body ?? {});
  const membership = await findMembership(req.userId, organizationId);
  if (membership === null || !canManageOrganizationSettings(membership.role)) {
    return res.status(403).json({
      error: "Not allowed to change the organization visibility",
      reason: "not-manager",
    });
  }
  const decision = decideVisibilityUpdate({
    isPublic,
    slug,
    description,
    websiteUrl,
  });
  if (decision.kind === "invalid") {
    return res
      .status(400)
      .json({ error: "Invalid visibility", reason: decision.reason });
  }
  const result = await updateOrganizationVisibility(
    membership.organizationId,
    decision.visibility,
  );
  if (result.kind === "slug-taken") {
    return res
      .status(409)
      .json({ error: "That address is already taken", reason: "slug-taken" });
  }
  if (result.kind === "not-found") {
    return res.status(404).json({ error: "Organization not found" });
  }
  return res.status(200).json({ data: result.visibility });
}

async function handler(req: AuthedRequest, res: NextApiResponse<ResponseData>) {
  try {
    if (req.method === "GET") return await readVisibility(req, res);
    if (req.method === "PUT") return await writeVisibility(req, res);
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    console.error("Error while handling organization visibility:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
