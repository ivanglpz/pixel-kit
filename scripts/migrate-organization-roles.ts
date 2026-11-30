import mongoose, { type AnyBulkWriteOperation, type Types } from "mongoose";
import { OrganizationInvitation } from "../src/db/adapters/mongo/schemas/invitations";
import { Organization } from "../src/db/adapters/mongo/schemas/organizations";
import { normalizeEmail } from "../src/domain/invitations";
import {
  LEGACY_ROLE_REPLACEMENTS,
  LEGACY_ROLES,
  ORGANIZATION_ROLES,
} from "../src/domain/organization-permissions";

interface RoleCount {
  readonly _id: unknown;
  readonly count: number;
}

interface StoredInvitationEmail {
  readonly _id: Types.ObjectId;
  readonly email: string;
}

interface InvitationEmailUpdate {
  readonly _id: Types.ObjectId;
  readonly email: string;
}

const KNOWN_ROLES: readonly unknown[] = [
  ...ORGANIZATION_ROLES,
  ...LEGACY_ROLES,
];

function printLine(text: string): void {
  process.stdout.write(`${text}\n`);
}

function printRoleCounts(title: string, counts: readonly RoleCount[]): void {
  printLine(title);
  if (counts.length === 0) printLine("  (none)");
  counts.forEach((entry) => {
    const marker = KNOWN_ROLES.includes(entry._id)
      ? ""
      : " (unknown, read as viewer)";
    printLine(`  ${String(entry._id)}: ${entry.count}${marker}`);
  });
}

async function connectWithoutSchemaChanges(): Promise<void> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false });
}

function countMemberRoles(): Promise<RoleCount[]> {
  return Organization.collection
    .aggregate<RoleCount>([
      { $unwind: "$members" },
      { $group: { _id: "$members.role", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ])
    .toArray();
}

function countInvitationRoles(): Promise<RoleCount[]> {
  return OrganizationInvitation.collection
    .aggregate<RoleCount>([
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ])
    .toArray();
}

async function findEmailUpdates(): Promise<readonly InvitationEmailUpdate[]> {
  const invitations = await OrganizationInvitation.collection
    .find<StoredInvitationEmail>({}, { projection: { email: 1 } })
    .toArray();
  return invitations.flatMap((invitation) => {
    if (typeof invitation.email !== "string") return [];
    const email = normalizeEmail(invitation.email);
    return email === invitation.email ? [] : [{ _id: invitation._id, email }];
  });
}

async function printInventory(): Promise<readonly InvitationEmailUpdate[]> {
  const [memberRoles, invitationRoles, emailUpdates] = await Promise.all([
    countMemberRoles(),
    countInvitationRoles(),
    findEmailUpdates(),
  ]);
  printRoleCounts("Organization members by role:", memberRoles);
  printRoleCounts("Invitations by role:", invitationRoles);
  printLine(`Invitation emails to normalize: ${emailUpdates.length}`);
  printLine(
    `Mapping: ${LEGACY_ROLES.map((role) => `${role} -> ${LEGACY_ROLE_REPLACEMENTS[role]}`).join(", ")}`,
  );
  return emailUpdates;
}

async function applyMigration(
  emailUpdates: readonly InvitationEmailUpdate[],
): Promise<void> {
  await mongoose.connection.transaction(async (session) => {
    for (const legacyRole of LEGACY_ROLES) {
      const replacement = LEGACY_ROLE_REPLACEMENTS[legacyRole];
      const members = await Organization.collection.updateMany(
        { "members.role": legacyRole },
        { $set: { "members.$[legacy].role": replacement } },
        { arrayFilters: [{ "legacy.role": legacyRole }], session },
      );
      const invitations = await OrganizationInvitation.collection.updateMany(
        { role: legacyRole },
        { $set: { role: replacement } },
        { session },
      );
      printLine(
        `${legacyRole} -> ${replacement}: ${members.modifiedCount} organizations, ${invitations.modifiedCount} invitations`,
      );
    }
    if (emailUpdates.length === 0) return;
    const operations: AnyBulkWriteOperation[] = emailUpdates.map((update) => ({
      updateOne: {
        filter: { _id: update._id },
        update: { $set: { email: update.email } },
      },
    }));
    const result = await OrganizationInvitation.bulkWrite(operations, {
      session,
    });
    printLine(`Invitation emails normalized: ${result.modifiedCount}`);
  });
  await OrganizationInvitation.createIndexes();
  printLine("Invitation indexes created");
}

async function main(): Promise<void> {
  const isApply = process.argv.includes("--apply");
  await connectWithoutSchemaChanges();
  const emailUpdates = await printInventory();
  if (!isApply) {
    printLine("Dry run: nothing was written. Run again with --apply.");
    return;
  }
  await applyMigration(emailUpdates);
  printLine("After the migration:");
  await printInventory();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
