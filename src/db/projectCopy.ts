import mongoose, { type ClientSession } from "mongoose";
import type { DocumentState } from "@/editor/document";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import { copyProjectAssets } from "./assets";
import {
  readProjectDocumentState,
  writeDocumentRows,
  type ProjectDataSource,
} from "./projectDocument";
import { Project } from "./schemas/projects";

const COPY_SUFFIX = " copy";

const DUPLICATE_SOURCE_FIELDS =
  "name organization previewUrl version mode storage currentPageId";

const TEMPLATE_SOURCE_FIELDS = "name previewUrl storage currentPageId";

interface SourceProject extends ProjectDataSource {
  readonly name: string;
  readonly organization: unknown;
  readonly previewUrl?: string;
  readonly version?: number;
  readonly mode?: string;
}

type TemplateSource = Pick<
  SourceProject,
  "_id" | "name" | "previewUrl" | "storage" | "currentPageId"
>;

interface ProjectCopyFields {
  readonly name: string;
  readonly organization: unknown;
  readonly createdBy: unknown;
  readonly previewUrl?: string;
  readonly version?: number;
  readonly mode?: string;
}

export type DuplicateResult =
  | { readonly kind: "duplicated"; readonly project: Record<string, unknown> }
  | { readonly kind: "not-found" };

export type TemplateCopyResult =
  | { readonly kind: "copied"; readonly projectId: string }
  | { readonly kind: "not-found" };

export interface TemplateCopyInput {
  readonly templateId: string;
  readonly organizationId: unknown;
  readonly userId: unknown;
}

async function readCopyDocument(
  source: ProjectDataSource,
): Promise<DocumentState> {
  const loaded = await readProjectDocumentState(source, NO_SERVER_TIMING);
  if (loaded.kind === "unreadable") {
    throw new Error(`The project couldn't be copied (${loaded.reason})`);
  }
  return loaded.doc;
}

async function insertProjectCopy(
  fields: ProjectCopyFields,
  doc: DocumentState,
  session: ClientSession,
) {
  const [project] = await Project.create(
    [{ ...fields, storage: "nodes", isPublic: false }],
    { session },
  );
  await writeDocumentRows(project._id, doc, session);
  return project;
}

export async function duplicateProject(
  projectId: string,
  userId: string,
): Promise<DuplicateResult> {
  const source = await Project.findById(projectId)
    .select(DUPLICATE_SOURCE_FIELDS)
    .lean<SourceProject>();
  if (source === null) return { kind: "not-found" };

  const doc = await readCopyDocument(source);

  return mongoose.connection.transaction(
    async (session): Promise<DuplicateResult> => {
      const project = await insertProjectCopy(
        {
          name: `${source.name}${COPY_SUFFIX}`,
          organization: source.organization,
          createdBy: userId,
          previewUrl: source.previewUrl,
          version: source.version,
          mode: source.mode,
        },
        doc,
        session,
      );

      await copyProjectAssets({
        sourceProjectId: String(source._id),
        targetProjectId: project._id.toString(),
        organizationId: String(source.organization),
        session,
      });

      return { kind: "duplicated", project: project.toObject() };
    },
  );
}

export async function copyTemplateProject(
  input: TemplateCopyInput,
): Promise<TemplateCopyResult> {
  const template = await Project.findById(input.templateId)
    .select(TEMPLATE_SOURCE_FIELDS)
    .lean<TemplateSource>();
  if (template === null) return { kind: "not-found" };

  const doc = await readCopyDocument(template);

  return mongoose.connection.transaction(
    async (session): Promise<TemplateCopyResult> => {
      const project = await insertProjectCopy(
        {
          name: template.name,
          organization: input.organizationId,
          createdBy: input.userId,
          previewUrl: template.previewUrl,
          version: 1,
          mode: "DESIGN_MODE",
        },
        doc,
        session,
      );
      return { kind: "copied", projectId: project._id.toString() };
    },
  );
}
