import { readProjectPrompt } from "@/domain/project-prompt";
import { Types } from "mongoose";
import {
  type AuthorRecord,
  type CommitRevResult,
  type NewProjectRecord,
  type NodesStoragePatch,
  type ProjectDetailsPatch,
  type OrganizationLinkRecord,
  type ProjectListQuery,
  type ProjectRecord,
  type ProjectRevisionRecord,
  type ProjectSlugWriteResult,
  type ProjectStorage,
  type PublicProjectPageQuery,
  type PublicProjectRecord,
} from "@/db/ports/records";
import type { ProjectsRepository } from "@/db/ports/repositories";
import { Organization } from "./schemas/organizations";
import { Project } from "./schemas/projects";
import { ShareSlug } from "./schemas/shareSlugs";
import { UserSchema } from "./schemas/users";
import { escapeRegExp } from "@/utils/regex";
import { rethrowAsSlugConflict, retryOutsideTransaction } from "./duplicateKey";
import { claimFreeSlug, claimSlug } from "./shareSlugs";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

const PROJECT_FIELDS =
  "name slug organization createdBy previewUrl coverPageId version rev lastChangeId storage schemaVersion currentPageId mode isPublic guestImportId prompt createdAt updatedAt";

const REVISION_FIELDS = "rev storage isPublic";

const DEFAULT_VERSION = 1;

const DEFAULT_MODE = "DESIGN_MODE";

interface StoredProject {
  readonly _id: Types.ObjectId;
  readonly name: string;
  readonly slug?: string | null;
  readonly organization: Types.ObjectId;
  readonly createdBy: Types.ObjectId;
  readonly previewUrl?: string;
  readonly coverPageId?: string | null;
  readonly version?: number;
  readonly rev?: number;
  readonly lastChangeId?: string | null;
  readonly storage?: string;
  readonly schemaVersion?: number;
  readonly currentPageId?: string | null;
  readonly mode?: string;
  readonly isPublic?: boolean;
  readonly guestImportId?: string | null;
  readonly prompt?: string;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;
}

interface CommittedRevision {
  readonly rev?: number;
  readonly updatedAt: Date;
}

type StoredProjectName = Pick<StoredProject, "_id" | "name">;

type StoredRevision = Pick<StoredProject, "rev" | "storage" | "isPublic">;

interface StoredAuthor {
  readonly fullName?: unknown;
  readonly photoUrl?: unknown;
}

interface StoredOrganizationLink {
  readonly name?: unknown;
  readonly isPublic?: unknown;
  readonly slug?: unknown;
}

function readStoredRev(rev: number | undefined): number {
  return typeof rev === "number" ? rev : 0;
}

function readStorage(storage: string | undefined): ProjectStorage {
  return storage === "nodes" ? "nodes" : "legacy";
}

function readCoverPageId(value: string | null | undefined): string | null {
  return typeof value === "string" ? value : null;
}

function readOptionalNumber(value: number | undefined): number | null {
  return typeof value === "number" ? value : null;
}

function readOptionalText(value: string | null | undefined): string | null {
  return typeof value === "string" ? value : null;
}

function readOptionalDate(value: Date | undefined): Date | null {
  return value instanceof Date ? value : null;
}

function toProjectRecord(row: StoredProject): ProjectRecord {
  return {
    id: row._id.toString(),
    name: row.name,
    slug: readOptionalText(row.slug),
    organizationId: String(row.organization),
    createdById: String(row.createdBy),
    previewUrl: readOptionalText(row.previewUrl),
    coverPageId: readCoverPageId(row.coverPageId),
    version: readOptionalNumber(row.version) ?? DEFAULT_VERSION,
    rev: readStoredRev(row.rev),
    lastChangeId: row.lastChangeId ?? null,
    storage: readStorage(row.storage),
    schemaVersion: readOptionalNumber(row.schemaVersion),
    currentPageId: row.currentPageId ?? null,
    mode: readOptionalText(row.mode) ?? DEFAULT_MODE,
    isPublic: row.isPublic === true,
    guestImportId: row.guestImportId ?? null,
    prompt: readProjectPrompt(row.prompt),
    createdAt: readOptionalDate(row.createdAt),
    updatedAt: readOptionalDate(row.updatedAt),
  };
}

function toNullableRecord(row: StoredProject | null): ProjectRecord | null {
  return row === null ? null : toProjectRecord(row);
}

function toStoredInput(input: NewProjectRecord, slug: string) {
  return {
    name: input.name,
    slug,
    organization: input.organizationId,
    createdBy: input.createdById,
    previewUrl: input.previewUrl,
    version: input.version,
    mode: input.mode,
    storage: input.storage,
    currentPageId: input.currentPageId,
    isPublic: input.isPublic,
    guestImportId: input.guestImportId,
    prompt: input.prompt,
  };
}

function toAuthor(row: StoredAuthor | null): AuthorRecord | null {
  if (row === null || typeof row.fullName !== "string") return null;
  return {
    fullName: row.fullName,
    photoUrl: typeof row.photoUrl === "string" ? row.photoUrl : null,
  };
}

function toOrganizationLink(
  row: StoredOrganizationLink | null,
): OrganizationLinkRecord | null {
  if (row === null || row.isPublic !== true || typeof row.slug !== "string") {
    return null;
  }
  return {
    name: typeof row.name === "string" ? row.name : "",
    slug: row.slug,
  };
}

function toNameMap(
  rows: readonly StoredProjectName[],
): ReadonlyMap<string, string> {
  return new Map(rows.map((row) => [row._id.toString(), row.name]));
}

function revFilter(id: string, baseRev: number) {
  return baseRev === 0
    ? { _id: id, $or: [{ rev: 0 }, { rev: { $exists: false } }] }
    : { _id: id, rev: baseRev };
}

export function detailFields(
  patch: ProjectDetailsPatch,
): Readonly<Record<string, unknown>> {
  const cover =
    patch.coverPage.kind === "set"
      ? { coverPageId: patch.coverPage.pageId }
      : {};
  return {
    ...Object.fromEntries(
      [
        ["name", patch.name],
        ["previewUrl", patch.previewUrl],
        ["isPublic", patch.isPublic],
        ["prompt", patch.prompt],
      ].filter(([, value]) => value !== null),
    ),
    ...cover,
  };
}

function touchesTimestamps(patch: ProjectDetailsPatch): boolean {
  return patch.name !== null || patch.isPublic !== null;
}

function nameFilter(nameContains: string | null) {
  return nameContains === null
    ? {}
    : { name: { $regex: escapeRegExp(nameContains), $options: "i" } };
}

function afterPublicCursor(after: PublicProjectPageQuery["after"]) {
  if (after === null) return {};
  return {
    $or: [
      { updatedAt: { $lt: after.updatedAt } },
      { updatedAt: after.updatedAt, _id: { $lt: after.id } },
    ],
  };
}

async function setFields(
  session: MongoSession,
  id: string,
  fields: Readonly<Record<string, unknown>>,
  timestamps: boolean,
): Promise<ProjectRecord | null> {
  const row = await Project.findOneAndUpdate(
    { _id: id },
    { $set: fields },
    { new: true, timestamps, ...sessionOptions(session) },
  )
    .select(PROJECT_FIELDS)
    .lean<StoredProject>();
  return toNullableRecord(row);
}

function findProjectById(session: MongoSession) {
  return async (id: string): Promise<ProjectRecord | null> => {
    const row = await Project.findById(id)
      .session(session)
      .select(PROJECT_FIELDS)
      .lean<StoredProject>();
    return toNullableRecord(row);
  };
}

function createProject(session: MongoSession) {
  return async (input: NewProjectRecord): Promise<ProjectRecord> => {
    const id = new Types.ObjectId();
    const slug = await claimFreeSlug(
      session,
      {
        kind: "project",
        scope: input.organizationId,
        slugBase: input.slugBase,
        targetId: id.toString(),
      },
      async (candidate) =>
        (await Project.exists({
          organization: new Types.ObjectId(input.organizationId),
          slug: candidate,
        }).session(session)) !== null,
    );
    const created = await rethrowAsSlugConflict(() =>
      Project.create(
        [{ _id: id, ...toStoredInput(input, slug) }],
        sessionOptions(session),
      ),
    );
    return toProjectRecord(firstCreated(created).toObject());
  };
}

function findPublicById(session: MongoSession) {
  return async (id: string): Promise<PublicProjectRecord | null> => {
    const row = await Project.findOne({ _id: id, isPublic: true })
      .session(session)
      .select(PROJECT_FIELDS)
      .lean<StoredProject>();
    if (row === null) return null;
    const [author, organization] = await Promise.all([
      UserSchema.findById(row.createdBy)
        .session(session)
        .select("fullName photoUrl -_id")
        .lean<StoredAuthor>(),
      Organization.findById(row.organization)
        .session(session)
        .select("name slug isPublic -_id")
        .lean<StoredOrganizationLink>(),
    ]);
    return {
      project: toProjectRecord(row),
      author: toAuthor(author),
      publicOrganization: toOrganizationLink(organization),
      organizationSlug:
        organization !== null && typeof organization.slug === "string"
          ? organization.slug
          : null,
    };
  };
}

function findBySlug(session: MongoSession) {
  return async (
    organizationId: string,
    slug: string,
  ): Promise<ProjectRecord | null> => {
    const row = await Project.findOne({
      organization: new Types.ObjectId(organizationId),
      slug,
    })
      .session(session)
      .select(PROJECT_FIELDS)
      .lean<StoredProject>();
    return toNullableRecord(row);
  };
}

function claimCurrentSlug(session: MongoSession, current: ProjectRecord) {
  return current.slug === null
    ? Promise.resolve()
    : claimSlug(session, {
        kind: "project",
        scope: current.organizationId,
        slug: current.slug,
        targetId: current.id,
      });
}

async function isSlugHeldByAnother(
  session: MongoSession,
  current: ProjectRecord,
  slug: string,
): Promise<boolean> {
  const holder = await findBySlug(session)(current.organizationId, slug);
  return holder !== null && holder.id !== current.id;
}

function setSlug(session: MongoSession) {
  return async (id: string, slug: string): Promise<ProjectSlugWriteResult> =>
    rethrowAsSlugConflict(async () => {
      const current = await findProjectById(session)(id);
      if (current === null) return { kind: "not-found" };
      if (await isSlugHeldByAnother(session, current, slug)) {
        return { kind: "slug-taken" };
      }
      const claim = await claimSlug(session, {
        kind: "project",
        scope: current.organizationId,
        slug,
        targetId: id,
      });
      if (claim.kind === "taken") return { kind: "slug-taken" };
      await claimCurrentSlug(session, current);
      const updated = await setFields(session, id, { slug }, false);
      return updated === null
        ? { kind: "not-found" }
        : { kind: "updated", project: updated };
    });
}

function releaseUnusedClaim(
  session: MongoSession,
  current: ProjectRecord,
  slug: string,
) {
  return ShareSlug.deleteOne(
    {
      kind: "project",
      scope: current.organizationId,
      slug,
      targetId: new Types.ObjectId(current.id),
    },
    sessionOptions(session),
  );
}

async function assignFreeSlug(
  session: MongoSession,
  current: ProjectRecord,
  slugBase: string,
): Promise<ProjectRecord | null> {
  const slug = await claimFreeSlug(
    session,
    {
      kind: "project",
      scope: current.organizationId,
      slugBase,
      targetId: current.id,
    },
    async (candidate) =>
      (await Project.exists({
        organization: new Types.ObjectId(current.organizationId),
        slug: candidate,
      }).session(session)) !== null,
  );
  const row = await Project.findOneAndUpdate(
    { _id: current.id, slug: { $not: { $type: "string" } } },
    { $set: { slug } },
    { new: true, timestamps: false, ...sessionOptions(session) },
  )
    .select(PROJECT_FIELDS)
    .lean<StoredProject>();
  if (row !== null) return toProjectRecord(row);
  await releaseUnusedClaim(session, current, slug);
  return findProjectById(session)(current.id);
}

function ensureSlug(session: MongoSession) {
  return async (
    id: string,
    slugBase: string,
  ): Promise<ProjectRecord | null> => {
    const current = await findProjectById(session)(id);
    if (current === null || current.slug !== null) return current;
    return retryOutsideTransaction(session, () =>
      assignFreeSlug(session, current, slugBase),
    );
  };
}

function listWithoutSlug(session: MongoSession) {
  return async (): Promise<readonly ProjectRecord[]> => {
    const rows = await Project.find({ slug: { $not: { $type: "string" } } })
      .session(session)
      .select(PROJECT_FIELDS)
      .sort({ createdAt: 1, _id: 1 })
      .lean<StoredProject[]>();
    return rows.map(toProjectRecord);
  };
}

function findRevision(session: MongoSession) {
  return async (id: string): Promise<ProjectRevisionRecord | null> => {
    const row = await Project.findById(id)
      .session(session)
      .select(REVISION_FIELDS)
      .lean<StoredRevision>();
    if (row === null) return null;
    return {
      rev: readStoredRev(row.rev),
      storage: readStorage(row.storage),
      isPublic: row.isPublic === true,
    };
  };
}

function listByOrganization(session: MongoSession) {
  return async (
    organizationId: string,
    query: ProjectListQuery,
  ): Promise<readonly ProjectRecord[]> => {
    const sorted = Project.find({
      organization: new Types.ObjectId(organizationId),
      ...nameFilter(query.nameContains),
    })
      .session(session)
      .select(PROJECT_FIELDS)
      .sort({ updatedAt: -1, _id: -1 })
      .skip(query.offset);
    const limited = query.limit === null ? sorted : sorted.limit(query.limit);
    const rows = await limited.lean<StoredProject[]>();
    return rows.map(toProjectRecord);
  };
}

function listIdsByOrganization(session: MongoSession) {
  return async (organizationId: string): Promise<readonly string[]> => {
    const ids = await Project.find({ organization: organizationId })
      .session(session)
      .distinct("_id");
    return ids.map(String);
  };
}

function findNames(session: MongoSession) {
  return async (
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, string>> => {
    const rows = await Project.find({
      _id: { $in: [...new Set(ids)].map((id) => new Types.ObjectId(id)) },
    })
      .session(session)
      .select("name")
      .lean<StoredProjectName[]>();
    return toNameMap(rows);
  };
}

function listNamesByOrganization(session: MongoSession) {
  return async (
    organizationId: string,
  ): Promise<ReadonlyMap<string, string>> => {
    const rows = await Project.find({
      organization: new Types.ObjectId(organizationId),
    })
      .session(session)
      .select("name")
      .lean<StoredProjectName[]>();
    return toNameMap(rows);
  };
}

function listPublicByOrganization(session: MongoSession) {
  return async (
    organizationId: string,
    query: PublicProjectPageQuery,
  ): Promise<readonly ProjectRecord[]> => {
    const rows = await Project.find({
      organization: organizationId,
      isPublic: true,
      ...afterPublicCursor(query.after),
    })
      .session(session)
      .select(PROJECT_FIELDS)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(query.limit)
      .lean<StoredProject[]>();
    return rows.map(toProjectRecord);
  };
}

function countPublicByOrganization(session: MongoSession) {
  return (organizationId: string): Promise<number> =>
    Project.countDocuments({
      organization: organizationId,
      isPublic: true,
    }).session(session);
}

function findByGuestImport(session: MongoSession) {
  return async (
    userId: string,
    guestImportId: string,
  ): Promise<ProjectRecord | null> => {
    const row = await Project.findOne({ createdBy: userId, guestImportId })
      .session(session)
      .select(PROJECT_FIELDS)
      .lean<StoredProject>();
    return toNullableRecord(row);
  };
}

function renameProject(session: MongoSession) {
  return (id: string, name: string): Promise<ProjectRecord | null> =>
    setFields(session, id, { name }, true);
}

function updateDetails(session: MongoSession) {
  return async (
    id: string,
    patch: ProjectDetailsPatch,
  ): Promise<ProjectRecord | null> => {
    const fields = detailFields(patch);
    if (Object.keys(fields).length === 0) return findProjectById(session)(id);
    return setFields(session, id, fields, touchesTimestamps(patch));
  };
}

function markNodesStorage(session: MongoSession) {
  return (
    id: string,
    patch: NodesStoragePatch,
  ): Promise<ProjectRecord | null> =>
    setFields(
      session,
      id,
      {
        storage: "nodes",
        currentPageId: patch.currentPageId,
        schemaVersion: patch.schemaVersion,
      },
      true,
    );
}

function commitRev(session: MongoSession) {
  return async (
    id: string,
    baseRev: number,
    changeId: string,
    currentPageId: string | null,
  ): Promise<CommitRevResult> => {
    const saved = await Project.findOneAndUpdate(
      revFilter(id, baseRev),
      { $inc: { rev: 1 }, $set: { currentPageId, lastChangeId: changeId } },
      {
        new: true,
        ...sessionOptions(session),
        projection: { updatedAt: 1, rev: 1 },
      },
    ).lean<CommittedRevision>();
    if (saved !== null) {
      return {
        kind: "applied",
        rev: readStoredRev(saved.rev),
        updatedAt: saved.updatedAt,
      };
    }

    const current = await Project.findById(id)
      .session(session)
      .select("rev")
      .lean<Pick<StoredProject, "rev">>();
    return {
      kind: "conflict",
      rev: current === null ? 0 : readStoredRev(current.rev),
    };
  };
}

function removeMany(session: MongoSession) {
  return async (ids: readonly string[]): Promise<number> => {
    const deleted = await Project.deleteMany(
      { _id: { $in: ids } },
      sessionOptions(session),
    );
    return deleted.deletedCount;
  };
}

function removeByOrganization(session: MongoSession) {
  return async (organizationId: string): Promise<number> => {
    const deleted = await Project.deleteMany(
      { organization: organizationId },
      sessionOptions(session),
    );
    return deleted.deletedCount;
  };
}

export function createMongoProjects(session: MongoSession): ProjectsRepository {
  return {
    create: createProject(session),
    findById: findProjectById(session),
    findPublicById: findPublicById(session),
    findBySlug: findBySlug(session),
    setSlug: setSlug(session),
    ensureSlug: ensureSlug(session),
    listWithoutSlug: listWithoutSlug(session),
    findRevision: findRevision(session),
    listByOrganization: listByOrganization(session),
    listIdsByOrganization: listIdsByOrganization(session),
    findNames: findNames(session),
    listNamesByOrganization: listNamesByOrganization(session),
    listPublicByOrganization: listPublicByOrganization(session),
    countPublicByOrganization: countPublicByOrganization(session),
    findByGuestImport: findByGuestImport(session),
    rename: renameProject(session),
    updateDetails: updateDetails(session),
    markNodesStorage: markNodesStorage(session),
    commitRev: commitRev(session),
    deleteMany: removeMany(session),
    deleteByOrganization: removeByOrganization(session),
  };
}
