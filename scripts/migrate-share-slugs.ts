import mongoose, { Types } from "mongoose";
import { Organization } from "../src/db/adapters/mongo/schemas/organizations";
import {
  Project,
  PROJECT_SLUG_INDEX_NAME,
} from "../src/db/adapters/mongo/schemas/projects";
import {
  ShareSlug,
  SHARE_SLUG_INDEX_NAME,
  SHARE_SLUG_TARGET_INDEX_NAME,
} from "../src/db/adapters/mongo/schemas/shareSlugs";
import {
  planSlugBackfill,
  type BackfillClaim,
  type BackfillProjectRow,
  type BackfillRow,
  type SlugAssignment,
} from "../src/domain/share-slug-backfill";
import {
  isReservedShareSlug,
  slugifyShareName,
  suggestShareSlug,
} from "../src/domain/share-slug";

interface OrganizationRow {
  readonly _id: Types.ObjectId;
  readonly name?: string;
  readonly slug?: string | null;
  readonly createdAt?: Date;
}

interface ProjectRow {
  readonly _id: Types.ObjectId;
  readonly name?: string;
  readonly slug?: string | null;
  readonly organization: Types.ObjectId;
  readonly createdAt?: Date;
}

interface ClaimRow {
  readonly kind: BackfillClaim["kind"];
  readonly scope: string;
  readonly slug: string;
}

interface WriteTally {
  readonly written: number;
  readonly skipped: number;
}

const EMPTY_TALLY: WriteTally = { written: 0, skipped: 0 };

function printLine(text: string): void {
  process.stdout.write(`${text}\n`);
}

async function connectWithoutSchemaChanges(): Promise<void> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false });
}

const EMPTY_NAME = "";

function nameOf(row: OrganizationRow | ProjectRow): string {
  return typeof row.name === "string" ? row.name : EMPTY_NAME;
}

function toBackfillRow(row: OrganizationRow | ProjectRow): BackfillRow {
  return {
    id: row._id.toHexString(),
    name: nameOf(row),
    slug: typeof row.slug === "string" ? row.slug : null,
    createdAt: row.createdAt ?? null,
  };
}

function toProjectRow(row: ProjectRow): BackfillProjectRow {
  return {
    ...toBackfillRow(row),
    organizationId: row.organization.toHexString(),
  };
}

async function readOrganizations(): Promise<readonly OrganizationRow[]> {
  return Organization.collection
    .find<OrganizationRow>(
      {},
      { projection: { name: 1, slug: 1, createdAt: 1 } },
    )
    .toArray();
}

async function readProjects(): Promise<readonly ProjectRow[]> {
  return Project.collection
    .find<ProjectRow>(
      {},
      { projection: { name: 1, slug: 1, organization: 1, createdAt: 1 } },
    )
    .toArray();
}

async function readClaims(): Promise<readonly ClaimRow[]> {
  return ShareSlug.collection
    .find<ClaimRow>({}, { projection: { kind: 1, scope: 1, slug: 1 } })
    .toArray();
}

function claimKey(claim: ClaimRow): string {
  return `${claim.kind}|${claim.scope}|${claim.slug}`;
}

function describeBase(
  assignment: SlugAssignment,
  nameById: ReadonlyMap<string, string>,
): { readonly isReserved: boolean; readonly isCollision: boolean } {
  const name = nameById.get(assignment.targetId) ?? EMPTY_NAME;
  return {
    isReserved: isReservedShareSlug(assignment.kind, slugifyShareName(name)),
    isCollision: assignment.slug !== suggestShareSlug(assignment.kind, name),
  };
}

function countAssignments(
  assignments: readonly SlugAssignment[],
  nameById: ReadonlyMap<string, string>,
) {
  const described = assignments.map((item) => describeBase(item, nameById));
  return {
    assigned: assignments.length,
    reserved: described.filter((item) => item.isReserved).length,
    collisions: described.filter((item) => item.isCollision).length,
  };
}

function existingSlugInventory(
  rows: readonly (OrganizationRow | ProjectRow)[],
  kind: BackfillClaim["kind"],
) {
  const held = rows.flatMap((row) =>
    typeof row.slug === "string"
      ? [
          {
            key: `${"organization" in row ? row.organization.toHexString() : ""}|${row.slug}`,
            slug: row.slug,
          },
        ]
      : [],
  );
  const keys = held.map((item) => item.key);
  const repeated = new Set(
    keys.filter((key, index) => keys.indexOf(key) !== index),
  );
  return {
    duplicates: repeated.size,
    reserved: held.filter((item) => isReservedShareSlug(kind, item.slug))
      .length,
  };
}

function missingClaims(
  rows: readonly (OrganizationRow | ProjectRow)[],
  kind: BackfillClaim["kind"],
  claims: readonly ClaimRow[],
): readonly BackfillClaim[] {
  const known = new Set(claims.map(claimKey));
  return rows
    .filter((row) => typeof row.slug === "string")
    .map((row) => ({
      kind,
      scope: "organization" in row ? row.organization.toHexString() : "",
      slug: typeof row.slug === "string" ? row.slug : "",
      targetId: row._id,
    }))
    .filter((claim) => !known.has(claimKey(claim)))
    .map(({ kind: claimKind, scope, slug }) => ({
      kind: claimKind,
      scope,
      slug,
    }));
}

async function ensureIndexes(): Promise<void> {
  await ShareSlug.collection.createIndex(
    { kind: 1, scope: 1, slug: 1 },
    { name: SHARE_SLUG_INDEX_NAME, unique: true },
  );
  await ShareSlug.collection.createIndex(
    { kind: 1, targetId: 1 },
    { name: SHARE_SLUG_TARGET_INDEX_NAME },
  );
  await Project.collection.createIndex(
    { organization: 1, slug: 1 },
    {
      name: PROJECT_SLUG_INDEX_NAME,
      unique: true,
      partialFilterExpression: { slug: { $type: "string" } },
    },
  );
  printLine("Indexes ready: share_slugs and projects slug");
}

async function claimSlug(
  assignment: SlugAssignment,
  targetId: Types.ObjectId,
): Promise<boolean> {
  const result = await ShareSlug.collection.updateOne(
    { kind: assignment.kind, scope: assignment.scope, slug: assignment.slug },
    { $setOnInsert: { targetId, createdAt: new Date() } },
    { upsert: true },
  );
  return result.upsertedCount === 1;
}

async function writeAssignment(
  assignment: SlugAssignment,
  tally: WriteTally,
): Promise<WriteTally> {
  const targetId = new Types.ObjectId(assignment.targetId);
  const claimed = await claimSlug(assignment, targetId);
  if (!claimed) return { ...tally, skipped: tally.skipped + 1 };
  const collection =
    assignment.kind === "organization"
      ? Organization.collection
      : Project.collection;
  const result = await collection.updateOne(
    { _id: targetId, slug: null },
    { $set: { slug: assignment.slug } },
  );
  return result.modifiedCount === 1
    ? { ...tally, written: tally.written + 1 }
    : { ...tally, skipped: tally.skipped + 1 };
}

async function writeAssignments(
  assignments: readonly SlugAssignment[],
): Promise<WriteTally> {
  return assignments.reduce<Promise<WriteTally>>(
    async (pending, assignment) => writeAssignment(assignment, await pending),
    Promise.resolve(EMPTY_TALLY),
  );
}

async function writeHistoryClaims(
  rows: readonly (OrganizationRow | ProjectRow)[],
  kind: BackfillClaim["kind"],
  claims: readonly BackfillClaim[],
): Promise<number> {
  const wanted = new Set(claims.map(claimKey));
  const owners = rows.filter(
    (row) =>
      typeof row.slug === "string" &&
      wanted.has(
        claimKey({
          kind,
          scope: "organization" in row ? row.organization.toHexString() : "",
          slug: row.slug,
        }),
      ),
  );
  return owners.reduce<Promise<number>>(async (pending, row) => {
    const inserted = await pending;
    if (typeof row.slug !== "string") return inserted;
    const created = await claimSlug(
      {
        kind,
        scope: "organization" in row ? row.organization.toHexString() : "",
        targetId: row._id.toHexString(),
        slug: row.slug,
      },
      row._id,
    );
    return created ? inserted + 1 : inserted;
  }, Promise.resolve(0));
}

function nameIndex(
  rows: readonly (OrganizationRow | ProjectRow)[],
): ReadonlyMap<string, string> {
  return new Map(rows.map((row) => [row._id.toHexString(), nameOf(row)]));
}

async function main(): Promise<void> {
  const isApply = process.argv.includes("--apply");
  await connectWithoutSchemaChanges();
  printLine(`Host: ${mongoose.connection.host}`);
  printLine(`Database: ${mongoose.connection.name}`);
  printLine(`Mode: ${isApply ? "APPLY (writes)" : "DRY RUN (writes nothing)"}`);

  const [organizations, projects, claims] = await Promise.all([
    readOrganizations(),
    readProjects(),
    readClaims(),
  ]);
  const plan = planSlugBackfill(
    {
      organizations: organizations.map(toBackfillRow),
      projects: projects.map(toProjectRow),
    },
    claims,
  );
  const orgCounts = countAssignments(
    plan.organizations,
    nameIndex(organizations),
  );
  const projectCounts = countAssignments(plan.projects, nameIndex(projects));
  const orgHistory = missingClaims(organizations, "organization", claims);
  const projectHistory = missingClaims(projects, "project", claims);

  const orgExisting = existingSlugInventory(organizations, "organization");
  const projectExisting = existingSlugInventory(projects, "project");

  printLine(`Organizations: ${organizations.length}`);
  printLine(
    `  already had a slug: ${organizations.length - plan.organizations.length}`,
  );
  printLine(`  pending a slug: ${plan.organizations.length}`);
  printLine(`  slug reserved by name: ${orgCounts.reserved}`);
  printLine(`  collisions resolved with a suffix: ${orgCounts.collisions}`);
  printLine(`  slugs missing in share_slugs: ${orgHistory.length}`);
  printLine(`  duplicated slugs already stored: ${orgExisting.duplicates}`);
  printLine(`  stored slug is a reserved word: ${orgExisting.reserved}`);
  printLine(`Projects: ${projects.length}`);
  printLine(`  already had a slug: ${projects.length - plan.projects.length}`);
  printLine(`  pending a slug: ${plan.projects.length}`);
  printLine(`  slug reserved by name: ${projectCounts.reserved}`);
  printLine(`  collisions resolved with a suffix: ${projectCounts.collisions}`);
  printLine(`  slugs missing in share_slugs: ${projectHistory.length}`);
  printLine(`  duplicated slugs already stored: ${projectExisting.duplicates}`);
  printLine(`  stored slug is a reserved word: ${projectExisting.reserved}`);

  if (!isApply) {
    printLine("Dry run: nothing was written. Run again with --apply.");
    return;
  }

  await ensureIndexes();
  const orgHistoryWritten = await writeHistoryClaims(
    organizations,
    "organization",
    orgHistory,
  );
  const projectHistoryWritten = await writeHistoryClaims(
    projects,
    "project",
    projectHistory,
  );
  const orgTally = await writeAssignments(plan.organizations);
  const projectTally = await writeAssignments(plan.projects);
  printLine("Applied:");
  printLine(`  organizations with slug assigned: ${orgTally.written}`);
  printLine(`  projects with slug assigned: ${projectTally.written}`);
  printLine(
    `  skipped (changed while running, run again): ${orgTally.skipped + projectTally.skipped}`,
  );
  printLine(
    `  history claims inserted: ${orgHistoryWritten + projectHistoryWritten}`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
