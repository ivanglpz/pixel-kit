import { z } from "zod";
import { captureServerEvent } from "@/analytics/server";
import {
  CODE_FORMATS,
  exportPageCode,
  freshComponentIndex,
} from "@/editor/agent";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { AgentToolError, defineTool } from "../define-tool";
import { toToon } from "../encode";
import { requirePage, requireProject } from "../project-context";
import {
  idSchema,
  MAX_NODE_IDS,
  pageIdSchema,
  projectIdSchema,
} from "../schemas";
import { sanitizeUserText } from "../untrusted";

const MAX_CODE_CHARS = 120_000;
const MAX_COMPONENT_NAME_LENGTH = 60;
const DEFAULT_COMPONENT_NAME = "Design";

export const exportCodeTool = defineTool({
  name: "export_code",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Export code",
  description: [
    "Exports layers or a whole page as code to copy into a repo: format react gives one React component styled with Tailwind classes, format html gives plain HTML with inline styles.",
    "nodeIds null exports every layer of the page on the page color; a list exports just those layers and their children.",
    "Every layer is positioned absolutely at its size in the canvas (frames, text, images, icons and drawings), so the result looks like the design, not like a responsive layout.",
    "The text part lists format, layers, fonts to load, warnings and ids that were not found; after a blank line comes the code.",
  ].join(" "),
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
    nodeIds: z
      .array(idSchema)
      .min(1)
      .max(MAX_NODE_IDS)
      .nullable()
      .default(null)
      .describe(
        `Layer ids from get_page_tree (up to ${MAX_NODE_IDS}), or null for the whole page`,
      ),
    format: z.enum(CODE_FORMATS).describe("react (Tailwind) or html"),
    componentName: z
      .string()
      .trim()
      .max(MAX_COMPONENT_NAME_LENGTH)
      .default(DEFAULT_COMPONENT_NAME)
      .describe(
        "Name of the React component in PascalCase, used for react only",
      ),
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    const page = requirePage(project, input.pageId);
    const result = exportPageCode(page, freshComponentIndex(project.doc), {
      format: input.format,
      rootIds: input.nodeIds,
      componentName: input.componentName,
    });
    if (result === null) {
      throw new AgentToolError(
        "not_found",
        input.nodeIds === null
          ? `page "${input.pageId}" has no visible layers to export. Add layers with apply_operations first.`
          : "none of those layers is on the page or visible. Call get_page_tree to see the visible layers.",
      );
    }
    if (result.code.length > MAX_CODE_CHARS) {
      throw new AgentToolError(
        "too_large",
        `the ${input.format} code has ${result.layerCount} layers and is too long to send. Call export_code again with nodeIds for one section at a time.`,
      );
    }
    await captureServerEvent("code_exported", ctx.userId, ctx.clientIp, {
      format: input.format,
      scope: input.nodeIds === null ? "page" : "selection",
      layers: result.layerCount,
    });
    const summary = toToon({
      format: result.format,
      layers: result.layerCount,
      fonts: result.fonts,
      warnings: result.warnings,
      missingIds: result.missingIds,
    });
    return {
      text: `${summary}\n\n${sanitizeUserText(result.code, MAX_CODE_CHARS)}`,
    };
  },
});
