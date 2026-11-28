/**
 * Moves every project stored as one `data` string (storage "legacy") to the
 * `pages` and `nodes` collections, and creates the declared indexes.
 *
 * Dry run by default (reads only, writes nothing):
 *   pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts
 * Indexes only (before the deploy, writes no project data):
 *   pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --indexes
 * Apply:
 *   pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --apply
 *
 * Cutover order (this branch and main share the database):
 *   1. `--indexes`: creates the indexes of pages, nodes and projects, so the
 *      deployed code never scans a collection.
 *   2. Deploy this branch with PROJECT_STORAGE unset (it defaults to "legacy"):
 *      saves and new projects keep writing `data`, as main does.
 *   3. Dry run, then `--apply`: moves the legacy projects to pages and nodes.
 *      Each project moves in its own transaction and is skipped if a save
 *      already moved it.
 *   4. Close main (or deploy the same code to it), set PROJECT_STORAGE=nodes
 *      and redeploy, so no writer keeps using `data`.
 *
 * Safe to run again: projects already in "nodes" are skipped. `data` stays in
 * place, so the old format can still be read. Projects with unreadable nodes
 * are reported and left alone.
 */
import mongoose, { type ClientSession } from "mongoose";
import { DB_CONNECT } from "../src/db/mongodb";
import {
  migrateLegacyProject,
  type ProjectDataSource,
} from "../src/db/projectDocument";
import { OrganizationInvitation } from "../src/db/schemas/invitations";
import { Node } from "../src/db/schemas/nodes";
import { UserNotification } from "../src/db/schemas/notifications";
import { Organization } from "../src/db/schemas/organizations";
import { Page } from "../src/db/schemas/pages";
import { PhotoSchema } from "../src/db/schemas/photos";
import { Project } from "../src/db/schemas/projects";
import { documentToRows } from "../src/editor/core/records";
import { loadProjectJson } from "../src/editor/core/serializer";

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
  const loaded = loadProjectJson(source.data ?? "");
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

async function createIndexes(): Promise<void> {
  await Promise.all(MODELS.map((model) => model.createIndexes()));
  console.log("Indexes created");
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
  console.log(
    `${projectIds.length} legacy projects (${isApply ? "apply" : "dry run"})`,
  );

  const outcomes = await projectIds.reduce<Promise<readonly ProjectOutcome[]>>(
    (previous, projectId) =>
      previous.then(async (done) => {
        const outcome = isApply
          ? await migrateProject(String(projectId))
          : await previewProject(String(projectId));
        console.log(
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
  console.log(
    `${outcomes.length - unreadable.length - skipped.length} migrated, ${skipped.length} skipped, ${unreadable.length} unreadable`,
  );
  unreadable.forEach((line) => console.log(`unreadable ${line}`));
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
