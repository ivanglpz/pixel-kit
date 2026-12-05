import { suggestShareSlug } from "@/domain/share-slug";
import { v4 as createId } from "uuid";
import { DEFAULT_PAGE_COLOR, type PageRow } from "@/editor/document";
import { getDatabase } from "./ports/database";
import { transactWithSlugRetry } from "./slugRetry";
import { DEFAULT_PROJECT_PREVIEW_URL } from "./ports/records";
import { toProjectResponse } from "./projectResponse";
import { readOrganizationSlug } from "./shareLinks";

export const FIRST_PAGE_NAME = "Page 1";

export interface ProjectCreationInput {
  readonly name: string;
  readonly organizationId: string;
  readonly userId: string;
}

export interface PromptedProjectInput extends ProjectCreationInput {
  readonly prompt: string;
}

export interface CreatedProject {
  readonly projectId: string;
  readonly pageId: string;
  readonly rev: number;
  readonly project: Readonly<Record<string, unknown>>;
}

function firstPage(pageId: string): PageRow {
  return {
    pageId,
    name: FIRST_PAGE_NAME,
    color: DEFAULT_PAGE_COLOR,
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: [],
    order: 0,
  };
}

export async function createProjectWithPrompt(
  input: PromptedProjectInput,
): Promise<CreatedProject> {
  const pageId = createId();
  const db = await getDatabase();
  const project = await transactWithSlugRetry(db, async (tx) => {
    const created = await tx.projects.create({
      name: input.name,
      slugBase: suggestShareSlug("project", input.name),
      organizationId: input.organizationId,
      createdById: input.userId,
      storage: "nodes",
      currentPageId: pageId,
      previewUrl: DEFAULT_PROJECT_PREVIEW_URL,
      version: 1,
      mode: "DESIGN_MODE",
      isPublic: false,
      guestImportId: null,
      prompt: input.prompt,
    });
    await tx.documents.applyOps(created.id, [
      { kind: "upsertPage", page: firstPage(pageId) },
    ]);
    return {
      created,
      organizationSlug: await readOrganizationSlug(tx, input.organizationId),
    };
  });
  return {
    projectId: project.created.id,
    pageId,
    rev: project.created.rev,
    project: toProjectResponse(project.created, project.organizationSlug),
  };
}

export function createProjectWithFirstPage(
  input: ProjectCreationInput,
): Promise<CreatedProject> {
  return createProjectWithPrompt({ ...input, prompt: "" });
}
