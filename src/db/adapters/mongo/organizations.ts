import { Types } from "mongoose";
import type {
  MemberRecord,
  MemberWithUserRecord,
  NewOrganizationRecord,
  OrganizationRecord,
  VisibilityRecord,
  VisibilityWriteResult,
} from "@/db/ports/records";
import type { OrganizationsRepository } from "@/db/ports/repositories";
import { Organization } from "./schemas/organizations";
import { ShareSlug } from "./schemas/shareSlugs";
import { UserSchema } from "./schemas/users";
import { rethrowAsSlugConflict, retryOutsideTransaction } from "./duplicateKey";
import { claimFreeSlug, claimSlug } from "./shareSlugs";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

const ORGANIZATION_FIELDS =
  "name members isPublic slug slugChangeCount slugChangedAt description websiteUrl";

interface StoredMember {
  readonly user: Types.ObjectId;
  readonly role: string;
}

interface StoredOrganization {
  readonly _id: Types.ObjectId;
  readonly name?: unknown;
  readonly members?: readonly StoredMember[];
  readonly isPublic?: unknown;
  readonly slug?: unknown;
  readonly slugChangeCount?: unknown;
  readonly slugChangedAt?: unknown;
  readonly description?: unknown;
  readonly websiteUrl?: unknown;
}

interface StoredOrganizationName {
  readonly _id: Types.ObjectId;
  readonly name: string;
}

interface StoredMemberUser {
  readonly _id: Types.ObjectId;
  readonly fullName: string;
  readonly email: string;
  readonly photoUrl?: string | null;
}

function readOptionalText(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function toMemberRecord(member: StoredMember): MemberRecord {
  return { userId: member.user.toString(), role: member.role };
}

function toOrganizationRecord(row: StoredOrganization): OrganizationRecord {
  return {
    id: row._id.toString(),
    name: typeof row.name === "string" ? row.name : "",
    members: (row.members ?? []).map(toMemberRecord),
    isPublic: row.isPublic === true,
    slug: readOptionalText(row.slug),
    slugChangeCount:
      typeof row.slugChangeCount === "number" ? row.slugChangeCount : 0,
    slugChangedAt: row.slugChangedAt instanceof Date ? row.slugChangedAt : null,
    description: readOptionalText(row.description),
    websiteUrl: readOptionalText(row.websiteUrl),
  };
}

function toNullableRecord(
  row: StoredOrganization | null,
): OrganizationRecord | null {
  return row === null ? null : toOrganizationRecord(row);
}

function toMemberWithUser(
  member: StoredMember,
  users: ReadonlyMap<string, StoredMemberUser>,
): MemberWithUserRecord | null {
  const user = users.get(member.user.toString());
  if (user === undefined) return null;
  return {
    userId: user._id.toString(),
    role: member.role,
    fullName: user.fullName,
    email: user.email,
    photoUrl: typeof user.photoUrl === "string" ? user.photoUrl : null,
  };
}

function toVisibilityUpdate(
  visibility: VisibilityRecord,
  slugChange: SlugChange,
) {
  const optional = {
    description: visibility.description,
    websiteUrl: visibility.websiteUrl,
  };
  const entries = Object.entries(optional);
  return {
    $set: {
      isPublic: visibility.isPublic,
      slug: visibility.slug,
      ...slugChange.fields,
      ...Object.fromEntries(entries.filter(([, value]) => value !== null)),
    },
    $unset: Object.fromEntries(
      entries.filter(([, value]) => value === null).map(([key]) => [key, 1]),
    ),
  };
}

interface SlugChange {
  readonly fields: Readonly<Record<string, unknown>>;
}

export function toSlugChange(
  current: OrganizationRecord,
  slug: string,
  now: Date,
): SlugChange {
  if (current.slug === null || current.slug === slug) return { fields: {} };
  return {
    fields: {
      slugChangeCount: current.slugChangeCount + 1,
      slugChangedAt: now,
    },
  };
}

async function isSlugTakenByAnother(
  session: MongoSession,
  organizationId: string,
  slug: string,
): Promise<boolean> {
  const existing = await Organization.exists({
    slug,
    _id: { $ne: organizationId },
  }).session(session);
  return existing !== null;
}

async function writeVisibility(
  session: MongoSession,
  organizationId: string,
  visibility: VisibilityRecord,
  slugChange: SlugChange,
): Promise<VisibilityWriteResult> {
  const row = await Organization.findByIdAndUpdate(
    organizationId,
    toVisibilityUpdate(visibility, slugChange),
    { new: true, runValidators: true, ...sessionOptions(session) },
  )
    .select(ORGANIZATION_FIELDS)
    .lean<StoredOrganization>();
  return row === null
    ? { kind: "not-found" }
    : { kind: "updated", organization: toOrganizationRecord(row) };
}

function createOrganization(session: MongoSession) {
  return async (input: NewOrganizationRecord): Promise<OrganizationRecord> => {
    const id = new Types.ObjectId();
    const slug = await claimFreeSlug(
      session,
      {
        kind: "organization",
        scope: "",
        slugBase: input.slugBase,
        targetId: id.toString(),
      },
      async (candidate) =>
        (await Organization.exists({ slug: candidate }).session(session)) !==
        null,
    );
    const created = await rethrowAsSlugConflict(() =>
      Organization.create(
        [
          {
            _id: id,
            name: input.name,
            slug,
            members: [
              { user: new Types.ObjectId(input.ownerId), role: "owner" },
            ],
          },
        ],
        sessionOptions(session),
      ),
    );
    return toOrganizationRecord(firstCreated(created).toObject());
  };
}

async function assignFreeSlug(
  session: MongoSession,
  current: OrganizationRecord,
  slugBase: string,
): Promise<OrganizationRecord | null> {
  const slug = await claimFreeSlug(
    session,
    {
      kind: "organization",
      scope: "",
      slugBase,
      targetId: current.id,
    },
    async (candidate) =>
      (await Organization.exists({ slug: candidate }).session(session)) !==
      null,
  );
  const row = await Organization.findOneAndUpdate(
    { _id: current.id, slug: { $not: { $type: "string" } } },
    { $set: { slug } },
    { new: true, timestamps: false, ...sessionOptions(session) },
  )
    .select(ORGANIZATION_FIELDS)
    .lean<StoredOrganization>();
  if (row !== null) return toOrganizationRecord(row);
  await ShareSlug.deleteOne(
    {
      kind: "organization",
      scope: "",
      slug,
      targetId: new Types.ObjectId(current.id),
    },
    sessionOptions(session),
  );
  return findById(session)(current.id);
}

function ensureSlug(session: MongoSession) {
  return async (
    id: string,
    slugBase: string,
  ): Promise<OrganizationRecord | null> => {
    const current = await findById(session)(id);
    if (current === null || current.slug !== null) return current;
    return retryOutsideTransaction(session, () =>
      assignFreeSlug(session, current, slugBase),
    );
  };
}

function listWithoutSlug(session: MongoSession) {
  return async (): Promise<readonly OrganizationRecord[]> => {
    const rows = await Organization.find({
      slug: { $not: { $type: "string" } },
    })
      .select(ORGANIZATION_FIELDS)
      .sort({ _id: 1 })
      .session(session)
      .lean<StoredOrganization[]>();
    return rows.map(toOrganizationRecord);
  };
}

function findById(session: MongoSession) {
  return async (id: string): Promise<OrganizationRecord | null> => {
    const row = await Organization.findById(id)
      .select(ORGANIZATION_FIELDS)
      .session(session)
      .lean<StoredOrganization>();
    return toNullableRecord(row);
  };
}

function findBySlug(session: MongoSession) {
  return async (slug: string): Promise<OrganizationRecord | null> => {
    const row = await Organization.findOne({ slug })
      .select(ORGANIZATION_FIELDS)
      .session(session)
      .lean<StoredOrganization>();
    return toNullableRecord(row);
  };
}

function findPublicBySlug(session: MongoSession) {
  return async (slug: string): Promise<OrganizationRecord | null> => {
    const row = await Organization.findOne({ slug, isPublic: true })
      .select(ORGANIZATION_FIELDS)
      .session(session)
      .lean<StoredOrganization>();
    return toNullableRecord(row);
  };
}

function findNames(session: MongoSession) {
  return async (
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, string>> => {
    const rows = await Organization.find({ _id: { $in: ids } })
      .select("name")
      .session(session)
      .lean<StoredOrganizationName[]>();
    return new Map(rows.map((row) => [row._id.toString(), row.name]));
  };
}

function listByIds(session: MongoSession) {
  return async (
    ids: readonly string[],
  ): Promise<readonly OrganizationRecord[]> => {
    const rows = await Organization.find({ _id: { $in: ids } })
      .select(ORGANIZATION_FIELDS)
      .session(session)
      .lean<StoredOrganization[]>();
    return rows.map(toOrganizationRecord);
  };
}

function listForUser(session: MongoSession) {
  return async (userId: string): Promise<readonly OrganizationRecord[]> => {
    const rows = await Organization.find({
      "members.user": new Types.ObjectId(userId),
    })
      .select(ORGANIZATION_FIELDS)
      .session(session)
      .lean<StoredOrganization[]>();
    return rows.map(toOrganizationRecord);
  };
}

function listMembers(session: MongoSession) {
  return async (
    organizationId: string,
  ): Promise<readonly MemberWithUserRecord[]> => {
    const organization = await Organization.findById(organizationId)
      .select("members")
      .session(session)
      .lean<StoredOrganization>();
    if (organization === null) return [];
    const members = organization.members ?? [];
    const users = await UserSchema.find({
      _id: { $in: members.map((member) => member.user) },
    })
      .select("fullName email photoUrl")
      .session(session)
      .lean<StoredMemberUser[]>();
    const usersById = new Map(users.map((user) => [user._id.toString(), user]));
    return members.flatMap((member) => {
      const listed = toMemberWithUser(member, usersById);
      return listed === null ? [] : [listed];
    });
  };
}

function listPublicSlugs(session: MongoSession) {
  return async (limit: number): Promise<readonly string[]> => {
    const rows = await Organization.find({
      isPublic: true,
      slug: { $type: "string" },
    })
      .select({ slug: 1, _id: 0 })
      .sort({ slug: 1 })
      .limit(limit)
      .session(session)
      .lean<{ readonly slug?: unknown }[]>();
    return rows.flatMap((row) =>
      typeof row.slug === "string" ? [row.slug] : [],
    );
  };
}

function addMember(session: MongoSession) {
  return async (
    organizationId: string,
    member: MemberRecord,
  ): Promise<boolean> => {
    const result = await Organization.updateOne(
      { _id: organizationId },
      {
        $push: {
          members: {
            user: new Types.ObjectId(member.userId),
            role: member.role,
          },
        },
      },
      sessionOptions(session),
    );
    return result.modifiedCount > 0;
  };
}

function updateMemberRole(session: MongoSession) {
  return async (
    organizationId: string,
    userId: string,
    role: string,
  ): Promise<boolean> => {
    const result = await Organization.updateOne(
      {
        _id: new Types.ObjectId(organizationId),
        "members.user": new Types.ObjectId(userId),
      },
      { $set: { "members.$.role": role } },
      sessionOptions(session),
    );
    return result.matchedCount > 0;
  };
}

function removeMember(session: MongoSession) {
  return async (organizationId: string, userId: string): Promise<boolean> => {
    const result = await Organization.updateOne(
      { _id: new Types.ObjectId(organizationId) },
      { $pull: { members: { user: new Types.ObjectId(userId) } } },
      sessionOptions(session),
    );
    return result.modifiedCount > 0;
  };
}

function renameOwned(session: MongoSession) {
  return async (
    organizationId: string,
    ownerId: string,
    name: string,
  ): Promise<OrganizationRecord | null> => {
    const row = await Organization.findOneAndUpdate(
      { _id: organizationId, owner: ownerId },
      { name },
      { new: true, ...sessionOptions(session) },
    ).lean<StoredOrganization>();
    return toNullableRecord(row);
  };
}

function updateVisibility(session: MongoSession) {
  return async (
    organizationId: string,
    visibility: VisibilityRecord,
    now: Date,
  ): Promise<VisibilityWriteResult> =>
    rethrowAsSlugConflict(async () => {
      const current = await findById(session)(organizationId);
      if (current === null) return { kind: "not-found" };
      if (
        await isSlugTakenByAnother(session, organizationId, visibility.slug)
      ) {
        return { kind: "slug-taken" };
      }
      const claim = await claimSlug(session, {
        kind: "organization",
        scope: "",
        slug: visibility.slug,
        targetId: organizationId,
      });
      if (claim.kind === "taken") return { kind: "slug-taken" };
      if (current.slug !== null) {
        await claimSlug(session, {
          kind: "organization",
          scope: "",
          slug: current.slug,
          targetId: organizationId,
        });
      }
      return writeVisibility(
        session,
        organizationId,
        visibility,
        toSlugChange(current, visibility.slug, now),
      );
    });
}

function removeOrganization(session: MongoSession) {
  return async (organizationId: string): Promise<OrganizationRecord | null> => {
    const row = await Organization.findByIdAndDelete(
      organizationId,
      sessionOptions(session),
    ).lean<StoredOrganization>();
    return toNullableRecord(row);
  };
}

export function createMongoOrganizations(
  session: MongoSession,
): OrganizationsRepository {
  return {
    create: createOrganization(session),
    findById: findById(session),
    findBySlug: findBySlug(session),
    ensureSlug: ensureSlug(session),
    listWithoutSlug: listWithoutSlug(session),
    findPublicBySlug: findPublicBySlug(session),
    findNames: findNames(session),
    listByIds: listByIds(session),
    listForUser: listForUser(session),
    listMembers: listMembers(session),
    listPublicSlugs: listPublicSlugs(session),
    addMember: addMember(session),
    updateMemberRole: updateMemberRole(session),
    removeMember: removeMember(session),
    renameOwned: renameOwned(session),
    updateVisibility: updateVisibility(session),
    delete: removeOrganization(session),
  };
}
