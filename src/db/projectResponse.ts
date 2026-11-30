import type { ProjectRecord } from "./ports/records";

export function toProjectResponse(
  project: ProjectRecord,
): Record<string, unknown> {
  return {
    _id: project.id,
    name: project.name,
    organization: project.organizationId,
    createdBy: project.createdById,
    previewUrl: project.previewUrl,
    version: project.version,
    rev: project.rev,
    lastChangeId: project.lastChangeId,
    storage: project.storage,
    schemaVersion: project.schemaVersion,
    currentPageId: project.currentPageId,
    mode: project.mode,
    isPublic: project.isPublic,
    guestImportId: project.guestImportId,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}
