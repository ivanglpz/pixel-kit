import { Types } from "mongoose";
import type {
  MemberRecord,
  MemberWithUserRecord,
  OrganizationRecord,
  VisibilityRecord,
  VisibilityWriteResult,
} from "@/db/ports/records";
import type { OrganizationsRepository } from "@/db/ports/repositories";
import { Organization } from "./schemas/organizations";
import { UserSchema } from "./schemas/users";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

const DUPLICATE_KEY_ERROR_CODE = 11000;

const ORGANIZATION_FIELDS = "name members isPublic slug description websiteUrl";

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

function toVisibilityUpdate(visibility: VisibilityRecord) {
  const optional = {
    slug: visibility.slug,
    description: visibility.description,
    websiteUrl: visibility.websiteUrl,
  };
  const entries = Object.entries(optional);
  return {
    $set: {
      isPublic: visibility.isPublic,
      ...Object.fromEntries(entries.filter(([, value]) => value !== null)),
    },
    $unset: Object.fromEntries(
      entries.filter(([, value]) => value === null).map(([key]) => [key, 1]),
    ),
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === DUPLICATE_KEY_ERROR_CODE
  );
}

async function isSlugTakenByAnother(
  session: MongoSession,
  organizationId: string,
  slug: string | null,
): Promise<boolean> {
  if (slug === null) return false;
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
): Promise<VisibilityWriteResult> {
  try {
    const row = await Organization.findByIdAndUpdate(
      organizationId,
      toVisibilityUpdate(visibility),
      { new: true, runValidators: true, ...sessionOptions(session) },
    )
      .select(ORGANIZATION_FIELDS)
      .lean<StoredOrganization>();
    return row === null
      ? { kind: "not-found" }
      : { kind: "updated", organization: toOrganizationRecord(row) };
  } catch (error) {
    if (isDuplicateKeyError(error)) return { kind: "slug-taken" };
    throw error;
  }
}

function createOrganization(session: MongoSession) {
  return async (input: {
    readonly name: string;
    readonly ownerId: string;
  }): Promise<OrganizationRecord> => {
    const created = await Organization.create(
      [
        {
          name: input.name,
          members: [{ user: new Types.ObjectId(input.ownerId), role: "owner" }],
        },
      ],
      sessionOptions(session),
    );
    return toOrganizationRecord(firstCreated(created).toObject());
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
  ): Promise<VisibilityWriteResult> => {
    if (await isSlugTakenByAnother(session, organizationId, visibility.slug)) {
      return { kind: "slug-taken" };
    }
    return writeVisibility(session, organizationId, visibility);
  };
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
