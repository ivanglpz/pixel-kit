import { z } from "zod";
import { getPage, type PageState } from "@/editor/agent";
import {
  freshComponentIndex,
  MAX_SCREENSHOT_SIDE,
  rasterizePage,
  type ComponentIndex,
} from "@/editor/server-raster";
import { MAX_SCREENSHOT_PAGES, SCREENSHOT_PAGES_CALL_COST } from "../call-cost";
import {
  AgentToolError,
  defineTool,
  MAX_MCP_RESPONSE_BASE64_CHARS,
} from "../define-tool";
import { toToon } from "../encode";
import { packPageShots, withTimeout, type PageShot } from "../page-shots";
import { requireProject } from "../project-context";
import { pageIdSchema, projectIdSchema } from "../schemas";

const DEFAULT_PAGES_SIDE = 768;
const MIN_PAGES_SIDE = 64;
const PAGE_TIMEOUT_MS = 8_000;

interface ShotRequest {
  readonly page: PageState;
  readonly components: ComponentIndex;
  readonly maxSide: number;
}

async function shootPage(request: ShotRequest): Promise<PageShot> {
  const { page } = request;
  const timed = await withTimeout(
    rasterizePage(page, {
      components: request.components,
      nodeId: null,
      scale: 1,
      maxSide: request.maxSide,
      background: null,
    }),
    PAGE_TIMEOUT_MS,
  );
  if (timed.kind === "timeout") {
    return {
      kind: "omitted",
      pageId: page.id,
      name: page.name,
      reason: "timeout",
    };
  }
  const raster = timed.value;
  if (raster.kind !== "png") {
    return {
      kind: "omitted",
      pageId: page.id,
      name: page.name,
      reason: "empty",
    };
  }
  return {
    kind: "image",
    pageId: page.id,
    name: page.name,
    base64: raster.png.toString("base64"),
    width: raster.width,
    height: raster.height,
    warnings: raster.warnings,
  };
}

function shootInSeries(
  pages: readonly PageState[],
  components: ComponentIndex,
  maxSide: number,
): Promise<readonly PageShot[]> {
  return pages.reduce<Promise<readonly PageShot[]>>(async (previous, page) => {
    const shots = await previous;
    const shot = await shootPage({ page, components, maxSide });
    return [...shots, shot];
  }, Promise.resolve([]));
}

function packedResponse(packed: ReturnType<typeof packPageShots>) {
  return {
    text: toToon({
      images: packed.images.map((shot) => ({
        pageId: shot.pageId,
        name: shot.name,
        width: shot.width,
        height: shot.height,
        warnings: shot.warnings.join("; "),
      })),
      omitted: packed.omitted.map((shot) => ({
        pageId: shot.pageId,
        name: shot.name,
        reason: shot.reason,
      })),
    }),
    images: packed.images.map((shot) => ({
      base64: shot.base64,
      mimeType: "image/png" as const,
    })),
  };
}

export const screenshotPagesTool = defineTool({
  name: "screenshot_pages",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: SCREENSHOT_PAGES_CALL_COST,
  title: "Screenshot pages",
  description: [
    `Returns one PNG per page for up to ${MAX_SCREENSHOT_PAGES} different pages of a project in one call, drawn like the editor's export with component instances resolved.`,
    "Suited to comparing screens or reviewing a redesign; screenshot covers one page or one layer in detail.",
    "The text part lists each image in order (pageId, name, width, height, warnings) and the pages left out in omitted with the reason: empty (no visible layers), timeout or too-large (the images together passed the response size; ask for fewer pages or a smaller maxSide).",
    `It counts as ${SCREENSHOT_PAGES_CALL_COST} calls in the rate limit.`,
  ].join(" "),
  input: {
    projectId: projectIdSchema,
    pageIds: z
      .array(pageIdSchema)
      .min(1)
      .max(MAX_SCREENSHOT_PAGES)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "must not repeat a page",
      })
      .describe(
        `1 to ${MAX_SCREENSHOT_PAGES} different page ids from get_project`,
      ),
    maxSide: z
      .number()
      .int()
      .min(MIN_PAGES_SIDE)
      .max(MAX_SCREENSHOT_SIDE)
      .default(DEFAULT_PAGES_SIDE)
      .describe("Longest side of each PNG in pixels"),
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    const missingIds = input.pageIds.filter(
      (pageId) => getPage(project.doc, pageId) === null,
    );
    if (missingIds.length > 0) {
      throw new AgentToolError(
        "not_found",
        `pages ${missingIds.map((id) => `"${id}"`).join(", ")} aren't in project "${input.projectId}". Call get_project to list its pages.`,
      );
    }
    const pages = input.pageIds.flatMap((pageId) => {
      const page = getPage(project.doc, pageId);
      return page === null ? [] : [page];
    });
    const shots = await shootInSeries(
      pages,
      freshComponentIndex(project.doc),
      input.maxSide,
    );
    const packed = packPageShots(shots, MAX_MCP_RESPONSE_BASE64_CHARS);
    return packedResponse(packed);
  },
});
