import type { NextApiResponse } from "next";
import {
  parseNodeRow,
  parsePageRow,
  rowsToWireProject,
  type PageRow,
  type WirePagePayload,
} from "@/editor/document";
import type { ServerTiming } from "@/utils/server-timing";
import {
  keepParsed,
  resolveStoredRev,
  ROW_PROJECTION,
} from "./projectDocument";
import { Node } from "./schemas/nodes";
import { Page } from "./schemas/pages";
import type { ProjectStorage } from "./schemas/projects";

export interface ProjectRevisionRow {
  readonly rev?: number;
  readonly storage?: ProjectStorage;
}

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

export async function findProjectPageRows(
  projectId: string,
): Promise<readonly PageRow[]> {
  const rawPages = await Page.find({ projectId }, ROW_PROJECTION).lean();
  return keepParsed<PageRow>(rawPages, parsePageRow, "page").toSorted(
    (first, second) => first.order - second.order,
  );
}

function verifyProjectPage<Audience extends PageAudience>(
  audience: Audience,
  payload: WirePagePayload,
  recheck: ProjectRevisionRow | null,
): ProjectPageRead<Audience> {
  if (recheck === null) return { kind: "not-found" };
  const rev = resolveStoredRev(recheck);
  if (rev !== payload.rev) return { kind: "moved", rev };
  return {
    kind: "ok",
    page: { ...payload, audience } as VerifiedProjectPage<Audience>,
  };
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
  const currentRev = resolveStoredRev(project);
  if (rev !== currentRev) return { kind: "moved", rev: currentRev };

  const [rawPage, rawNodes] = await timing.measure("rows", () =>
    Promise.all([
      Page.findOne({ projectId, pageId }, ROW_PROJECTION).lean(),
      Node.find({ projectId, pageId }, ROW_PROJECTION).lean(),
    ]),
  );
  const page = rawPage === null ? null : parsePageRow(rawPage);
  if (page === null) return { kind: "not-found" };
  const nodes = await timing.measure("parse", () =>
    keepParsed(rawNodes, parseNodeRow, "node"),
  );
  const document = await timing.measure("wire", () =>
    rowsToWireProject({ pages: [page], nodes }, page.pageId),
  );
  const recheck = await timing.measure("recheck", readRevision);
  return verifyProjectPage(audience, { rev: currentRev, document }, recheck);
}
