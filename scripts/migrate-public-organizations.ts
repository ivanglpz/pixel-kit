import mongoose, { type Collection, type Schema } from "mongoose";
import {
  Organization,
  ORGANIZATION_SLUG_INDEX_NAME,
} from "../src/db/adapters/mongo/schemas/organizations";
import {
  Project,
  PUBLIC_PROJECTS_INDEX_NAME,
} from "../src/db/adapters/mongo/schemas/projects";

interface IndexTarget {
  readonly schema: Schema;
  readonly collection: Collection;
  readonly name: string;
}

interface DuplicateSlug {
  readonly _id: string;
  readonly count: number;
}

const INDEX_TARGETS: readonly IndexTarget[] = [
  {
    schema: Organization.schema,
    collection: Organization.collection,
    name: ORGANIZATION_SLUG_INDEX_NAME,
  },
  {
    schema: Project.schema,
    collection: Project.collection,
    name: PUBLIC_PROJECTS_INDEX_NAME,
  },
];

function printLine(text: string): void {
  process.stdout.write(`${text}\n`);
}

async function connectWithoutSchemaChanges(): Promise<void> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false });
}

function findDeclaredIndex(target: IndexTarget) {
  const declared = target.schema
    .indexes()
    .find(([, options]) => options.name === target.name);
  if (declared === undefined) {
    throw new Error(`Index ${target.name} is not declared in the schema`);
  }
  return declared;
}

function toSortDirection(value: unknown): 1 | -1 {
  if (value === 1 || value === -1) return value;
  throw new Error(`Unsupported index direction: ${String(value)}`);
}

async function hasIndex(target: IndexTarget): Promise<boolean> {
  const indexes = await target.collection.indexes();
  return indexes.some((index) => index.name === target.name);
}

function findDuplicateSlugs(): Promise<DuplicateSlug[]> {
  return Organization.collection
    .aggregate<DuplicateSlug>([
      { $match: { slug: { $type: "string" } } },
      { $group: { _id: "$slug", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ])
    .toArray();
}

async function printInventory(): Promise<readonly DuplicateSlug[]> {
  const [duplicates, publicCount, slugCount] = await Promise.all([
    findDuplicateSlugs(),
    Organization.collection.countDocuments({ isPublic: true }),
    Organization.collection.countDocuments({ slug: { $type: "string" } }),
  ]);
  for (const target of INDEX_TARGETS) {
    const exists = await hasIndex(target);
    printLine(
      `${target.collection.collectionName}.${target.name}: ${exists ? "exists" : "missing"}`,
    );
  }
  printLine(`Public organizations: ${publicCount}`);
  printLine(`Organizations with a slug: ${slugCount}`);
  printLine(`Duplicated slugs: ${duplicates.length}`);
  duplicates.forEach((duplicate) => {
    printLine(`  ${duplicate._id}: ${duplicate.count} organizations`);
  });
  return duplicates;
}

async function createMissingIndexes(): Promise<void> {
  for (const target of INDEX_TARGETS) {
    const [fields, options] = findDeclaredIndex(target);
    const keys = Object.entries(fields).map(
      ([field, direction]): [string, 1 | -1] => [
        field,
        toSortDirection(direction),
      ],
    );
    await target.collection.createIndex(keys, {
      name: target.name,
      unique: options.unique === true,
      ...(options.partialFilterExpression === undefined
        ? {}
        : { partialFilterExpression: options.partialFilterExpression }),
    });
    printLine(`Index ready: ${target.name}`);
  }
}

async function main(): Promise<void> {
  const isApply = process.argv.includes("--apply");
  await connectWithoutSchemaChanges();
  const duplicates = await printInventory();
  if (!isApply) {
    printLine("Dry run: nothing was written. Run again with --apply.");
    return;
  }
  if (duplicates.length > 0) {
    throw new Error(
      "Duplicated slugs found: fix them before creating the unique index",
    );
  }
  await createMissingIndexes();
  printLine("After the migration:");
  await printInventory();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
