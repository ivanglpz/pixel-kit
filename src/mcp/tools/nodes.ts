import { z } from "zod";
import {
  describeNodes,
  MAX_TREE_TEXT_LENGTH,
  toCompactTree,
  type CompactTree,
} from "@/editor/agent";
import { AgentToolError, defineTool } from "../define-tool";
import { toToon } from "../encode";
import { requirePage, requireProject } from "../project-context";
import {
  DEFAULT_TREE_NODES,
  idSchema,
  limitSchema,
  MAX_NODE_IDS,
  MAX_TREE_CHARS,
  MAX_TREE_DEPTH,
  MAX_TREE_NODES,
  pageIdSchema,
  projectIdSchema,
} from "../schemas";

function describeCut(tree: CompactTree, maxNodes: number): string | null {
  if (tree.cutBy === "maxNodes") {
    return `The tree was cut at ${maxNodes} layers. Read the rest with rootId on a layer that has childCount.`;
  }
  if (tree.cutBy === "maxChars") {
    return `The tree was cut at ${tree.nodes.length} layers to keep the response small. Read the rest with rootId on a layer that has childCount, or lower depth.`;
  }
  return null;
}

export const getPageTreeTool = defineTool({
  name: "get_page_tree",
  access: "read",
  title: "Get page tree",
  description: [
    "Returns the layer tree of a page in TOON.",
    "nodes: one row per layer (id, parent, kind, name, x, y, w, h, childCount). x and y are relative to the parent. childCount is set only when the layer's children were cut by depth or maxNodes.",
    `props: one row per prop that differs from the default (see the pixelkit://docs/node-schema resource). Text longer than ${MAX_TREE_TEXT_LENGTH} characters ends with "…"; get_nodes returns it whole.`,
    "When truncated is true, the hint says how to read the rest.",
    "For big pages, pass rootId and depth to read one branch at a time.",
  ].join(" "),
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
    rootId: idSchema
      .nullable()
      .default(null)
      .describe("Read only this layer and its descendants, or null for all"),
    depth: z
      .number()
      .int()
      .min(1)
      .max(MAX_TREE_DEPTH)
      .nullable()
      .default(null)
      .describe("Levels to include; 1 returns only the starting layers"),
    maxNodes: limitSchema(MAX_TREE_NODES, DEFAULT_TREE_NODES),
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    const page = requirePage(project, input.pageId);
    const tree = toCompactTree(page, input.rootId, {
      depth: input.depth,
      maxNodes: input.maxNodes,
      maxChars: MAX_TREE_CHARS,
    });
    if (tree === null) {
      throw new AgentToolError(
        "not_found",
        `layer "${input.rootId}" isn't on page "${input.pageId}". Call get_page_tree with rootId null to see the page.`,
      );
    }
    return {
      text: toToon({
        rev: project.rev,
        pageId: page.id,
        truncated: tree.cutBy !== null,
        hint: describeCut(tree, input.maxNodes),
        nodes: tree.nodes,
        props: tree.props,
      }),
    };
  },
});

export const getNodesTool = defineTool({
  name: "get_nodes",
  access: "read",
  title: "Get layers",
  description:
    "Returns every editable prop of the given layers plus their bounds in page (world) coordinates. Use it before changing a layer you only know from get_page_tree.",
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
    nodeIds: z
      .array(idSchema)
      .min(1)
      .max(MAX_NODE_IDS)
      .describe(`Up to ${MAX_NODE_IDS} layer ids from get_page_tree`),
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    const page = requirePage(project, input.pageId);
    const lookup = describeNodes(page, input.nodeIds);
    return {
      text: toToon({
        rev: project.rev,
        nodes: lookup.nodes,
        missingIds: lookup.missingIds,
      }),
    };
  },
});
