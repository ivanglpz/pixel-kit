import mongoose from "mongoose";
import {
  migrateLegacyProject,
  withResolvedData,
  type ProjectDataSource,
} from "./projectDocument";
import { readProjectStorage } from "./projectStorage";
import { PhotoSchema } from "./schemas/photos";
import { Project } from "./schemas/projects";

const COPY_SUFFIX = " copy";

interface SourceProject extends ProjectDataSource {
  readonly name: string;
  readonly organization: unknown;
  readonly previewUrl?: string;
  readonly version?: number;
  readonly mode?: string;
}

export type DuplicateResult =
  | { readonly kind: "duplicated"; readonly project: Record<string, unknown> }
  | { readonly kind: "not-found" };

function omitKeys(
  record: Readonly<Record<string, unknown>>,
  keys: readonly string[],
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => !keys.includes(key)),
  );
}

export async function duplicateProject(
  projectId: string,
  userId: string,
): Promise<DuplicateResult> {
  const source = await Project.findById(projectId).lean<SourceProject>();
  if (source === null) return { kind: "not-found" };

  const resolved = await withResolvedData(source);
  const photos = await PhotoSchema.find({ projectId: source._id }).lean();
  const writesNodes = readProjectStorage() === "nodes";

  return mongoose.connection.transaction(
    async (session): Promise<DuplicateResult> => {
      const [project] = await Project.create(
        [
          {
            name: `${source.name}${COPY_SUFFIX}`,
            organization: source.organization,
            createdBy: userId,
            data: resolved.data,
            previewUrl: source.previewUrl,
            version: source.version,
            mode: source.mode,
            isPublic: false,
          },
        ],
        { session },
      );

      if (writesNodes) {
        const migration = await migrateLegacyProject(
          { _id: project._id, data: resolved.data },
          session,
        );
        if (migration.kind === "unreadable") {
          throw new Error(
            `The project couldn't be copied (${migration.reason})`,
          );
        }
      }

      if (photos.length > 0) {
        await PhotoSchema.insertMany(
          photos.map((photo) => ({
            ...omitKeys(photo, ["_id"]),
            projectId: project._id,
          })),
          { session },
        );
      }

      return {
        kind: "duplicated",
        project: {
          ...omitKeys(project.toObject(), ["data"]),
          ...(writesNodes ? { storage: "nodes" } : {}),
        },
      };
    },
  );
}
