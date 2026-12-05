import { projectSharePath, type PublicProjectShare } from "@/config/seo";
import type { PublicProjectIndex } from "@/domain/public-project";
import {
  resolveLegacyProjectRoute,
  resolveProjectShareRoute,
  type LegacyProjectRequest,
  type ProjectShareLookup,
  type ProjectShareRequest,
  type ShareRouteDecision,
} from "@/domain/share-route";
import {
  PUBLIC_MISSING_PAGE_CACHE_CONTROL,
  PUBLIC_PAGE_CACHE_CONTROL,
} from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import type { PublicPagePlan } from "./publicPageResponse";
import {
  findPublicProjectIndex,
  findPublicProjectShare,
} from "./publicProjects";
import { findLegacyShareLookup, findProjectShareLookup } from "./shareLinks";

export interface PublicProjectProps {
  readonly share: PublicProjectShare | null;
  readonly path: string;
  readonly index: PublicProjectIndex | null;
}

type ProjectPagePlan = PublicPagePlan<PublicProjectProps>;

type LookupRead =
  | { readonly kind: "found"; readonly lookup: ProjectShareLookup | null }
  | { readonly kind: "failed" };

async function readLookup(
  find: () => Promise<ProjectShareLookup | null>,
): Promise<LookupRead> {
  try {
    return { kind: "found", lookup: await find() };
  } catch (error) {
    reportError("Public project route lookup failed:", error);
    return { kind: "failed" };
  }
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

function missingPlan(path: string): ProjectPagePlan {
  return {
    kind: "page",
    props: { share: null, path, index: null },
    status: 404,
    cacheControl: PUBLIC_MISSING_PAGE_CACHE_CONTROL,
  };
}

function failedPlan(path: string): ProjectPagePlan {
  return {
    kind: "page",
    props: { share: null, path, index: null },
    status: 503,
    cacheControl: null,
  };
}

async function renderPlan(
  projectId: string,
  requestedPath: string,
): Promise<ProjectPagePlan> {
  const [{ share, failed }, index] = await Promise.all([
    readShare(projectId),
    readIndex(projectId),
  ]);
  if (failed) return failedPlan(requestedPath);
  if (share === null) return missingPlan(requestedPath);
  return {
    kind: "page",
    props: { share, path: share.path, index },
    status: null,
    cacheControl: PUBLIC_PAGE_CACHE_CONTROL,
  };
}

function toPlan(
  decision: ShareRouteDecision,
  lookup: ProjectShareLookup | null,
  requestedPath: string,
): Promise<ProjectPagePlan> | ProjectPagePlan {
  if (decision.kind === "redirect") {
    return { kind: "redirect", destination: decision.destination };
  }
  if (decision.kind === "not-found" || lookup === null) {
    return missingPlan(requestedPath);
  }
  return renderPlan(lookup.projectId, requestedPath);
}

export async function planPublicProjectPage(
  request: ProjectShareRequest,
): Promise<ProjectPagePlan> {
  const requestedPath = projectSharePath({
    kind: "slug",
    organizationSlug: request.organizationSlug,
    projectSlug: request.projectSlug,
  });
  const read = await readLookup(() =>
    findProjectShareLookup(request.organizationSlug, request.projectSlug),
  );
  if (read.kind === "failed") return failedPlan(requestedPath);
  return toPlan(
    resolveProjectShareRoute(request, read.lookup),
    read.lookup,
    requestedPath,
  );
}

export async function planLegacyProjectPage(
  request: LegacyProjectRequest,
): Promise<ProjectPagePlan> {
  const requestedPath = projectSharePath({
    kind: "id",
    projectId: request.projectId,
  });
  const read = await readLookup(() => findLegacyShareLookup(request.projectId));
  if (read.kind === "failed") return failedPlan(requestedPath);
  return toPlan(
    resolveLegacyProjectRoute(request, read.lookup),
    read.lookup,
    requestedPath,
  );
}
