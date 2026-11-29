import mongoose from "mongoose";
import { v4 as createId } from "uuid";
import { DEFAULT_PAGE_COLOR } from "@/editor/document";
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

export async function createProjectWithFirstPage(
  input: ProjectCreationInput,
): Promise<CreatedProject> {
  const pageId = createId();
  const project = await mongoose.connection.transaction(async (session) => {
    const [created] = await Project.create(
      [
        {
          name: input.name,
          organization: input.organizationId,
          createdBy: input.userId,
          storage: "nodes",
          currentPageId: pageId,
          previewUrl: "./default_bg.png",
          version: 1,
          mode: "DESIGN_MODE",
          isPublic: false,
        },
      ],
      { session },
    );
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
