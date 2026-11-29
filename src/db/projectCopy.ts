import mongoose from "mongoose";
import type { DocumentState } from "@/editor/document";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import { copyProjectAssets } from "./assets";
import {
  readProjectDocumentState,
  withResolvedData,
  writeDocumentRows,
  type ProjectDataSource,
} from "./projectDocument";
import { readProjectStorage } from "./projectStorage";
import { Project } from "./schemas/projects";

const COPY_SUFFIX = " copy";

interface SourceProject extends ProjectDataSource {
  readonly name: string;
  readonly organization: unknown;
  readonly previewUrl?: string;
  readonly version?: number;
  readonly mode?: string;
}

type CopySource =
  | { readonly kind: "rows"; readonly doc: DocumentState }
  | { readonly kind: "data"; readonly data: string };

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

async function readCopySource(
  source: SourceProject,
  writesNodes: boolean,
): Promise<CopySource> {
  if (!writesNodes) {
    const resolved = await withResolvedData(source, NO_SERVER_TIMING);
    return { kind: "data", data: resolved.data };
  }
  const loaded = await readProjectDocumentState(source, NO_SERVER_TIMING);
  if (loaded.kind === "invalid") {
    throw new Error(`The project couldn't be copied (${loaded.reason})`);
  }
  if (loaded.dropped.length > 0) {
    throw new Error("The project couldn't be copied (dropped-nodes)");
  }
  return { kind: "rows", doc: loaded.doc };
}

export async function duplicateProject(
  projectId: string,
  userId: string,
): Promise<DuplicateResult> {
  const source = await Project.findById(projectId).lean<SourceProject>();
  if (source === null) return { kind: "not-found" };

  const writesNodes = readProjectStorage() === "nodes";
  const copy = await readCopySource(source, writesNodes);

  return mongoose.connection.transaction(
    async (session): Promise<DuplicateResult> => {
      const [project] = await Project.create(
        [
          {
            name: `${source.name}${COPY_SUFFIX}`,
            organization: source.organization,
            createdBy: userId,
            ...(copy.kind === "data" ? { data: copy.data } : {}),
            previewUrl: source.previewUrl,
            version: source.version,
            mode: source.mode,
            isPublic: false,
          },
        ],
        { session },
      );

      if (copy.kind === "rows") {
        await writeDocumentRows(project._id, copy.doc, session);
      }

      await copyProjectAssets({
        sourceProjectId: String(source._id),
        targetProjectId: project._id.toString(),
        organizationId: String(source.organization),
        session,
      });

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
