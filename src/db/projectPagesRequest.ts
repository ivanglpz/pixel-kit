import { isEntityId } from "@/domain/ids";
import { parseRevParam } from "@/domain/public-project";
import type { PageRow } from "@/editor/document";
import { authorizeProject } from "./projectAccess";
import { getDatabase } from "./ports/database";
import {
  findProjectPage,
  type ProjectPageRead,
  findProjectPageRows,
  readProjectRevision,
  type VerifiedProjectPage,
} from "./projectPages";
import { toProjectSummary } from "./projectResponse";
import { withProjectSlug } from "./lazySlugs";
import { readOrganizationSlug } from "./shareLinks";
import type { ServerTiming } from "@/utils/server-timing";

export interface ProjectPagesBody {
  readonly rev: number;
  readonly summary: Record<string, unknown>;
  readonly currentPageId: string | null;
  readonly pages: readonly PageRow[];
}

export type ProjectPagesReply =
  | { readonly kind: "ok"; readonly data: ProjectPagesBody }
  | { readonly kind: "fail"; readonly status: number; readonly error: string };

const NOT_FOUND = {
  kind: "fail",
  status: 404,
  error: "Project not found",
} as const;
const FORBIDDEN = {
  kind: "fail",
  status: 403,
  error: "Not authorized to view this project",
} as const;
const UNREADABLE = {
  kind: "fail",
  status: 500,
  error: "Internal Server Error",
} as const;

export async function readProjectPages(
  userId: string,
  id: unknown,
  timing: ServerTiming,
): Promise<ProjectPagesReply> {
  if (typeof id !== "string") {
    return {
      kind: "fail",
      status: 400,
      error: "Invalid or missing project id",
    };
  }
  if (!isEntityId(id)) return NOT_FOUND;

  const [access, project] = await timing.measure("project", () =>
    Promise.all([
      authorizeProject(userId, id, "view"),
      getDatabase().then((db) => db.projects.findById(id)),
    ]),
  );
  if (access.kind === "not-found" || project === null) return NOT_FOUND;
  if (access.kind === "forbidden") return FORBIDDEN;
  if (project.storage !== "nodes") return UNREADABLE;

  const pages = await timing.measure("rows", () => findProjectPageRows(id));
  const db = await getDatabase();
  const organizationSlug = await readOrganizationSlug(
    db,
    project.organizationId,
  );
  const withSlug = await withProjectSlug(db, project);
  return {
    kind: "ok",
    data: {
      rev: project.rev,
      summary: toProjectSummary(withSlug, organizationSlug),
      currentPageId: project.currentPageId,
      pages,
    },
  };
}

export type ProjectPageReply =
  | { readonly kind: "ok"; readonly page: VerifiedProjectPage<"private"> }
  | {
      readonly kind: "fail";
      readonly status: number;
      readonly error: string;
      readonly rev?: number;
    };

type PageTarget =
  | {
      readonly kind: "ok";
      readonly id: string;
      readonly pageId: string;
      readonly rev: number;
    }
  | Extract<ProjectPageReply, { kind: "fail" }>;

function parsePageTarget(query: {
  readonly id: unknown;
  readonly pageId: unknown;
  readonly rev: unknown;
}): PageTarget {
  const { id, pageId } = query;
  if (typeof id !== "string" || typeof pageId !== "string") {
    return {
      kind: "fail",
      status: 400,
      error: "Missing or invalid page parameters",
    };
  }
  const rev = parseRevParam(query.rev);
  if (rev === null) {
    return { kind: "fail", status: 400, error: "Missing or invalid rev" };
  }
  return isEntityId(id) ? { kind: "ok", id, pageId, rev } : NOT_FOUND;
}

function toPageFailure(
  read: Exclude<ProjectPageRead<"private">, { kind: "ok" }>,
): ProjectPageReply {
  switch (read.kind) {
    case "moved":
      return {
        kind: "fail",
        status: 409,
        error: "The project has a newer revision",
        rev: read.rev,
      };
    case "not-found":
      return { kind: "fail", status: 404, error: "Page not found" };
    case "unreadable":
      return UNREADABLE;
  }
}

export async function readPrivateProjectPage(
  userId: string,
  query: {
    readonly id: unknown;
    readonly pageId: unknown;
    readonly rev: unknown;
  },
  timing: ServerTiming,
): Promise<ProjectPageReply> {
  const target = parsePageTarget(query);
  if (target.kind === "fail") return target;

  const access = await timing.measure("auth", () =>
    authorizeProject(userId, target.id, "view"),
  );
  if (access.kind === "not-found") return NOT_FOUND;
  if (access.kind === "forbidden") return FORBIDDEN;

  const read = await findProjectPage(
    "private",
    access.projectId,
    target.pageId,
    target.rev,
    () => readProjectRevision(access.projectId),
    timing,
  );
  return read.kind === "ok"
    ? { kind: "ok", page: read.page }
    : toPageFailure(read);
}
