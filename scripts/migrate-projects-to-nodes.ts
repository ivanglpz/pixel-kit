/**
 * Moves every project stored as one `data` string (storage "legacy") to the
 * `pages` and `nodes` collections, and creates the declared indexes.
 *
 * Dry run by default (reads only, writes nothing):
 *   pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts
 * Apply:
 *   pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --apply
 *
 * Safe to run again: projects already in "nodes" are skipped and each project
 * moves in its own transaction. `data` stays in place, so the old format can
 * still be read. Projects with unreadable nodes are reported and left alone.
 */
import mongoose from "mongoose";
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
): Promise<ProjectDataSource | null> {
  return Project.findById(projectId).select("data").lean<ProjectDataSource>();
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

async function migrateProject(
  projectId: string,
  isApply: boolean,
): Promise<ProjectOutcome> {
  const source = await readSource(projectId);
  if (source === null) {
    return {
      projectId,
      check: { kind: "unreadable", reason: "missing", nodeCount: 0 },
    };
  }
  const check = checkSource(source);
  if (!isApply || check.kind === "unreadable") return { projectId, check };

  const result = await mongoose.connection.transaction((session) =>
    migrateLegacyProject(source, session),
  );
  return {
    projectId,
    check:
      result.kind === "migrated"
        ? check
        : { kind: "unreadable", reason: result.reason, nodeCount: 0 },
  };
}

async function main(): Promise<void> {
  const isApply = process.argv.includes("--apply");
  await DB_CONNECT();

  const projectIds = await Project.find({ storage: { $ne: "nodes" } }).distinct(
    "_id",
  );
  console.log(
    `${projectIds.length} legacy projects (${isApply ? "apply" : "dry run"})`,
  );

  const outcomes = await projectIds.reduce<Promise<readonly ProjectOutcome[]>>(
    (previous, projectId) =>
      previous.then(async (done) => {
        const outcome = await migrateProject(String(projectId), isApply);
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
  console.log(
    `${outcomes.length - unreadable.length} migrated, ${unreadable.length} unreadable`,
  );
  unreadable.forEach((line) => console.log(`unreadable ${line}`));

  if (isApply) {
    await Promise.all(MODELS.map((model) => model.createIndexes()));
    console.log("Indexes created");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
