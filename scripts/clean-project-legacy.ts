import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import mongoose, { type Types } from "mongoose";
import { saveProjectThumbnail } from "../src/db/assets";

interface StoredProject {
  readonly _id: Types.ObjectId;
  readonly organization: Types.ObjectId;
  readonly createdBy: Types.ObjectId;
  readonly name?: unknown;
  readonly storage?: unknown;
  readonly data?: unknown;
  readonly previewUrl?: unknown;
}

interface LegacyFields {
  readonly data?: string;
  readonly previewUrl?: string;
}

type LegacyKey = keyof LegacyFields;

interface ArchivedProject extends LegacyFields {
  readonly _id: Types.ObjectId;
  readonly archivedAt?: Date;
}

type ArchiveCheck =
  | { readonly kind: "archived" }
  | { readonly kind: "missing"; readonly keys: readonly LegacyKey[] }
  | { readonly kind: "mismatch"; readonly keys: readonly LegacyKey[] };

interface PreviewImage {
  readonly bytes: Buffer;
  readonly extension: string;
}

type PreviewPlan =
  | {
      readonly kind: "upload";
      readonly project: StoredProject;
      readonly dataUrl: string;
      readonly image: PreviewImage;
    }
  | {
      readonly kind: "relink";
      readonly project: StoredProject;
      readonly dataUrl: string;
      readonly url: string;
    }
  | {
      readonly kind: "skip";
      readonly projectId: string;
      readonly reason: string;
    };

type UnsetPlan =
  | {
      readonly kind: "unset";
      readonly projectId: Types.ObjectId;
      readonly data: string;
    }
  | {
      readonly kind: "skip";
      readonly projectId: string;
      readonly reason: string;
    };

const ARCHIVE_COLLECTION = "projects_legacy_archive";
const DATA_IMAGE_PATTERN = /^data:image\/([a-z+]+);base64,/;
const LEGACY_KEYS: readonly LegacyKey[] = ["data", "previewUrl"];
const STEPS = ["archive", "previews", "unset"] as const;

type Step = (typeof STEPS)[number];

function printLine(text: string): void {
  process.stdout.write(`${text}\n`);
}

function projects() {
  return mongoose.connection.collection<StoredProject>("projects");
}

function archive() {
  return mongoose.connection.collection<ArchivedProject>(ARCHIVE_COLLECTION);
}

function readStep(argv: readonly string[]): Step | null {
  const raw = argv.find((arg) => arg.startsWith("--step="))?.slice(7);
  return STEPS.find((step) => step === raw) ?? null;
}

function isDataImage(value: unknown): value is string {
  return typeof value === "string" && DATA_IMAGE_PATTERN.test(value);
}

function readLegacyFields(project: StoredProject): LegacyFields {
  return {
    ...(typeof project.data === "string" && project.data.length > 0
      ? { data: project.data }
      : {}),
    ...(isDataImage(project.previewUrl)
      ? { previewUrl: project.previewUrl }
      : {}),
  };
}

function presentKeys(fields: LegacyFields): readonly LegacyKey[] {
  return LEGACY_KEYS.filter((key) => fields[key] !== undefined);
}

function checkArchive(
  fields: LegacyFields,
  archived: ArchivedProject | undefined,
): ArchiveCheck {
  const keys = presentKeys(fields);
  const mismatched = keys.filter(
    (key) => archived?.[key] !== undefined && archived[key] !== fields[key],
  );
  if (mismatched.length > 0) return { kind: "mismatch", keys: mismatched };
  const missing = keys.filter((key) => archived?.[key] === undefined);
  return missing.length > 0
    ? { kind: "missing", keys: missing }
    : { kind: "archived" };
}

async function readLegacyProjects(): Promise<readonly StoredProject[]> {
  return projects()
    .find({
      $or: [
        { data: { $exists: true, $type: "string", $ne: "" } },
        { previewUrl: { $regex: DATA_IMAGE_PATTERN } },
      ],
    })
    .project<StoredProject>({
      organization: 1,
      createdBy: 1,
      name: 1,
      storage: 1,
      data: 1,
      previewUrl: 1,
    })
    .toArray();
}

async function readArchive(
  projectIds: readonly Types.ObjectId[],
): Promise<ReadonlyMap<string, ArchivedProject>> {
  const rows = await archive()
    .find({ _id: { $in: [...projectIds] } })
    .toArray();
  return new Map(rows.map((row) => [String(row._id), row]));
}

async function checkAll(): Promise<
  readonly { readonly project: StoredProject; readonly check: ArchiveCheck }[]
> {
  const legacy = await readLegacyProjects();
  const archived = await readArchive(legacy.map((project) => project._id));
  return legacy.map((project) => ({
    project,
    check: checkArchive(
      readLegacyFields(project),
      archived.get(String(project._id)),
    ),
  }));
}

function countBy<Item>(
  items: readonly Item[],
  readKey: (item: Item) => string,
): ReadonlyMap<string, number> {
  return items.reduce((counts, item) => {
    const key = readKey(item);
    const current = counts.get(key);
    return new Map(counts).set(key, current === undefined ? 1 : current + 1);
  }, new Map<string, number>());
}

function printCounts(title: string, counts: ReadonlyMap<string, number>): void {
  printLine(title);
  [...counts].forEach(([key, count]) => printLine(`  ${key}: ${count}`));
}

function totalBytes(values: readonly string[]): string {
  const bytes = values.reduce(
    (sum, value) => sum + Buffer.byteLength(value),
    0,
  );
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function archiveProject(
  project: StoredProject,
  keys: readonly LegacyKey[],
): Promise<void> {
  const fields = readLegacyFields(project);
  const values = Object.fromEntries(keys.map((key) => [key, fields[key]]));
  const absent = Object.fromEntries(
    keys.map((key) => [key, { $exists: false }]),
  );
  await archive().updateOne(
    { _id: project._id, ...absent },
    { $set: values, $setOnInsert: { archivedAt: new Date() } },
    { upsert: true },
  );
}

async function runArchive(isApply: boolean): Promise<boolean> {
  const before = await checkAll();
  printCounts(
    "Projects with legacy fields, by archive state",
    countBy(before, (row) => row.check.kind),
  );
  printLine(
    `  data: ${totalBytes(before.flatMap((row) => readLegacyFields(row.project).data ?? []))}, base64 previews: ${totalBytes(before.flatMap((row) => readLegacyFields(row.project).previewUrl ?? []))}`,
  );
  before
    .filter((row) => row.check.kind === "mismatch")
    .forEach((row) =>
      printLine(
        `  mismatch ${String(row.project._id)}: ${row.check.kind === "mismatch" ? row.check.keys.join(",") : ""} (archive is never overwritten)`,
      ),
    );
  if (!isApply) return true;

  await before.reduce<Promise<void>>(
    (previous, row) =>
      previous.then(() =>
        row.check.kind === "missing"
          ? archiveProject(row.project, row.check.keys)
          : undefined,
      ),
    Promise.resolve(),
  );

  const after = await checkAll();
  const archivedCount = await archive().countDocuments();
  printCounts(
    "After apply, by archive state",
    countBy(after, (row) => row.check.kind),
  );
  printLine(`  ${ARCHIVE_COLLECTION}: ${archivedCount} documents`);
  return after.every((row) => row.check.kind === "archived");
}

function decodePreview(dataUrl: string): PreviewImage | null {
  const match = DATA_IMAGE_PATTERN.exec(dataUrl);
  if (match === null) return null;
  const [prefix, subtype] = match;
  if (prefix === undefined || subtype === undefined) return null;
  const bytes = Buffer.from(dataUrl.slice(prefix.length), "base64");
  return bytes.length === 0
    ? null
    : {
        bytes,
        extension: subtype === "jpeg" ? "jpg" : subtype.replace("+xml", ""),
      };
}

async function planPreviews(): Promise<readonly PreviewPlan[]> {
  const rows = await checkAll();
  const thumbnailUrls = new Map(
    (
      await mongoose.connection
        .collection("assets")
        .find(
          { purpose: "thumbnail" },
          { projection: { _id: 0, projectId: 1, url: 1 } },
        )
        .toArray()
    ).map((asset) => [String(asset.projectId), String(asset.url)] as const),
  );
  return rows
    .filter((row) => isDataImage(row.project.previewUrl))
    .map((row): PreviewPlan => {
      const projectId = String(row.project._id);
      const dataUrl = String(row.project.previewUrl);
      const image = decodePreview(dataUrl);
      if (row.check.kind !== "archived") {
        return { kind: "skip", projectId, reason: "preview not archived" };
      }
      const existingUrl = thumbnailUrls.get(projectId);
      if (existingUrl !== undefined) {
        return {
          kind: "relink",
          project: row.project,
          dataUrl,
          url: existingUrl,
        };
      }
      if (image === null)
        return { kind: "skip", projectId, reason: "unreadable base64" };
      return { kind: "upload", project: row.project, dataUrl, image };
    });
}

async function uploadPreview(
  plan: Extract<PreviewPlan, { readonly kind: "upload" }>,
  directory: string,
): Promise<string> {
  const projectId = String(plan.project._id);
  const filePath = join(directory, `${projectId}.${plan.image.extension}`);
  await writeFile(filePath, plan.image.bytes);
  const saved = await saveProjectThumbnail({
    project: {
      projectId,
      organizationId: String(plan.project.organization),
      name: typeof plan.project.name === "string" ? plan.project.name : "",
    },
    userId: String(plan.project.createdBy),
    file: { filePath, name: "preview" },
  });
  if (saved.kind !== "saved") return `${projectId}: upload ${saved.kind}`;
  return setPreviewUrl(plan.project, plan.dataUrl, saved.thumbnail.url);
}

async function setPreviewUrl(
  project: StoredProject,
  dataUrl: string,
  url: string,
): Promise<string> {
  const updated = await projects().updateOne(
    { _id: project._id, previewUrl: dataUrl },
    { $set: { previewUrl: url } },
  );
  return `${String(project._id)}: ${updated.modifiedCount === 1 ? "previewUrl set" : "preview changed meanwhile, left as is"}`;
}

async function applyPreviewPlan(
  plan: PreviewPlan,
  directory: string,
): Promise<readonly string[]> {
  if (plan.kind === "upload") return [await uploadPreview(plan, directory)];
  if (plan.kind === "relink") {
    return [await setPreviewUrl(plan.project, plan.dataUrl, plan.url)];
  }
  return [];
}

async function runPreviews(isApply: boolean): Promise<boolean> {
  const plans = await planPreviews();
  printCounts(
    "Base64 previews, by plan",
    countBy(plans, (plan) =>
      plan.kind === "skip" ? `skip: ${plan.reason}` : plan.kind,
    ),
  );
  printLine(
    `  to upload: ${totalBytes(plans.flatMap((plan) => (plan.kind === "upload" ? plan.dataUrl : [])))}`,
  );
  if (!isApply) return true;

  const directory = await mkdtemp(join(tmpdir(), "pixel-kit-previews-"));
  const results = await plans
    .reduce<
      Promise<readonly string[]>
    >((previous, plan) => previous.then(async (done) => [...done, ...(await applyPreviewPlan(plan, directory))]), Promise.resolve([]))
    .finally(() => rm(directory, { recursive: true, force: true }));
  results.forEach(printLine);
  const remaining = await projects().countDocuments({
    previewUrl: { $regex: DATA_IMAGE_PATTERN },
  });
  printLine(`${remaining} base64 previews left`);
  return (
    remaining === 0 && results.every((line) => line.endsWith("previewUrl set"))
  );
}

async function planUnset(): Promise<readonly UnsetPlan[]> {
  const rows = await checkAll();
  const withData = rows.flatMap((row) => {
    const data = readLegacyFields(row.project).data;
    return data === undefined ? [] : [{ ...row, data }];
  });
  const pageOwners = new Set(
    (
      await mongoose.connection.collection("pages").distinct("projectId", {
        projectId: { $in: withData.map((row) => row.project._id) },
      })
    ).map(String),
  );
  return withData.map((row): UnsetPlan => {
    const projectId = String(row.project._id);
    if (row.project.storage !== "nodes") {
      return { kind: "skip", projectId, reason: "storage is not nodes" };
    }
    if (row.check.kind !== "archived") {
      return { kind: "skip", projectId, reason: "data not archived" };
    }
    if (!pageOwners.has(projectId))
      return { kind: "skip", projectId, reason: "no pages" };
    return { kind: "unset", projectId: row.project._id, data: row.data };
  });
}

async function runUnset(isApply: boolean): Promise<boolean> {
  const plans = await planUnset();
  printCounts(
    "Projects with data, by plan",
    countBy(plans, (plan) =>
      plan.kind === "unset" ? "unset" : `skip: ${plan.reason}`,
    ),
  );
  plans
    .filter((plan) => plan.kind === "skip")
    .forEach((plan) =>
      printLine(
        `  ${String(plan.projectId)}: ${plan.kind === "skip" ? plan.reason : ""}`,
      ),
    );
  if (!isApply) return true;

  const unset = await plans.reduce<Promise<number>>(
    (previous, plan) =>
      previous.then(async (count) => {
        if (plan.kind !== "unset") return count;
        const result = await projects().updateOne(
          { _id: plan.projectId, storage: "nodes", data: plan.data },
          { $unset: { data: "" } },
        );
        return count + result.modifiedCount;
      }),
    Promise.resolve(0),
  );
  const remaining = await projects().countDocuments({
    data: { $exists: true },
  });
  printLine(`${unset} projects without data now, ${remaining} still have data`);
  return plans.every((plan) => plan.kind === "unset");
}

async function connectWithoutSchemaChanges(): Promise<void> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  await mongoose.connect(uri, { autoIndex: false, autoCreate: false });
}

const RUNNERS: Readonly<Record<Step, (isApply: boolean) => Promise<boolean>>> =
  {
    archive: runArchive,
    previews: runPreviews,
    unset: runUnset,
  };

async function main(): Promise<void> {
  const step = readStep(process.argv);
  if (step === null) {
    printLine(`Usage: --step=${STEPS.join("|")} [--apply]`);
    process.exitCode = 1;
    return;
  }
  const isApply = process.argv.includes("--apply");
  await connectWithoutSchemaChanges();
  printLine(
    `${step}: ${isApply ? "apply" : "dry run (writes nothing)"} on ${mongoose.connection.name}`,
  );
  const isClean = await RUNNERS[step](isApply);
  if (!isClean) process.exitCode = 1;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
