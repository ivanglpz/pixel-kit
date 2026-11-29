import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { readProjectStorage } from "@/db/projectStorage";
import { Page } from "@/db/schemas/pages";
import { Project } from "@/db/schemas/projects";
import { DEFAULT_PAGE_COLOR } from "@/editor/document";
import { canManageProjects } from "@/utils/organizationPermissions";
import { sanitizeInput } from "@/utils/sanitize";
import mongoose from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";
import { v4 as uuidv4 } from "uuid";

const FIRST_PAGE_NAME = "Page 1";

type ResponseData =
  | { message: string; data: Record<string, unknown> }
  | { error: string };

function withoutData(
  project: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(project).filter(([key]) => key !== "data"),
  );
}

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name, organization } = sanitizeInput(req.body);

  if (!name || !organization) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const membership = await findMembership(req.userId, organization);
    if (membership === null || !canManageProjects(membership.role)) {
      return res.status(403).json({
        error: "Not authorized to create projects in this organization",
      });
    }

    const pageId = uuidv4();
    const storage = readProjectStorage();
    const createdProject = await mongoose.connection.transaction(
      async (session) => {
        const [project] = await Project.create(
          [
            {
              name,
              organization,
              createdBy: req.userId,
              data: JSON.stringify({
                DESIGN_MODE: {
                  LIST: [
                    {
                      id: pageId,
                      name: FIRST_PAGE_NAME,
                      color: DEFAULT_PAGE_COLOR,
                      isVisible: true,
                      SHAPES: {
                        LIST: [],
                      },
                    },
                  ],
                },
              }),
              ...(storage === "nodes"
                ? { storage, currentPageId: pageId }
                : {}),
              previewUrl: "./default_bg.png",
              version: 1,
              mode: "DESIGN_MODE",
              isPublic: false,
            },
          ],
          { session },
        );
        if (storage === "legacy") return project.toObject();

        await Page.create(
          [
            {
              projectId: project._id,
              pageId,
              name: FIRST_PAGE_NAME,
              color: DEFAULT_PAGE_COLOR,
              isVisible: true,
              viewport: {
                scale: { x: 1, y: 1 },
                position: { x: 0, y: 0 },
              },
              rootIds: [],
              order: 0,
            },
          ],
          { session },
        );
        return project.toObject();
      },
    );
    const newProject = withoutData(createdProject);

    return res.status(201).json({
      message: "Project created successfully",
      data: newProject,
    });
  } catch (error) {
    console.error("Error while creating project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
