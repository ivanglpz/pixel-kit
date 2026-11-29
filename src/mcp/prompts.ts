import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

function userMessage(text: string) {
  return {
    messages: [
      { role: "user" as const, content: { type: "text" as const, text } },
    ],
  };
}

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    "design_page",
    {
      title: "Design a page",
      description: "Plan a design for a page of a pixel-kit project.",
      argsSchema: {
        projectId: z.string().describe("Project id from list_projects"),
        pageId: z.string().describe("Page id from get_project"),
        brief: z.string().describe("What the page should show"),
      },
    },
    ({ projectId, pageId, brief }) =>
      userMessage(
        [
          `Design page "${pageId}" of pixel-kit project "${projectId}".`,
          `Brief: ${brief}`,
          "1. Read pixelkit://docs/design-guide and pixelkit://docs/node-schema.",
          "2. Call get_project and get_page_tree to see what is already there.",
          "3. Use list_assets for images and search_icons for icons.",
          "4. Lay the page out as nested auto layout frames and list every layer with its kind, name, parent and the props that differ from the defaults.",
        ].join("\n"),
      ),
  );
  server.registerPrompt(
    "review_page",
    {
      title: "Review a page",
      description:
        "Review the layout, spacing, hierarchy and naming of a pixel-kit page.",
      argsSchema: {
        projectId: z.string().describe("Project id from list_projects"),
        pageId: z.string().describe("Page id from get_project"),
      },
    },
    ({ projectId, pageId }) =>
      userMessage(
        [
          `Review page "${pageId}" of pixel-kit project "${projectId}".`,
          "1. Read pixelkit://docs/design-guide.",
          "2. Call get_page_tree, then get_nodes for the layers you need in detail.",
          "3. Report problems with alignment, spacing scale, contrast, text sizes, auto layout use and layer names, each with the layer id and the exact prop change that fixes it.",
        ].join("\n"),
      ),
  );
}
