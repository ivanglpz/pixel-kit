import mongoose, { type ClientSession } from "mongoose";
import { DB_CONNECT } from "../src/db/mongodb";
import {
  migrateLegacyProject,
  resolveStoredData,
  type ProjectDataSource,
} from "../src/db/projectDocument";
import { OrganizationInvitation } from "../src/db/schemas/invitations";
import { Node } from "../src/db/schemas/nodes";
import { UserNotification } from "../src/db/schemas/notifications";
import { Organization } from "../src/db/schemas/organizations";
import { Page } from "../src/db/schemas/pages";
import { PhotoSchema } from "../src/db/schemas/photos";
import { Project } from "../src/db/schemas/projects";
import { documentToRows, loadProjectJson } from "../src/editor/document";

type ProjectCheck =
  | { readonly kind: "migrated"; readonly nodeCount: number }
  | { readonly kind: "skipped"; readonly nodeCount: number }
  | {
      readonly kind: "unreadable";
      readonly reason: string;
      readonly nodeCount: number;
    };

interface ProjectOutcome {
  readonly projectId: string;
  readonly check: ProjectCheck;
}

const MODELS = [
  Project,
  Page,
  Node,
  Organization,
  OrganizationInvitation,
  UserNotification,
  PhotoSchema,
];

async function readSource(
  projectId: string,
  session: ClientSession | null,
): Promise<ProjectDataSource | null> {
  return Project.findById(projectId)
    .session(session)
    .select("storage data")
    .lean<ProjectDataSource>();
}

function checkSource(source: ProjectDataSource): ProjectOutcome["check"] {
  const loaded = loadProjectJson(resolveStoredData(source));
  if (loaded.kind === "invalid") {
    return { kind: "unreadable", reason: loaded.reason, nodeCount: 0 };
  }
  const nodeCount = documentToRows(loaded.doc).nodes.length;
  return loaded.dropped.length > 0
    ? { kind: "unreadable", reason: "dropped-nodes", nodeCount }
    : { kind: "migrated", nodeCount };
}

function missingOutcome(projectId: string): ProjectOutcome {
  return {
    projectId,
    check: { kind: "unreadable", reason: "missing", nodeCount: 0 },
  };
}

async function migrateProject(projectId: string): Promise<ProjectOutcome> {
  return mongoose.connection.transaction(async (session) => {
    const source = await readSource(projectId, session);
    if (source === null) return missingOutcome(projectId);
    if (source.storage === "nodes") {
      return { projectId, check: { kind: "skipped", nodeCount: 0 } };
    }

    const check = checkSource(source);
    if (check.kind === "unreadable") return { projectId, check };

    const result = await migrateLegacyProject(source, session);
    return {
      projectId,
      check:
        result.kind === "migrated"
          ? check
          : { kind: "unreadable", reason: result.reason, nodeCount: 0 },
    };
  });
}

async function previewProject(projectId: string): Promise<ProjectOutcome> {
  const source = await readSource(projectId, null);
  return source === null
    ? missingOutcome(projectId)
    : { projectId, check: checkSource(source) };
}

function printLine(text: string): void {
  process.stdout.write(`${text}\n`);
}

async function createIndexes(): Promise<void> {
  await Promise.all(MODELS.map((model) => model.createIndexes()));
  printLine("Indexes created");
}

async function main(): Promise<void> {
  const isApply = process.argv.includes("--apply");
  const isIndexes = process.argv.includes("--indexes");
  await DB_CONNECT();

  if (isIndexes) {
    await createIndexes();
    return;
  }

  const projectIds = await Project.find({ storage: { $ne: "nodes" } }).distinct(
    "_id",
  );
  printLine(
    `${projectIds.length} legacy projects (${isApply ? "apply" : "dry run"})`,
  );

  const outcomes = await projectIds.reduce<Promise<readonly ProjectOutcome[]>>(
    (previous, projectId) =>
      previous.then(async (done) => {
        const outcome = isApply
          ? await migrateProject(String(projectId))
          : await previewProject(String(projectId));
        printLine(
          `${outcome.projectId}: ${outcome.check.kind}, ${outcome.check.nodeCount} nodes`,
        );
        return [...done, outcome];
      }),
    Promise.resolve([]),
  );

  const unreadable = outcomes.flatMap((outcome) =>
    outcome.check.kind === "unreadable"
      ? [`${outcome.projectId}: ${outcome.check.reason}`]
      : [],
  );
  const skipped = outcomes.filter(
    (outcome) => outcome.check.kind === "skipped",
  );
  printLine(
    `${outcomes.length - unreadable.length - skipped.length} migrated, ${skipped.length} skipped, ${unreadable.length} unreadable`,
  );
  unreadable.forEach((line) => printLine(`unreadable ${line}`));
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
