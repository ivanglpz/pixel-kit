import type { PageRow, WireProject } from "@/editor/document";

export interface PublicPageEntry {
  readonly id: string;
  readonly name: string;
}

export interface PublicAuthor {
  readonly fullName: string;
  readonly photoUrl: string | null;
}

export interface PublicProjectIndex {
  readonly id: string;
  readonly name: string;
  readonly rev: number;
  readonly organizationId: string | null;
  readonly author: PublicAuthor | null;
  readonly pages: readonly PublicPageEntry[];
  readonly initialPageId: string | null;
}

export interface PublicPagePayload {
  readonly rev: number;
  readonly document: WireProject;
}

export function toPublicPageIndex(
  rows: readonly PageRow[],
): readonly PublicPageEntry[] {
  return rows
    .toSorted((first, second) => first.order - second.order)
    .map((row) => ({ id: row.pageId, name: row.name }));
}

export function resolveInitialPageId(
  pages: readonly PublicPageEntry[],
  currentPageId: string | null,
): string | null {
  if (pages.some((page) => page.id === currentPageId)) return currentPageId;
  return pages[0]?.id ?? null;
}

export function parseRevParam(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  return Number(value);
}

export function publicProjectIndexPath(projectId: string): string {
  return `/api/projects/${encodeURIComponent(projectId)}/public`;
}

export function initialPublicPagePath(
  index: PublicProjectIndex,
): string | null {
  if (index.initialPageId === null) return null;
  return publicPagePath(index.id, index.initialPageId, index.rev);
}

export function publicPagePath(
  projectId: string,
  pageId: string,
  rev: number,
): string {
  return `${publicProjectIndexPath(projectId)}/${encodeURIComponent(pageId)}?rev=${rev}`;
}
