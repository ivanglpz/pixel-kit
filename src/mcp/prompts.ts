import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

function userMessage(text: string) {
  return {
    messages: [
      { role: "user" as const, content: { type: "text" as const, text } },
    ],
  };
}

function registerDesignPrompt(server: McpServer): void {
  server.registerPrompt(
    "design_page",
    {
      title: "Design a page",
      description: "Design a page of a pixel-kit project and build it.",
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
          "3. Use list_assets for images (upload_image_from_url adds one from the internet), search_icons for icons and search_fonts for text families.",
          "4. Lay the page out as nested auto layout frames with clear layer names.",
          "5. Build it with apply_operations, one call per section, passing the rev you read as expectedRev and $refs to nest new layers.",
          "6. Call screenshot to see the result, compare it with the brief and fix what's off.",
        ].join("\n"),
      ),
  );
}

function registerReviewPrompt(server: McpServer): void {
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
          "2. Call screenshot to see the page, then get_page_tree and get_nodes for the layers you need in detail.",
          "3. Report problems with alignment, spacing scale, contrast, text sizes, auto layout use and layer names, each with the layer id and the exact prop change that fixes it.",
        ].join("\n"),
      ),
  );
}

export function registerPrompts(server: McpServer): void {
  registerDesignPrompt(server);
  registerReviewPrompt(server);
}
