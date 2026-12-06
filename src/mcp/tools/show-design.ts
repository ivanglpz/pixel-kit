import { buildEmbedUrl } from "@/config/routes";
import { SITE_URL } from "@/config/seo";
import { issueEmbedLink } from "@/db/embedLinks";
import { freshComponentIndex, rasterizePage } from "@/editor/server-raster";
import { SCREENSHOT_CALL_COST } from "@/utils/rateLimit";
import {
  AgentToolError,
  defineWidgetTool,
  MAX_MCP_RESPONSE_BASE64_CHARS,
} from "../define-tool";
import { toToon } from "../encode";
import {
  requirePage,
  requireProject,
  type LoadedProject,
} from "../project-context";
import { pageIdSchema, projectIdSchema } from "../schemas";
import { sanitizeUserText } from "../untrusted";
import { DESIGN_WIDGET_URI } from "../widget/design-widget";

export const MAX_WIDGET_PAGES = 50;
const FALLBACK_IMAGE_SIDE = 1024;

const IMAGE_TOO_HEAVY_NOTE =
  "The PNG is too heavy to send. Call screenshot with a nodeId to see a layer.";

function describeProject(project: LoadedProject, pageId: string) {
  const listed = project.doc.pages.slice(0, MAX_WIDGET_PAGES);
  return {
    projectId: project.access.projectId,
    projectName: sanitizeUserText(project.name),
    pageId,
    rev: project.rev,
    pages: listed.map((entry) => ({
      id: entry.id,
      name: sanitizeUserText(entry.name),
    })),
    truncated: project.doc.pages.length > listed.length,
  };
}

function hiddenLinks(link: {
  readonly token: string;
  readonly expiresAt: number;
}) {
  return {
    embedUrls: {
      en: buildEmbedUrl(SITE_URL, link.token, "en"),
      es: buildEmbedUrl(SITE_URL, link.token, "es"),
    },
    expiresAt: link.expiresAt,
  };
}

export const showDesignTool = defineWidgetTool({
  name: "show_design",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: SCREENSHOT_CALL_COST,
  widgetUri: DESIGN_WIDGET_URI,
  title: "Show design",
  description: [
    "Shows a page of a project in an interactive viewer with pan, zoom and a page selector, and returns a PNG of the page for clients without widgets.",
    "The viewer link is private to this result, expires in 15 minutes and isn't listed anywhere; nothing is published or changed.",
    "The text part lists width, height and warnings (images drawn as placeholders).",
    `It counts as ${SCREENSHOT_CALL_COST} calls in the rate limit.`,
  ].join(" "),
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    const page = requirePage(project, input.pageId);
    const raster = await rasterizePage(page, {
      components: freshComponentIndex(project.doc),
      nodeId: null,
      scale: 1,
      maxSide: FALLBACK_IMAGE_SIDE,
      background: null,
    });
    if (raster.kind !== "png") {
      throw new AgentToolError(
        "not_found",
        `page "${input.pageId}" has no visible layers to show. Add layers with apply_operations first.`,
      );
    }
    const base64 = raster.png.toString("base64");
    const hasImage = base64.length <= MAX_MCP_RESPONSE_BASE64_CHARS;
    const link = issueEmbedLink(project.access.projectId, page.id);
    return {
      text: toToon({
        width: raster.width,
        height: raster.height,
        warnings: raster.warnings,
        ...(hasImage ? {} : { note: IMAGE_TOO_HEAVY_NOTE }),
      }),
      image: hasImage ? { base64, mimeType: "image/png" } : null,
      structured: describeProject(project, page.id),
      hiddenMeta: hiddenLinks(link),
    };
  },
});
