import mongoose from "mongoose";
import { v4 as createId } from "uuid";
import { DEFAULT_PAGE_COLOR } from "@/editor/document";
import { readProjectStorage } from "./projectStorage";
import { Page } from "./schemas/pages";
import { Project } from "./schemas/projects";

export const FIRST_PAGE_NAME = "Page 1";

export interface ProjectCreationInput {
  readonly name: string;
  readonly organizationId: string;
  readonly userId: string;
}

export interface CreatedProject {
  readonly projectId: string;
  readonly pageId: string;
  readonly rev: number;
  readonly project: Readonly<Record<string, unknown>>;
}

function firstPageData(pageId: string): string {
  return JSON.stringify({
    DESIGN_MODE: {
      LIST: [
        {
          id: pageId,
          name: FIRST_PAGE_NAME,
          color: DEFAULT_PAGE_COLOR,
          isVisible: true,
          SHAPES: { LIST: [] },
        },
      ],
    },
  });
}

export async function createProjectWithFirstPage(
  input: ProjectCreationInput,
): Promise<CreatedProject> {
  const pageId = createId();
  const storage = readProjectStorage();
  const project = await mongoose.connection.transaction(async (session) => {
    const [created] = await Project.create(
      [
        {
          name: input.name,
          organization: input.organizationId,
          createdBy: input.userId,
          data: firstPageData(pageId),
          ...(storage === "nodes" ? { storage, currentPageId: pageId } : {}),
          previewUrl: "./default_bg.png",
          version: 1,
          mode: "DESIGN_MODE",
          isPublic: false,
        },
      ],
      { session },
    );
    if (storage === "legacy") return created.toObject();

    await Page.create(
      [
        {
          projectId: created._id,
          pageId,
          name: FIRST_PAGE_NAME,
          color: DEFAULT_PAGE_COLOR,
          isVisible: true,
          viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
          rootIds: [],
          order: 0,
        },
      ],
      { session },
    );
    return created.toObject();
  });
  return {
    projectId: project._id.toString(),
    pageId,
    rev: project.rev,
    project,
  };
}
