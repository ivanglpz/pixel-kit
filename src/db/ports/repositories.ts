import type { PageRow, ProjectOp, ProjectRows } from "@/editor/document";
import type { StorageObjectRef } from "@/domain/assets";
import type { OAuthProvider } from "@/domain/oauth";
import type {
  AccessTokenRecord,
  AgentAuditQuery,
  AgentAuditRecord,
  AgentEditRecord,
  AgentEditSummaryRecord,
  NewAgentAuditRecord,
  AccountRecord,
  AssetFacetsRecord,
  AssetPageQuery,
  AssetPageRecord,
  AssetRecord,
  AssetScopeQuery,
  AssetSearchQuery,
  AuthorRecord,
  AuthorizationCodeRecord,
  ChargedTokenRecord,
  GrantRecord,
  GrantRotation,
  GrantUsageRecord,
  NewAuthorizationCodeRecord,
  NewGrantRecord,
  NewGrantTokenRecord,
  OAuthClientRecord,
  CommitRevResult,
  ImageLayerRecord,
  InvitationAnswer,
  InvitationRecord,
  MemberRecord,
  MemberWithUserRecord,
  NewAccessTokenRecord,
  NewAssetRecord,
  NewUserRecord,
  OAuthAccountRecord,
  OAuthLinkResult,
  ThumbnailAssetRecord,
  NewInvitationRecord,
  NewNotificationRecord,
  NewOrganizationRecord,
  NewProjectRecord,
  NewSlugClaim,
  NotificationContent,
  OrganizationRecord,
  ProfilePatch,
  NodesStoragePatch,
  ProjectDetailsPatch,
  ProjectListQuery,
  ProjectRecord,
  ProjectRevisionRecord,
  ProjectSlugWriteResult,
  PublicProjectPageQuery,
  PublicProjectRecord,
  RemixSourcesQuery,
  RowScope,
  SlugClaimRecord,
  SlugClaimResult,
  SlugClaimTarget,
  TokenCharge,
  TokenWindowRecord,
  UserRecord,
  VariableCollectionFields,
  VariableCollectionRecord,
  VisibilityRecord,
  VisibilityWriteResult,
} from "./records";

export interface ProjectsRepository {
  create(input: NewProjectRecord): Promise<ProjectRecord>;
  findById(id: string): Promise<ProjectRecord | null>;
  findPublicById(id: string): Promise<PublicProjectRecord | null>;
  findBySlug(
    organizationId: string,
    slug: string,
  ): Promise<ProjectRecord | null>;
  setSlug(id: string, slug: string): Promise<ProjectSlugWriteResult>;
  ensureSlug(id: string, slugBase: string): Promise<ProjectRecord | null>;
  listWithoutSlug(): Promise<readonly ProjectRecord[]>;
  findRevision(id: string): Promise<ProjectRevisionRecord | null>;
  listByOrganization(
    organizationId: string,
    query: ProjectListQuery,
  ): Promise<readonly ProjectRecord[]>;
  listIdsByOrganization(organizationId: string): Promise<readonly string[]>;
  findNames(ids: readonly string[]): Promise<ReadonlyMap<string, string>>;
  listNamesByOrganization(
    organizationId: string,
  ): Promise<ReadonlyMap<string, string>>;
  listPublicByOrganization(
    organizationId: string,
    query: PublicProjectPageQuery,
  ): Promise<readonly ProjectRecord[]>;
  countPublicByOrganization(organizationId: string): Promise<number>;
  findByGuestImport(
    userId: string,
    guestImportId: string,
  ): Promise<ProjectRecord | null>;
  rename(id: string, name: string): Promise<ProjectRecord | null>;
  updateDetails(
    id: string,
    patch: ProjectDetailsPatch,
  ): Promise<ProjectRecord | null>;
  markNodesStorage(
    id: string,
    patch: NodesStoragePatch,
  ): Promise<ProjectRecord | null>;
  commitRev(
    id: string,
    baseRev: number,
    changeId: string,
    currentPageId: string | null,
  ): Promise<CommitRevResult>;
  deleteMany(ids: readonly string[]): Promise<number>;
  deleteByOrganization(organizationId: string): Promise<number>;
}

export interface DocumentRepository {
  readRows(projectId: string, scope: RowScope): Promise<ProjectRows>;
  findNodePageIds(
    projectId: string,
    nodeIds: readonly string[],
  ): Promise<readonly string[]>;
  listPages(projectId: string): Promise<readonly PageRow[]>;
  listImageLayers(
    projectIds: readonly string[],
  ): Promise<readonly ImageLayerRecord[]>;
  applyOps(projectId: string, ops: readonly ProjectOp[]): Promise<void>;
  deleteForProjects(projectIds: readonly string[]): Promise<void>;
}

export interface UsersRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findAccountById(id: string): Promise<AccountRecord | null>;
  findAccountByEmail(email: string): Promise<AccountRecord | null>;
  findAccountByOAuth(
    account: OAuthAccountRecord,
  ): Promise<AccountRecord | null>;
  create(input: NewUserRecord): Promise<UserRecord>;
  linkOAuthAccount(
    userId: string,
    account: OAuthAccountRecord,
  ): Promise<OAuthLinkResult>;
  fillOAuthAccountEmail(
    userId: string,
    account: OAuthAccountRecord,
  ): Promise<void>;
  unlinkOAuthAccountUnlessLast(
    userId: string,
    provider: OAuthProvider,
  ): Promise<AccountRecord | null>;
  updateProfile(
    userId: string,
    patch: ProfilePatch,
  ): Promise<AccountRecord | null>;
  setPhotoUrl(userId: string, photoUrl: string | null): Promise<boolean>;
  findPublicNames(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, AuthorRecord>>;
}

export interface OrganizationsRepository {
  create(input: NewOrganizationRecord): Promise<OrganizationRecord>;
  findById(id: string): Promise<OrganizationRecord | null>;
  findBySlug(slug: string): Promise<OrganizationRecord | null>;
  findPublicBySlug(slug: string): Promise<OrganizationRecord | null>;
  ensureSlug(id: string, slugBase: string): Promise<OrganizationRecord | null>;
  listWithoutSlug(): Promise<readonly OrganizationRecord[]>;
  findNames(ids: readonly string[]): Promise<ReadonlyMap<string, string>>;
  listByIds(ids: readonly string[]): Promise<readonly OrganizationRecord[]>;
  listForUser(userId: string): Promise<readonly OrganizationRecord[]>;
  listMembers(organizationId: string): Promise<readonly MemberWithUserRecord[]>;
  listPublicSlugs(limit: number): Promise<readonly string[]>;
  addMember(organizationId: string, member: MemberRecord): Promise<boolean>;
  updateMemberRole(
    organizationId: string,
    userId: string,
    role: string,
  ): Promise<boolean>;
  removeMember(organizationId: string, userId: string): Promise<boolean>;
  rename(
    organizationId: string,
    name: string,
  ): Promise<OrganizationRecord | null>;
  updateVisibility(
    organizationId: string,
    visibility: VisibilityRecord,
    now: Date,
  ): Promise<VisibilityWriteResult>;
  delete(organizationId: string): Promise<OrganizationRecord | null>;
}

export interface InvitationsRepository {
  create(input: NewInvitationRecord): Promise<InvitationRecord>;
  findById(id: string): Promise<InvitationRecord | null>;
  listPendingByOrganization(
    organizationId: string,
  ): Promise<readonly InvitationRecord[]>;
  listPendingForEmail(
    email: string,
    now: Date,
  ): Promise<readonly InvitationRecord[]>;
  hasPending(
    organizationId: string,
    email: string,
    now: Date,
  ): Promise<boolean>;
  cancelExpired(
    organizationId: string,
    email: string,
    now: Date,
  ): Promise<void>;
  answer(id: string, status: InvitationAnswer): Promise<boolean>;
}

export interface NotificationsRepository {
  create(input: NewNotificationRecord): Promise<void>;
  replaceForReference(
    userId: string,
    referenceId: string,
    content: NotificationContent,
  ): Promise<void>;
  deleteForReference(referenceId: string): Promise<void>;
}

export interface VariablesRepository {
  listByOrganization(
    organizationId: string,
  ): Promise<readonly VariableCollectionRecord[]>;
  findFirst(
    organizationId: string,
    collectionId: string | null,
  ): Promise<VariableCollectionRecord | null>;
  insertIfNameFree(collection: VariableCollectionRecord): Promise<void>;
  replaceAtRev(
    organizationId: string,
    collectionId: string,
    rev: number,
    fields: VariableCollectionFields,
  ): Promise<boolean>;
  deleteForOrganization(organizationId: string): Promise<void>;
}

export interface AccessTokensRepository {
  listActive(userId: string): Promise<readonly AccessTokenRecord[]>;
  countActive(userId: string): Promise<number>;
  create(input: NewAccessTokenRecord): Promise<AccessTokenRecord>;
  revoke(userId: string, tokenId: string, now: Date): Promise<boolean>;
  chargeLiveWindow(
    hash: string,
    charge: TokenCharge,
  ): Promise<ChargedTokenRecord | null>;
  restartExpiredWindow(
    hash: string,
    charge: TokenCharge,
  ): Promise<ChargedTokenRecord | null>;
  findWindow(hash: string, now: Date): Promise<TokenWindowRecord | null>;
  createForGrant(input: NewGrantTokenRecord): Promise<void>;
  revokeForGrant(grantId: string, now: Date): Promise<void>;
  revokeByHash(hash: string, now: Date): Promise<void>;
  lastUsedByGrant(
    grantIds: readonly string[],
  ): Promise<readonly GrantUsageRecord[]>;
}

export interface OAuthRepository {
  createClient(input: OAuthClientRecord): Promise<void>;
  findClient(clientId: string): Promise<OAuthClientRecord | null>;
  createCode(input: NewAuthorizationCodeRecord): Promise<void>;
  consumeCode(hash: string, now: Date): Promise<AuthorizationCodeRecord | null>;
  createGrant(input: NewGrantRecord): Promise<GrantRecord>;
  findGrantByRefresh(hash: string): Promise<GrantRecord | null>;
  rotateRefresh(rotation: GrantRotation): Promise<GrantRecord | null>;
  revokeGrant(grantId: string, now: Date): Promise<void>;
  revokeGrantForUser(
    userId: string,
    grantId: string,
    now: Date,
  ): Promise<boolean>;
  listActiveGrants(userId: string): Promise<readonly GrantRecord[]>;
}

export interface AgentAuditRepository {
  insert(input: NewAgentAuditRecord): Promise<void>;
  listByUser(query: AgentAuditQuery): Promise<readonly AgentAuditRecord[]>;
}

export interface AgentEditsRepository {
  saveLatest(input: AgentEditRecord): Promise<void>;
  findSummary(projectId: string): Promise<AgentEditSummaryRecord | null>;
  findUndoJson(projectId: string, rev: number): Promise<string | null>;
}

export interface AssetsRepository {
  insert(id: string, input: NewAssetRecord): Promise<AssetRecord>;
  insertMany(inputs: readonly NewAssetRecord[]): Promise<void>;
  upsertThumbnail(input: ThumbnailAssetRecord): Promise<void>;
  listPage(query: AssetPageQuery): Promise<AssetPageRecord>;
  listInScope(scope: AssetScopeQuery): Promise<readonly AssetRecord[]>;
  facets(scope: AssetScopeQuery): Promise<AssetFacetsRecord>;
  findUploads(ids: readonly string[]): Promise<readonly AssetRecord[]>;
  listByProject(projectId: string): Promise<readonly AssetRecord[]>;
  findRemixSources(query: RemixSourcesQuery): Promise<readonly AssetRecord[]>;
  search(query: AssetSearchQuery): Promise<readonly AssetRecord[]>;
  findStorageObjectsInUse(
    refs: readonly StorageObjectRef[],
  ): Promise<readonly StorageObjectRef[]>;
  deleteMany(ids: readonly string[]): Promise<void>;
  deleteByProject(projectId: string): Promise<void>;
}

export interface ShareSlugsRepository {
  claim(input: NewSlugClaim): Promise<SlugClaimResult>;
  resolve(target: SlugClaimTarget): Promise<SlugClaimRecord | null>;
  releaseProjectSlugs(projectIds: readonly string[]): Promise<void>;
}

export interface Database {
  readonly users: UsersRepository;
  readonly organizations: OrganizationsRepository;
  readonly projects: ProjectsRepository;
  readonly documents: DocumentRepository;
  readonly invitations: InvitationsRepository;
  readonly notifications: NotificationsRepository;
  readonly variables: VariablesRepository;
  readonly accessTokens: AccessTokensRepository;
  readonly agentAudit: AgentAuditRepository;
  readonly agentEdits: AgentEditsRepository;
  readonly oauth: OAuthRepository;
  readonly assets: AssetsRepository;
  readonly slugs: ShareSlugsRepository;
  transaction<T>(work: (tx: Repositories) => Promise<T>): Promise<T>;
}

export type Repositories = Omit<Database, "transaction">;
