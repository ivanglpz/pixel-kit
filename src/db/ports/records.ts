import type { AgentCallOutcome, AgentToolAccess } from "@/domain/agent-audit";
import type {
  AssetPurpose,
  AssetSort,
  StorageProviderId,
} from "@/domain/assets";
import type { McpScope, TokenBinding } from "@/domain/mcp-oauth";
import type { OAuthProvider } from "@/domain/oauth";
import type { ShareSlugKind } from "@/domain/share-slug";

export type ProjectStorage = "legacy" | "nodes";

export const DEFAULT_PROJECT_PREVIEW_URL = "./default_bg.png";

export interface ProjectRecord {
  readonly id: string;
  readonly name: string;
  readonly slug: string | null;
  readonly organizationId: string;
  readonly createdById: string;
  readonly previewUrl: string | null;
  readonly coverPageId: string | null;
  readonly version: number;
  readonly rev: number;
  readonly lastChangeId: string | null;
  readonly storage: ProjectStorage;
  readonly schemaVersion: number | null;
  readonly currentPageId: string | null;
  readonly mode: string;
  readonly isPublic: boolean;
  readonly guestImportId: string | null;
  readonly prompt: string;
  readonly createdAt: Date | null;
  readonly updatedAt: Date | null;
}

export interface NewProjectRecord {
  readonly name: string;
  readonly slugBase: string;
  readonly organizationId: string;
  readonly createdById: string;
  readonly previewUrl: string;
  readonly version: number;
  readonly mode: string;
  readonly storage: ProjectStorage;
  readonly currentPageId: string | null;
  readonly isPublic: boolean;
  readonly guestImportId: string | null;
  readonly prompt: string;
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

export type CoverPagePatch =
  | { readonly kind: "keep" }
  | { readonly kind: "set"; readonly pageId: string | null };

export interface ProjectDetailsPatch {
  readonly name: string | null;
  readonly previewUrl: string | null;
  readonly coverPage: CoverPagePatch;
  readonly isPublic: boolean | null;
  readonly prompt: string | null;
}

export const NO_DETAILS_PATCH: ProjectDetailsPatch = {
  name: null,
  previewUrl: null,
  coverPage: { kind: "keep" },
  isPublic: null,
  prompt: null,
};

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
  readonly organizationSlug: string | null;
}

export type ProjectSlugWriteResult =
  | { readonly kind: "updated"; readonly project: ProjectRecord }
  | { readonly kind: "slug-taken" }
  | { readonly kind: "not-found" };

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

export interface OAuthAccountRecord {
  readonly provider: OAuthProvider;
  readonly providerUserId: string;
  readonly email: string;
}

export interface LinkedOAuthAccountRecord {
  readonly provider: OAuthProvider;
  readonly email: string | null;
}

export interface AccountRecord extends UserRecord {
  readonly oauthAccounts: readonly LinkedOAuthAccountRecord[];
  readonly createdAt: Date;
}

export interface NewUserRecord {
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly oauthAccount: OAuthAccountRecord;
}

export interface ProfilePatch {
  readonly fullName: string;
}

export type OAuthLinkResult =
  | { readonly kind: "linked"; readonly user: UserRecord }
  | { readonly kind: "provider-connected" }
  | { readonly kind: "identity-taken" }
  | { readonly kind: "not-found" };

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
  readonly slugChangeCount: number;
  readonly slugChangedAt: Date | null;
  readonly description: string | null;
  readonly websiteUrl: string | null;
}

export interface NewOrganizationRecord {
  readonly name: string;
  readonly slugBase: string;
  readonly ownerId: string;
}

export interface VisibilityRecord {
  readonly isPublic: boolean;
  readonly slug: string;
  readonly description: string | null;
  readonly websiteUrl: string | null;
}

export type VisibilityWriteResult =
  | { readonly kind: "updated"; readonly organization: OrganizationRecord }
  | { readonly kind: "slug-taken" }
  | { readonly kind: "not-found" };

export interface SlugClaimTarget {
  readonly kind: ShareSlugKind;
  readonly scope: string;
  readonly slug: string;
}

export interface NewSlugClaim extends SlugClaimTarget {
  readonly targetId: string;
}

export interface SlugClaimRecord extends NewSlugClaim {
  readonly createdAt: Date;
}

export type SlugClaimResult =
  | { readonly kind: "claimed" }
  | { readonly kind: "reused" }
  | { readonly kind: "taken" };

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

export interface ImageLayerRecord {
  readonly projectId: string;
  readonly kind: string;
  readonly src: string | null;
}

export interface VariableModeRecord {
  readonly id: string;
  readonly name: string;
}

export interface VariableCollectionFields {
  readonly name: string;
  readonly modes: readonly VariableModeRecord[];
  readonly defaultModeId: string;
  readonly variables: readonly unknown[];
  readonly rev: number;
}

export interface VariableCollectionRecord extends VariableCollectionFields {
  readonly collectionId: string;
  readonly organizationId: string;
}

export interface AccessTokenRecord {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly prefix: string;
  readonly createdAt: Date;
  readonly lastUsedAt: Date | null;
}

export interface NewAccessTokenRecord {
  readonly userId: string;
  readonly name: string;
  readonly hash: string;
  readonly prefix: string;
}

export interface AgentAuditRecord {
  readonly id: string;
  readonly userId: string;
  readonly tokenId: string;
  readonly organizationId: string | null;
  readonly projectId: string | null;
  readonly tool: string;
  readonly access: AgentToolAccess;
  readonly outcome: AgentCallOutcome;
  readonly errorCode: string | null;
  readonly durationMs: number;
  readonly createdAt: Date;
}

export type NewAgentAuditRecord = Omit<AgentAuditRecord, "id">;

export interface AgentEditRecord {
  readonly projectId: string;
  readonly rev: number;
  readonly fromRev: number;
  readonly tool: string;
  readonly pageId: string | null;
  readonly changedIds: readonly string[];
  readonly undoJson: string | null;
  readonly createdAt: Date;
}

export type AgentEditSummaryRecord = Omit<AgentEditRecord, "undoJson"> & {
  readonly canUndo: boolean;
};

export interface AgentAuditQuery {
  readonly userId: string;
  readonly limit: number;
  readonly beforeId: string | null;
}

export interface NewGrantTokenRecord {
  readonly issuedAt: Date;
  readonly userId: string;
  readonly grantId: string;
  readonly organizationId: string;
  readonly scopes: readonly McpScope[];
  readonly name: string;
  readonly hash: string;
  readonly prefix: string;
  readonly expiresAt: Date;
}

export interface ChargedTokenRecord {
  readonly id: string;
  readonly userId: string;
  readonly lastUsedAt: Date | null;
  readonly binding: TokenBinding;
}

export interface OAuthClientRecord {
  readonly clientId: string;
  readonly name: string;
  readonly redirectUris: readonly string[];
}

export interface AuthorizationCodeRecord {
  readonly clientId: string;
  readonly userId: string;
  readonly organizationId: string;
  readonly scopes: readonly McpScope[];
  readonly redirectUri: string;
  readonly codeChallenge: string;
}

export interface NewAuthorizationCodeRecord extends AuthorizationCodeRecord {
  readonly hash: string;
  readonly expiresAt: Date;
}

export interface NewGrantRecord {
  readonly userId: string;
  readonly clientId: string;
  readonly clientName: string;
  readonly organizationId: string;
  readonly scopes: readonly McpScope[];
  readonly refreshHash: string;
  readonly refreshExpiresAt: Date;
  readonly createdAt: Date;
}

export interface GrantRecord {
  readonly id: string;
  readonly userId: string;
  readonly clientId: string;
  readonly clientName: string;
  readonly organizationId: string;
  readonly scopes: readonly McpScope[];
  readonly refreshHash: string;
  readonly previousRefreshHash: string | null;
  readonly refreshExpiresAt: Date;
  readonly createdAt: Date;
  readonly revokedAt: Date | null;
}

export interface GrantRotation {
  readonly presentedHash: string;
  readonly nextHash: string;
  readonly nextExpiresAt: Date;
  readonly now: Date;
}

export interface GrantUsageRecord {
  readonly grantId: string;
  readonly lastUsedAt: Date | null;
}

export interface TokenWindowRecord {
  readonly startedAt: Date;
  readonly count: number;
}

export interface TokenCharge {
  readonly now: Date;
  readonly cost: number;
  readonly expiredUntil: Date;
  readonly maxCountBeforeCharge: number;
}

export interface NewAssetRecord {
  readonly organizationId: string;
  readonly projectId: string;
  readonly uploadedById: string;
  readonly purpose: AssetPurpose;
  readonly provider: StorageProviderId;
  readonly storageKey: string;
  readonly url: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly width: number;
  readonly height: number;
}

export type ThumbnailAssetRecord = Omit<NewAssetRecord, "purpose">;

export interface AssetRecord extends NewAssetRecord {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface AssetScopeQuery {
  readonly organizationId: string;
  readonly projectId: string | null;
}

export type AssetIdFilter =
  | { readonly kind: "all" }
  | { readonly kind: "in"; readonly ids: readonly string[] }
  | { readonly kind: "not-in"; readonly ids: readonly string[] };

export interface AssetPageQuery extends AssetScopeQuery {
  readonly mimeTypes: readonly string[];
  readonly uploadedById: string | null;
  readonly ids: AssetIdFilter;
  readonly sort: AssetSort;
  readonly offset: number;
  readonly limit: number;
}

export interface AssetPageRecord {
  readonly items: readonly AssetRecord[];
  readonly total: number;
  readonly totalBytes: number;
}

export interface AssetCountRecord {
  readonly key: string;
  readonly count: number;
}

export interface AssetFacetsRecord {
  readonly byProject: readonly AssetCountRecord[];
  readonly byUploader: readonly AssetCountRecord[];
  readonly byMimeType: readonly AssetCountRecord[];
  readonly total: number;
}

export interface RemixSourcesQuery {
  readonly projectId: string;
  readonly organizationId: string;
  readonly urls: readonly string[];
}

export interface AssetSearchQuery {
  readonly organizationId: string;
  readonly nameContains: string | null;
  readonly limit: number;
}
