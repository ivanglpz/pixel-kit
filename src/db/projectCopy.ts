import { suggestShareSlug } from "@/domain/share-slug";
import {
  detachVariableBindings,
  findImageUsages,
  type DocumentState,
} from "@/editor/document";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import { copyProjectAssets, copyRemixAssets } from "./assets";
import { getDatabase } from "./ports/database";
import { transactWithSlugRetry } from "./slugRetry";
import {
  DEFAULT_PROJECT_PREVIEW_URL,
  type ProjectRecord,
} from "./ports/records";
import type { Repositories } from "./ports/repositories";
import { readDocumentState, writeDocument } from "./projectDocument";
import { toProjectResponse } from "./projectResponse";
import { readOrganizationSlug } from "./shareLinks";

const COPY_SUFFIX = " copy";

const COPY_VERSION = 1;

const COPY_MODE = "DESIGN_MODE";

interface ProjectCopyFields {
  readonly name: string;
  readonly organizationId: string;
  readonly createdById: string;
  readonly previewUrl: string;
  readonly version: number;
  readonly mode: string;
}

export type DuplicateResult =
  | { readonly kind: "duplicated"; readonly project: Record<string, unknown> }
  | { readonly kind: "not-found" };

export type TemplateCopyResult =
  | { readonly kind: "copied"; readonly projectId: string }
  | { readonly kind: "not-found" };

export type RemixResult =
  | { readonly kind: "remixed"; readonly project: Record<string, unknown> }
  | { readonly kind: "not-found" };

export interface RemixInput {
  readonly projectId: string;
  readonly organizationId: string;
  readonly userId: string;
}

export interface TemplateCopyInput {
  readonly templateId: string;
  readonly organizationId: unknown;
  readonly userId: unknown;
}

async function readCopyDocument(source: ProjectRecord): Promise<DocumentState> {
  const loaded = await readDocumentState(source, NO_SERVER_TIMING);
  if (loaded.kind === "unreadable") {
    throw new Error(`The project couldn't be copied (${loaded.reason})`);
  }
  return loaded.doc;
}

function readCopyPreviewUrl(source: ProjectRecord): string {
  return source.previewUrl === null
    ? DEFAULT_PROJECT_PREVIEW_URL
    : source.previewUrl;
}

async function insertProjectCopy(
  tx: Repositories,
  fields: ProjectCopyFields,
  doc: DocumentState,
): Promise<ProjectRecord> {
  const project = await tx.projects.create({
    ...fields,
    slugBase: suggestShareSlug("project", fields.name),
    storage: "nodes",
    currentPageId: null,
    isPublic: false,
    guestImportId: null,
    prompt: "",
  });
  await writeDocument(tx, project.id, doc);
  return project;
}

export async function duplicateProject(
  projectId: string,
  userId: string,
): Promise<DuplicateResult> {
  const db = await getDatabase();
  const source = await db.projects.findById(projectId);
  if (source === null) return { kind: "not-found" };

  const doc = await readCopyDocument(source);

  return transactWithSlugRetry(db, async (tx): Promise<DuplicateResult> => {
    const project = await insertProjectCopy(
      tx,
      {
        name: `${source.name}${COPY_SUFFIX}`,
        organizationId: source.organizationId,
        createdById: userId,
        previewUrl: readCopyPreviewUrl(source),
        version: source.version,
        mode: source.mode,
      },
      doc,
    );

    await copyProjectAssets(tx, {
      sourceProjectId: source.id,
      targetProjectId: project.id,
      organizationId: source.organizationId,
    });

    return {
      kind: "duplicated",
      project: toProjectResponse(
        project,
        await readOrganizationSlug(tx, project.organizationId),
      ),
    };
  });
}

export async function copyTemplateProject(
  input: TemplateCopyInput,
): Promise<TemplateCopyResult> {
  const db = await getDatabase();
  const template = await db.projects.findById(input.templateId);
  if (template === null) return { kind: "not-found" };

  const doc = await readCopyDocument(template);

  return transactWithSlugRetry(db, async (tx): Promise<TemplateCopyResult> => {
    const project = await insertProjectCopy(
      tx,
      {
        name: template.name,
        organizationId: String(input.organizationId),
        createdById: String(input.userId),
        previewUrl: readCopyPreviewUrl(template),
        version: COPY_VERSION,
        mode: COPY_MODE,
      },
      doc,
    );
    return { kind: "copied", projectId: project.id };
  });
}

export async function remixPublicProject(
  input: RemixInput,
): Promise<RemixResult> {
  const db = await getDatabase();
  const source = await db.projects.findById(input.projectId);
  if (source === null || !source.isPublic) return { kind: "not-found" };

  const doc = detachVariableBindings(await readCopyDocument(source));

  return transactWithSlugRetry(db, async (tx): Promise<RemixResult> => {
    const project = await insertProjectCopy(
      tx,
      {
        name: source.name,
        organizationId: input.organizationId,
        createdById: input.userId,
        previewUrl: readCopyPreviewUrl(source),
        version: COPY_VERSION,
        mode: COPY_MODE,
      },
      doc,
    );

    await copyRemixAssets(tx, {
      sourceProjectId: source.id,
      sourceOrganizationId: source.organizationId,
      imageUrls: [...findImageUsages(doc.pages).keys()],
      targetProjectId: project.id,
      organizationId: input.organizationId,
      userId: input.userId,
    });

    return {
      kind: "remixed",
      project: toProjectResponse(
        project,
        await readOrganizationSlug(tx, project.organizationId),
      ),
    };
  });
}
