import type { NextApiResponse } from "next";
import {
  mergeRows,
  missingComponentIds,
  rowsToWireProject,
  type PageRow,
  type ProjectRows,
  type WirePagePayload,
} from "@/editor/document";
import type { ServerTiming } from "@/utils/server-timing";
import { getDatabase } from "./ports/database";
import type { ProjectRevisionRecord } from "./ports/records";
import type { DocumentRepository } from "./ports/repositories";

export type ProjectRevisionRow = Pick<ProjectRevisionRecord, "rev" | "storage">;

export type ReadProjectRevision = () => Promise<ProjectRevisionRow | null>;

declare const verifiedRevision: unique symbol;

export type PageAudience = "public" | "private";

export type VerifiedProjectPage<Audience extends PageAudience> =
  WirePagePayload & {
    readonly audience: Audience;
    readonly [verifiedRevision]: true;
  };

const IMMUTABLE_PAGE_CACHE_CONTROL: Readonly<Record<PageAudience, string>> = {
  public: "public, max-age=31536000, s-maxage=31536000, immutable",
  private: "private, max-age=31536000, immutable",
};

export function sendVerifiedProjectPage(
  res: NextApiResponse<{ readonly data: WirePagePayload }>,
  page: VerifiedProjectPage<PageAudience>,
): void {
  res.setHeader("Cache-Control", IMMUTABLE_PAGE_CACHE_CONTROL[page.audience]);
  res.status(200).json({ data: { rev: page.rev, document: page.document } });
}

export type ProjectPageRead<Audience extends PageAudience> =
  | { readonly kind: "ok"; readonly page: VerifiedProjectPage<Audience> }
  | { readonly kind: "moved"; readonly rev: number }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable" };

export async function readProjectRevision(
  projectId: string,
): Promise<ProjectRevisionRow | null> {
  const db = await getDatabase();
  return db.projects.findRevision(projectId);
}

export async function findProjectPageRows(
  projectId: string,
): Promise<readonly PageRow[]> {
  const db = await getDatabase();
  const pages = await db.documents.listPages(projectId);
  return pages.toSorted((first, second) => first.order - second.order);
}

function verifyProjectPage<Audience extends PageAudience>(
  audience: Audience,
  payload: WirePagePayload,
  recheck: ProjectRevisionRow | null,
): ProjectPageRead<Audience> {
  if (recheck === null) return { kind: "not-found" };
  const rev = recheck.rev;
  if (rev !== payload.rev) return { kind: "moved", rev };
  return {
    kind: "ok",
    page: { ...payload, audience } as VerifiedProjectPage<Audience>,
  };
}

async function withComponentPages(
  documents: DocumentRepository,
  projectId: string,
  rows: ProjectRows,
): Promise<ProjectRows> {
  const missingIds = missingComponentIds(rows);
  if (missingIds.length === 0) return rows;
  const pageIds = await documents.findNodePageIds(projectId, missingIds);
  const newPageIds = pageIds.filter((pageId) =>
    rows.pages.every((loaded) => loaded.pageId !== pageId),
  );
  if (newPageIds.length === 0) return rows;
  const extra = await Promise.all(
    newPageIds.map((pageId) => documents.readRows(projectId, { pageId })),
  );
  return withComponentPages(documents, projectId, mergeRows(rows, extra));
}

export async function findProjectPage<Audience extends PageAudience>(
  audience: Audience,
  projectId: string,
  pageId: string,
  rev: number | null,
  readRevision: ReadProjectRevision,
  timing: ServerTiming,
): Promise<ProjectPageRead<Audience>> {
  const project = await timing.measure("project", readRevision);
  if (project === null) return { kind: "not-found" };
  if (project.storage !== "nodes") return { kind: "unreadable" };
  const currentRev = project.rev;
  if (rev !== currentRev) return { kind: "moved", rev: currentRev };

  const db = await getDatabase();
  const rows = await timing.measure("rows", () =>
    db.documents.readRows(projectId, { pageId }),
  );
  const page = rows.pages.find((row) => row.pageId === pageId) ?? null;
  if (page === null) return { kind: "not-found" };
  const withComponents = await timing.measure("components", () =>
    withComponentPages(db.documents, projectId, {
      pages: [page],
      nodes: rows.nodes,
    }),
  );
  const document = await timing.measure("wire", () =>
    rowsToWireProject(withComponents, page.pageId),
  );
  const recheck = await timing.measure("recheck", readRevision);
  return verifyProjectPage(audience, { rev: currentRev, document }, recheck);
}
