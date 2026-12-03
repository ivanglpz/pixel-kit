import { projectSharePath, type PublicProjectShare } from "@/config/seo";
import type { PublicProjectIndex } from "@/domain/public-project";
import { PUBLIC_PAGE_CACHE_CONTROL } from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import type { PublicPagePlan } from "./publicPageResponse";
import {
  findPublicProjectIndex,
  findPublicProjectShare,
} from "./publicProjects";

export interface PublicProjectProps {
  readonly share: PublicProjectShare | null;
  readonly path: string;
  readonly index: PublicProjectIndex | null;
}

async function readShare(projectId: string): Promise<{
  readonly share: PublicProjectShare | null;
  readonly failed: boolean;
}> {
  try {
    return { share: await findPublicProjectShare(projectId), failed: false };
  } catch (error) {
    reportError("Public project share lookup failed:", error);
    return { share: null, failed: true };
  }
}

async function readIndex(
  projectId: string,
): Promise<PublicProjectIndex | null> {
  try {
    const read = await findPublicProjectIndex(projectId, NO_SERVER_TIMING);
    return read.kind === "ok" ? read.index : null;
  } catch (error) {
    reportError("Public project index lookup failed:", error);
    return null;
  }
}

export async function planPublicProjectPage(
  projectId: string,
): Promise<PublicPagePlan<PublicProjectProps>> {
  const [{ share, failed }, index] = await Promise.all([
    readShare(projectId),
    readIndex(projectId),
  ]);
  return {
    props: { share, path: projectSharePath(projectId), index },
    status: share === null && !failed ? 404 : null,
    cacheControl: failed ? null : PUBLIC_PAGE_CACHE_CONTROL,
  };
}
