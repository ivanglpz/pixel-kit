import type { PageRow, ProjectOp, ProjectRows } from "@/editor/document";
import type {
  AuthorRecord,
  CommitRevResult,
  InvitationAnswer,
  InvitationRecord,
  MemberRecord,
  MemberWithUserRecord,
  NewInvitationRecord,
  NewNotificationRecord,
  NewProjectRecord,
  NotificationContent,
  OrganizationRecord,
  NodesStoragePatch,
  ProjectDetailsPatch,
  ProjectListQuery,
  ProjectRecord,
  ProjectRevisionRecord,
  PublicProjectPageQuery,
  PublicProjectRecord,
  RowScope,
  UserRecord,
  VisibilityRecord,
  VisibilityWriteResult,
} from "./records";

export interface ProjectsRepository {
  create(input: NewProjectRecord): Promise<ProjectRecord>;
  findById(id: string): Promise<ProjectRecord | null>;
  findPublicById(id: string): Promise<PublicProjectRecord | null>;
  findRevision(id: string): Promise<ProjectRevisionRecord | null>;
  listByOrganization(
    organizationId: string,
    query: ProjectListQuery,
  ): Promise<readonly ProjectRecord[]>;
  listIdsByOrganization(organizationId: string): Promise<readonly string[]>;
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
  listPages(projectId: string): Promise<readonly PageRow[]>;
  applyOps(projectId: string, ops: readonly ProjectOp[]): Promise<void>;
  deleteForProjects(projectIds: readonly string[]): Promise<void>;
}

export interface UsersRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findPublicNames(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, AuthorRecord>>;
}

export interface OrganizationsRepository {
  create(input: {
    readonly name: string;
    readonly ownerId: string;
  }): Promise<OrganizationRecord>;
  findById(id: string): Promise<OrganizationRecord | null>;
  findPublicBySlug(slug: string): Promise<OrganizationRecord | null>;
  findNames(ids: readonly string[]): Promise<ReadonlyMap<string, string>>;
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
  renameOwned(
    organizationId: string,
    ownerId: string,
    name: string,
  ): Promise<OrganizationRecord | null>;
  updateVisibility(
    organizationId: string,
    visibility: VisibilityRecord,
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

export interface Database {
  readonly users: UsersRepository;
  readonly organizations: OrganizationsRepository;
  readonly projects: ProjectsRepository;
  readonly documents: DocumentRepository;
  readonly invitations: InvitationsRepository;
  readonly notifications: NotificationsRepository;
  transaction<T>(work: (tx: Repositories) => Promise<T>): Promise<T>;
}

export type Repositories = Omit<Database, "transaction">;
