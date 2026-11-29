import { findPublicOrganizationProjects } from "@/db/publicOrganizations";
import { PUBLIC_PAGE_CACHE_CONTROL } from "@/utils/cache-control";
import { readOrganizationSlugParam } from "@/utils/organizationSlug";
import type { PublicGalleryPage } from "@/utils/organizationVisibility";
import { decodePublicGalleryCursor } from "@/utils/publicGalleryCursor";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

const MISSING_CACHE_CONTROL = "public, max-age=60, s-maxage=60";

type ResponseData = { data: PublicGalleryPage } | { error: string };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { slug: slugParam, cursor: cursorParam } = sanitizeInput(req.query);
  const slug = readOrganizationSlugParam(slugParam);
  const cursor = decodePublicGalleryCursor(cursorParam);
  if (slug === null || (cursorParam !== undefined && cursor === null)) {
    res.status(400).json({ error: "Missing or invalid gallery parameters" });
    return;
  }

  try {
    const page = await findPublicOrganizationProjects(slug, cursor);
    if (page === null) {
      res.setHeader("Cache-Control", MISSING_CACHE_CONTROL);
      res.status(404).json({ error: "Public organization not found" });
      return;
    }
    res.setHeader("Cache-Control", PUBLIC_PAGE_CACHE_CONTROL);
    res.status(200).json({ data: page });
  } catch (error) {
    reportError("Public gallery page error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
