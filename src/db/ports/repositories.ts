import type { PageRow, ProjectOp, ProjectRows } from "@/editor/document";
import type {
  CommitRevResult,
  NewProjectRecord,
  NodesStoragePatch,
  ProjectDetailsPatch,
  ProjectListQuery,
  ProjectRecord,
  ProjectRevisionRecord,
  PublicProjectRecord,
  RowScope,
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
}

export interface DocumentRepository {
  readRows(projectId: string, scope: RowScope): Promise<ProjectRows>;
  listPages(projectId: string): Promise<readonly PageRow[]>;
  applyOps(projectId: string, ops: readonly ProjectOp[]): Promise<void>;
  deleteForProjects(projectIds: readonly string[]): Promise<void>;
}

export interface Database {
  readonly projects: ProjectsRepository;
  readonly documents: DocumentRepository;
  transaction<T>(work: (tx: Repositories) => Promise<T>): Promise<T>;
}

export type Repositories = Omit<Database, "transaction">;
