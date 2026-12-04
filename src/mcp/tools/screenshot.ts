import { z } from "zod";
import {
  MAX_SCREENSHOT_SCALE,
  MAX_SCREENSHOT_SIDE,
  freshComponentIndex,
  MIN_SCREENSHOT_SCALE,
  rasterizePage,
} from "@/editor/server-raster";
import { SCREENSHOT_CALL_COST } from "@/utils/rateLimit";
import {
  AgentToolError,
  defineTool,
  MAX_MCP_RESPONSE_BASE64_CHARS,
} from "../define-tool";
import { toToon } from "../encode";
import { requirePage, requireProject } from "../project-context";
import {
  colorSchema,
  idSchema,
  pageIdSchema,
  projectIdSchema,
} from "../schemas";

const DEFAULT_SCREENSHOT_SIDE = 1568;
const MIN_SCREENSHOT_SIDE = 64;

export const screenshotTool = defineTool({
  name: "screenshot",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: false,
  cost: SCREENSHOT_CALL_COST,
  title: "Screenshot",
  description: [
    "Returns a PNG of a page, or of one layer and its children, drawn like the editor's export (same fonts, images and icons).",
    "nodeId null captures every layer of the page on the page color; a layer is captured on a transparent background unless you pass background.",
    `The image is scaled by scale and its longest side is capped at maxSide (at most ${MAX_SCREENSHOT_SIDE}).`,
    "The text part lists width, height, the captured bounds in page coordinates and warnings (images drawn as placeholders).",
    `It counts as ${SCREENSHOT_CALL_COST} calls in the rate limit.`,
  ].join(" "),
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
    nodeId: idSchema
      .nullable()
      .default(null)
      .describe(
        "Capture only this layer and its children, or null for the whole page",
      ),
    scale: z
      .number()
      .min(MIN_SCREENSHOT_SCALE)
      .max(MAX_SCREENSHOT_SCALE)
      .default(1)
      .describe("Pixels per canvas unit before the maxSide cap"),
    maxSide: z
      .number()
      .int()
      .min(MIN_SCREENSHOT_SIDE)
      .max(MAX_SCREENSHOT_SIDE)
      .default(DEFAULT_SCREENSHOT_SIDE)
      .describe("Longest side of the PNG in pixels"),
    background: colorSchema
      .nullable()
      .default(null)
      .describe(
        "Fill behind the layers, or null for the page color (page) or transparent (layer)",
      ),
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    const page = requirePage(project, input.pageId);
    const raster = await rasterizePage(page, {
      components: freshComponentIndex(project.doc),
      nodeId: input.nodeId,
      scale: input.scale,
      maxSide: input.maxSide,
      background: input.background,
    });
    if (raster.kind === "node-not-found") {
      throw new AgentToolError(
        "not_found",
        `layer "${input.nodeId}" isn't on page "${input.pageId}" or is hidden. Call get_page_tree to see the visible layers.`,
      );
    }
    if (raster.kind === "empty") {
      throw new AgentToolError(
        "not_found",
        `page "${input.pageId}" has no visible layers to capture. Add layers with apply_operations first.`,
      );
    }
    const base64 = raster.png.toString("base64");
    if (base64.length > MAX_MCP_RESPONSE_BASE64_CHARS) {
      throw new AgentToolError(
        "too_large",
        `the PNG is ${raster.width}x${raster.height} and too heavy to send. Call screenshot again with a smaller maxSide or scale, or a nodeId.`,
      );
    }
    return {
      text: toToon({
        width: raster.width,
        height: raster.height,
        bounds: raster.bounds,
        warnings: raster.warnings,
      }),
      image: { base64, mimeType: "image/png" },
    };
  },
});
