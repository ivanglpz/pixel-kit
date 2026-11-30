export type ProjectStorage = "legacy" | "nodes";

export const DEFAULT_PROJECT_PREVIEW_URL = "./default_bg.png";

export interface ProjectRecord {
  readonly id: string;
  readonly name: string;
  readonly organizationId: string;
  readonly createdById: string;
  readonly previewUrl: string | null;
  readonly version: number;
  readonly rev: number;
  readonly lastChangeId: string | null;
  readonly storage: ProjectStorage;
  readonly schemaVersion: number | null;
  readonly currentPageId: string | null;
  readonly mode: string;
  readonly isPublic: boolean;
  readonly guestImportId: string | null;
  readonly createdAt: Date | null;
  readonly updatedAt: Date | null;
}

export interface NewProjectRecord {
  readonly name: string;
  readonly organizationId: string;
  readonly createdById: string;
  readonly previewUrl: string;
  readonly version: number;
  readonly mode: string;
  readonly storage: ProjectStorage;
  readonly currentPageId: string | null;
  readonly isPublic: boolean;
  readonly guestImportId: string | null;
}

export interface NodesStoragePatch {
  readonly currentPageId: string | null;
  readonly schemaVersion: number;
}

export interface ProjectRevisionRecord {
  readonly rev: number;
  readonly storage: ProjectStorage;
  readonly isPublic: boolean;
}

export type CommitRevResult =
  | { readonly kind: "applied"; readonly rev: number; readonly updatedAt: Date }
  | { readonly kind: "conflict"; readonly rev: number };

export interface ProjectListQuery {
  readonly nameContains: string | null;
  readonly limit: number | null;
  readonly offset: number;
}

export interface ProjectDetailsPatch {
  readonly name: string | null;
  readonly previewUrl: string | null;
  readonly isPublic: boolean | null;
}

export interface AuthorRecord {
  readonly fullName: string;
  readonly photoUrl: string | null;
}

export interface OrganizationLinkRecord {
  readonly name: string;
  readonly slug: string;
}

export interface PublicProjectRecord {
  readonly project: ProjectRecord;
  readonly author: AuthorRecord | null;
  readonly publicOrganization: OrganizationLinkRecord | null;
}

export interface RowScope {
  readonly pageId: string | null;
}
