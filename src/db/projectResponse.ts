import type { ProjectRecord } from "./ports/records";
import type { IProjectSaved } from "@/domain/types";

export function toProjectResponse(
  project: ProjectRecord,
  organizationSlug: string | null,
): Record<string, unknown> {
  return {
    _id: project.id,
    name: project.name,
    slug: project.slug,
    organizationSlug,
    organization: project.organizationId,
    createdBy: project.createdById,
    previewUrl: project.previewUrl,
    coverPageId: project.coverPageId,
    version: project.version,
    rev: project.rev,
    lastChangeId: project.lastChangeId,
    storage: project.storage,
    schemaVersion: project.schemaVersion,
    currentPageId: project.currentPageId,
    mode: project.mode,
    isPublic: project.isPublic,
    guestImportId: project.guestImportId,
    prompt: project.prompt,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export function toProjectSummary(
  project: ProjectRecord,
  organizationSlug: string | null,
): Record<string, unknown> {
  return {
    _id: project.id,
    name: project.name,
    slug: project.slug,
    organizationSlug,
    isPublic: project.isPublic,
    organization: project.organizationId,
    previewUrl: project.previewUrl,
    coverPageId: project.coverPageId,
    createdBy: project.createdById,
    rev: project.rev,
    version: project.version,
    mode: project.mode,
    prompt: project.prompt,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export function toProjectSaved(
  id: string,
  rev: number,
  updatedAt: Date | null,
): IProjectSaved {
  if (updatedAt === null) {
    throw new Error(`Project ${id} has no updatedAt`);
  }
  return { _id: id, updatedAt: updatedAt.toISOString(), rev };
}

export function withoutProjectData(
  project: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(project).filter(([key]) => key !== "data"),
  );
}
