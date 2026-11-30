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

export interface PublicProjectPageQuery {
  readonly limit: number;
  readonly after: { readonly updatedAt: Date; readonly id: string } | null;
}

export interface UserRecord {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
}

export interface MemberRecord {
  readonly userId: string;
  readonly role: string;
}

export interface MemberWithUserRecord extends MemberRecord {
  readonly fullName: string;
  readonly email: string;
  readonly photoUrl: string | null;
}

export interface OrganizationRecord {
  readonly id: string;
  readonly name: string;
  readonly members: readonly MemberRecord[];
  readonly isPublic: boolean;
  readonly slug: string | null;
  readonly description: string | null;
  readonly websiteUrl: string | null;
}

export interface VisibilityRecord {
  readonly isPublic: boolean;
  readonly slug: string | null;
  readonly description: string | null;
  readonly websiteUrl: string | null;
}

export type VisibilityWriteResult =
  | { readonly kind: "updated"; readonly organization: OrganizationRecord }
  | { readonly kind: "slug-taken" }
  | { readonly kind: "not-found" };

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled";

export type InvitationAnswer = Exclude<InvitationStatus, "pending">;

export interface InvitationRecord {
  readonly id: string;
  readonly organizationId: string;
  readonly email: string;
  readonly role: string;
  readonly invitedById: string;
  readonly status: InvitationStatus;
  readonly expiresAt: Date;
}

export interface NewInvitationRecord {
  readonly organizationId: string;
  readonly email: string;
  readonly role: string;
  readonly invitedById: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
}

export type NotificationType =
  | "organization_invite"
  | "organization_joined"
  | "organization_removed"
  | "project_update"
  | "general";

export interface NotificationContent {
  readonly type: NotificationType;
  readonly message: string;
}

export interface NewNotificationRecord extends NotificationContent {
  readonly userId: string;
  readonly referenceId: string;
}
