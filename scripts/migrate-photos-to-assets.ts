import mongoose, { Types, type AnyBulkWriteOperation } from "mongoose";
import {
  Asset,
  type AssetDocument,
} from "../src/db/adapters/mongo/schemas/assets";
import { Node } from "../src/db/adapters/mongo/schemas/nodes";
import { Project } from "../src/db/adapters/mongo/schemas/projects";
import { documentToRows, loadProjectJson } from "../src/editor/document";
import { listCloudinaryKeys } from "../src/storage/providers/cloudinary";
import { requireCloudinaryConfig } from "../src/storage/providers/cloudinary.config";
import {
  PROJECT_ASSET_KEY_PREFIX,
  parseLegacyPhoto,
  type LegacyPhotoDraft,
} from "../src/domain/assets";

interface StoredProject {
  readonly _id: Types.ObjectId;
  readonly organization: Types.ObjectId;
}

interface LegacyProject {
  readonly _id: Types.ObjectId;
  readonly storage?: string;
  readonly data?: string;
}

function resolveStoredData(source: LegacyProject): string {
  // eslint-disable-next-line no-restricted-syntax -- documents with no `data` stored an empty project, so the empty string is what the parser expects
  return source.data ?? "";
}

interface StoredImageNode {
  readonly projectId: Types.ObjectId;
  readonly props?: { readonly image?: { readonly src?: unknown } };
}

interface PhotoInventory {
  readonly drafts: readonly LegacyPhotoDraft[];
  readonly unreadable: readonly string[];
}

interface ProjectOwner {
  readonly organizationId: Types.ObjectId;
}

type DraftPlan =
  | { readonly kind: "copy"; readonly draft: LegacyPhotoDraft }
  | {
      readonly kind: "skip";
      readonly draft: LegacyPhotoDraft;
      readonly reason: string;
    };

const IMAGE_LAYER_KIND = "IMAGE";
const CLOUDINARY_HOST = "res.cloudinary.com";
const BULK_BATCH_SIZE = 500;

function printLine(text: string): void {
  process.stdout.write(`${text}\n`);
}

function countValues(values: readonly string[]): ReadonlyMap<string, number> {
  return values.reduce((counts, value) => {
    const current = counts.get(value);
    return new Map(counts).set(value, current === undefined ? 1 : current + 1);
  }, new Map<string, number>());
}

async function readPhotos(): Promise<PhotoInventory> {
  const raw = await mongoose.connection.collection("photos").find({}).toArray();
  return raw.reduce<PhotoInventory>(
    (inventory, document) => {
      const parsed = parseLegacyPhoto(document);
      return parsed.kind === "draft"
        ? { ...inventory, drafts: [...inventory.drafts, parsed.draft] }
        : {
            ...inventory,
            unreadable: [
              ...inventory.unreadable,
              `${String(document._id)}: ${parsed.reason}`,
            ],
          };
    },
    { drafts: [], unreadable: [] },
  );
}

async function readProjectOwners(
  drafts: readonly LegacyPhotoDraft[],
): Promise<ReadonlyMap<string, ProjectOwner>> {
  const projectIds = [...new Set(drafts.map((draft) => draft.projectId))];
  const projects = await Project.find({
    _id: { $in: projectIds.map((id) => new Types.ObjectId(id)) },
  })
    .select("organization")
    .lean<StoredProject[]>();
  return new Map(
    projects.map((project) => [
      project._id.toString(),
      { organizationId: project.organization },
    ]),
  );
}

async function readExistingAssetIds(
  drafts: readonly LegacyPhotoDraft[],
): Promise<ReadonlySet<string>> {
  const ids = await Asset.find({
    _id: { $in: drafts.map((draft) => new Types.ObjectId(draft._id)) },
  }).distinct("_id");
  return new Set(ids.map(String));
}

async function readThumbnailOwners(): Promise<ReadonlyMap<string, string>> {
  const thumbnails = await Asset.find({ purpose: "thumbnail" })
    .select("projectId")
    .lean<Pick<AssetDocument, "_id" | "projectId">[]>();
  return new Map(
    thumbnails.map((thumbnail) => [
      thumbnail.projectId.toString(),
      thumbnail._id.toString(),
    ]),
  );
}

function newestThumbnailIds(
  drafts: readonly LegacyPhotoDraft[],
): ReadonlySet<string> {
  const newestByProject = drafts
    .filter((draft) => draft.purpose === "thumbnail")
    .reduce((newest, draft) => {
      const current = newest.get(draft.projectId);
      return current === undefined || current.createdAt < draft.createdAt
        ? new Map(newest).set(draft.projectId, draft)
        : newest;
    }, new Map<string, LegacyPhotoDraft>());
  return new Set([...newestByProject.values()].map((draft) => draft._id));
}

function planDrafts(
  drafts: readonly LegacyPhotoDraft[],
  owners: ReadonlyMap<string, ProjectOwner>,
  thumbnailOwners: ReadonlyMap<string, string>,
): readonly DraftPlan[] {
  const newestThumbnails = newestThumbnailIds(drafts);
  return drafts.map((draft): DraftPlan => {
    if (!owners.has(draft.projectId)) {
      return { kind: "skip", draft, reason: "project-not-found" };
    }
    if (draft.purpose !== "thumbnail") return { kind: "copy", draft };
    if (!newestThumbnails.has(draft._id)) {
      return { kind: "skip", draft, reason: "older-thumbnail" };
    }
    const existing = thumbnailOwners.get(draft.projectId);
    return existing === undefined || existing === draft._id
      ? { kind: "copy", draft }
      : { kind: "skip", draft, reason: "project-has-thumbnail" };
  });
}

function toUpsert(
  draft: LegacyPhotoDraft,
  owner: ProjectOwner,
): AnyBulkWriteOperation<AssetDocument> {
  return {
    updateOne: {
      filter: { _id: new Types.ObjectId(draft._id) },
      update: {
        $setOnInsert: {
          organizationId: owner.organizationId,
          projectId: new Types.ObjectId(draft.projectId),
          uploadedBy: new Types.ObjectId(draft.uploadedBy),
          purpose: draft.purpose,
          provider: draft.provider,
          storageKey: draft.storageKey,
          url: draft.url,
          name: draft.name,
          mimeType: draft.mimeType,
          sizeBytes: draft.sizeBytes,
          width: draft.width,
          height: draft.height,
          createdAt: draft.createdAt,
          updatedAt: draft.createdAt,
        },
      },
      upsert: true,
      timestamps: false,
    },
  };
}

function toBatches<T>(items: readonly T[]): readonly (readonly T[])[] {
  return Array.from(
    { length: Math.ceil(items.length / BULK_BATCH_SIZE) },
    (_, index) =>
      items.slice(index * BULK_BATCH_SIZE, (index + 1) * BULK_BATCH_SIZE),
  );
}

async function applyPlans(
  plans: readonly DraftPlan[],
  owners: ReadonlyMap<string, ProjectOwner>,
): Promise<number> {
  const operations = plans.flatMap((plan) => {
    const owner = owners.get(plan.draft.projectId);
    return plan.kind === "copy" && owner !== undefined
      ? [toUpsert(plan.draft, owner)]
      : [];
  });
  return toBatches(operations).reduce<Promise<number>>(
    (previous, batch) =>
      previous.then(async (inserted) => {
        const result = await Asset.bulkWrite([...batch], { ordered: false });
        return inserted + result.upsertedCount;
      }),
    Promise.resolve(0),
  );
}

function readNodeSrc(node: StoredImageNode): string | null {
  const src = node.props?.image?.src;
  return typeof src === "string" && src !== "" ? src : null;
}

async function readImageSources(): Promise<{
  readonly sources: readonly string[];
  readonly legacyProjectsWithImages: number;
}> {
  const [nodes, legacyProjects] = await Promise.all([
    Node.find({ kind: IMAGE_LAYER_KIND })
      .select({ projectId: 1, "props.image.src": 1 })
      .lean<StoredImageNode[]>(),
    mongoose.connection
      .collection<LegacyProject>("projects")
      .find(
        { storage: { $ne: "nodes" } },
        { projection: { storage: 1, data: 1 } },
      )
      .toArray(),
  ]);
  const legacySources = legacyProjects.map((project) => {
    const loaded = loadProjectJson(resolveStoredData(project));
    if (loaded.kind === "invalid") return [];
    return documentToRows(loaded.doc).nodes.flatMap((node) =>
      node.kind === IMAGE_LAYER_KIND && node.props.image.src !== ""
        ? [node.props.image.src]
        : [],
    );
  });
  return {
    sources: [
      ...nodes.flatMap((node) => {
        const src = readNodeSrc(node);
        return src === null ? [] : [src];
      }),
      ...legacySources.flat(),
    ],
    legacyProjectsWithImages: legacySources.filter(
      (sources) => sources.length > 0,
    ).length,
  };
}

async function printLayerInventory(
  drafts: readonly LegacyPhotoDraft[],
): Promise<void> {
  const [{ sources, legacyProjectsWithImages }, assetUrls] = await Promise.all([
    readImageSources(),
    Asset.find({}).distinct("url"),
  ]);
  const knownUrls = new Set([
    ...drafts.map((draft) => draft.url),
    ...assetUrls.map(String),
  ]);
  const linked = sources.filter((src) => knownUrls.has(src)).length;
  const cloudinaryWithoutAsset = sources.filter(
    (src) => !knownUrls.has(src) && src.includes(CLOUDINARY_HOST),
  ).length;
  printLine(
    `IMAGE layers: ${sources.length} (${linked} match an asset url, ${cloudinaryWithoutAsset} Cloudinary urls without asset, ${sources.length - linked - cloudinaryWithoutAsset} external)`,
  );
  printLine(`Legacy projects with images: ${legacyProjectsWithImages}`);
}

function printPhotoInventory(
  inventory: PhotoInventory,
  plans: readonly DraftPlan[],
  existingIds: ReadonlySet<string>,
): void {
  printLine(
    `Photos: ${inventory.drafts.length + inventory.unreadable.length} (${inventory.unreadable.length} unreadable)`,
  );
  countValues(inventory.drafts.map((draft) => draft.purpose)).forEach(
    (count, purpose) => printLine(`  ${purpose}: ${count}`),
  );
  const sharedKeys = [
    ...countValues(inventory.drafts.map((draft) => draft.storageKey)),
  ].filter(([, count]) => count > 1);
  printLine(`Shared storage keys: ${sharedKeys.length}`);
  printLine(
    `Already copied to assets: ${inventory.drafts.filter((draft) => existingIds.has(draft._id)).length}`,
  );
  const skipped = plans.flatMap((plan) =>
    plan.kind === "skip" ? [`${plan.draft._id}: ${plan.reason}`] : [],
  );
  printLine(`Skipped: ${skipped.length}`);
  skipped.forEach((line) => printLine(`skipped ${line}`));
  inventory.unreadable.forEach((line) => printLine(`unreadable ${line}`));
}

async function printOrphans(): Promise<void> {
  const [listed, assetKeys] = await Promise.all([
    listCloudinaryKeys(
      requireCloudinaryConfig(process.env),
      PROJECT_ASSET_KEY_PREFIX,
    ),
    Asset.find({ provider: "cloudinary" }).distinct("storageKey"),
  ]);
  if (listed.kind === "failed") {
    printLine(`Cloudinary listing failed (${listed.reason}): ${listed.detail}`);
    process.exitCode = 1;
    return;
  }
  const known = new Set(assetKeys.map(String));
  const orphans = listed.value.filter((key) => !known.has(key));
  printLine(
    `${orphans.length} Cloudinary keys under ${PROJECT_ASSET_KEY_PREFIX} without asset (nothing is deleted)`,
  );
  orphans.forEach((key) => printLine(`orphan ${key}`));
}

async function connectWithoutSchemaChanges(): Promise<void> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false });
}

async function main(): Promise<void> {
  const isApply = process.argv.includes("--apply");
  await connectWithoutSchemaChanges();

  if (process.argv.includes("--indexes")) {
    await Asset.createIndexes();
    printLine("Indexes created");
    return;
  }

  if (process.argv.includes("--orphans")) {
    await printOrphans();
    return;
  }

  const inventory = await readPhotos();
  const [owners, existingIds, thumbnailOwners] = await Promise.all([
    readProjectOwners(inventory.drafts),
    readExistingAssetIds(inventory.drafts),
    readThumbnailOwners(),
  ]);
  const plans = planDrafts(inventory.drafts, owners, thumbnailOwners);
  printLine(isApply ? "Apply" : "Dry run (writes nothing)");
  printPhotoInventory(inventory, plans, existingIds);
  await printLayerInventory(inventory.drafts);

  if (!isApply) return;
  const inserted = await applyPlans(plans, owners);
  printLine(`${inserted} assets created`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
