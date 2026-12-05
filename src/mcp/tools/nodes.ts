import type { AgentContext } from "@/db/accessTokens";
import { hasPermission } from "@/domain/mcp-oauth";
import type { DeepReadonly } from "@/domain/readonly";
import { z } from "zod";
import {
  describeNodes,
  describeOverridableProps,
  freshComponentIndex,
  MAX_TREE_TEXT_LENGTH,
  parseNodeSpec,
  parsePropPatch,
  toCompactTree,
  type AgentOperation,
  type CompactTree,
} from "@/editor/agent";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { loadOperationResources, runAgentEdit } from "../agent-edit";
import { AgentToolError, defineTool } from "../define-tool";
import { gateDeletion, previewText } from "../delete-gate";
import {
  deletionState,
  describeDeletion,
  existingDeleteTargets,
} from "../delete-preview";
import { toToon } from "../encode";
import {
  requirePage,
  requireProject,
  requireProjectAccess,
} from "../project-context";
import {
  confirmSchema,
  DEFAULT_TREE_NODES,
  expectedRevSchema,
  idSchema,
  limitSchema,
  MAX_NODE_IDS,
  MAX_OPERATIONS,
  MAX_TREE_CHARS,
  MAX_TREE_DEPTH,
  MAX_TREE_NODES,
  operationSchema,
  pageIdSchema,
  projectIdSchema,
  type OperationInput,
} from "../schemas";

const COMPONENT_OPERATIONS_HELP = [
  "Components: make_component (a FRAME becomes a component), add_variant (adds a variant and turns the component into a set), insert_instance (places an instance of a component or of a set's variant), swap_instance, detach_instance (turns an instance into plain layers) and reset_overrides.",
  `An update on "instanceId>childId" (from get_page_tree with expandInstances) saves an override on that instance. By layer kind it takes ${describeOverridableProps()}; give an IMAGE layer a new image with image: { assetId } next to props.`,
].join(" ");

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
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Get page tree",
  description: [
    "Returns the layer tree of a page in TOON.",
    "nodes: one row per layer (id, parent, kind, name, x, y, w, h, childCount, component, variant, overrides). x and y are relative to the parent. childCount is set only when the layer's children were cut by depth or maxNodes.",
    "An INSTANCE row names its component, its variant and its overrides (path:prop); expandInstances lists the layers inside it.",
    `props: one row per prop that differs from the default or is bound to a variable (see the pixelkit://docs/node-schema resource); var is the bound variable's name, or null. Text longer than ${MAX_TREE_TEXT_LENGTH} characters ends with "…"; get_nodes returns it whole.`,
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
    expandInstances: z
      .boolean()
      .default(false)
      .describe(
        "Also list the layers inside each INSTANCE, with instanceId>childId ids you can pass to update",
      ),
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    const page = requirePage(project, input.pageId);
    const tree = toCompactTree(
      page,
      input.rootId,
      {
        depth: input.depth,
        maxNodes: input.maxNodes,
        maxChars: MAX_TREE_CHARS,
      },
      project.doc.variables,
      {
        index: freshComponentIndex(project.doc),
        expand: input.expandInstances,
      },
    );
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
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Get layers",
  description:
    "Returns every editable prop of the given layers (bound props hold the variable's current value) plus their bounds in page (world) coordinates and bindings (prop, variableId, name, status ok or missing; a missing variable keeps its last value). It gives the detail get_page_tree leaves out. Layers that don't fit in one response come back in skippedIds; ask for them in another call.",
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
    const lookup = describeNodes(
      page,
      input.nodeIds,
      { maxChars: MAX_TREE_CHARS },
      project.doc.variables,
    );
    return {
      text: toToon({
        rev: project.rev,
        nodes: lookup.nodes,
        missingIds: lookup.missingIds,
        skippedIds: lookup.skippedIds,
        hint:
          lookup.skippedIds.length === 0
            ? null
            : `${lookup.skippedIds.length} layers were left out to keep the response small. Call get_nodes again with skippedIds.`,
      }),
    };
  },
});

function invalidSpec(path: string, message: string): AgentToolError {
  return new AgentToolError(
    "invalid_input",
    `${path} ${message}. Fix it and call apply_operations again.`,
  );
}

function toCreateOperation(
  operation: DeepReadonly<Extract<OperationInput, { kind: "create" }>>,
  path: string,
): AgentOperation {
  const spec = parseNodeSpec(operation.node, `${path}.node`);
  if (spec.kind === "invalid") throw invalidSpec(spec.path, spec.message);
  return { ...operation, node: spec.draft };
}

function toUpdateOperation(
  operation: DeepReadonly<Extract<OperationInput, { kind: "update" }>>,
  path: string,
): AgentOperation {
  const patch = parsePropPatch(operation.props, `${path}.props`);
  if (patch.kind === "invalid") {
    throw invalidSpec(patch.path, patch.message);
  }
  return {
    kind: "update",
    target: operation.target,
    props: patch.patch,
    image: "image" in operation ? operation.image : null,
    variables: patch.variables,
  };
}

function toAgentOperation(
  operation: DeepReadonly<OperationInput>,
  index: number,
): AgentOperation {
  const path = `operations.${index}`;
  if (operation.kind === "create") return toCreateOperation(operation, path);
  if (operation.kind === "update") return toUpdateOperation(operation, path);
  return operation;
}

interface DeletionRequest {
  readonly projectId: string;
  readonly pageId: string;
  readonly confirm: string | null;
}

async function deletionPreviewFor(
  ctx: AgentContext,
  input: DeletionRequest,
  operations: readonly AgentOperation[],
): Promise<string | null> {
  const targets = existingDeleteTargets(operations);
  if (targets.length === 0) return null;
  const project = await requireProject(ctx, input.projectId);
  const page = requirePage(project, input.pageId);
  const gate = gateDeletion({
    ctx,
    tool: "apply_operations",
    targetId: input.pageId,
    state: deletionState(project.rev, input.pageId, targets),
    confirm: input.confirm,
  });
  if (gate.kind === "confirmed") return null;
  return previewText("apply_operations", gate.code, {
    page: { id: page.id, name: page.name },
    rev: project.rev,
    ...describeDeletion(page, targets),
  });
}

export function requireDeletePermissionFor(
  ctx: AgentContext,
  operations: readonly DeepReadonly<OperationInput>[],
): void {
  const deletes = operations.some((operation) => operation.kind === "delete");
  if (deletes && !hasPermission(ctx.scopes, "delete")) {
    throw new AgentToolError(
      "forbidden",
      "this connection doesn't have the delete permission, so a batch can't contain delete operations. Remove them, or reconnect and allow deleting.",
    );
  }
}

export const applyOperationsTool = defineTool({
  name: "apply_operations",
  access: "destructive",
  permission: "edit",
  openWorld: false,
  idempotent: false,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Apply operations",
  description: [
    `Changes a page with up to ${MAX_OPERATIONS} operations applied in order as one save: all of them land or none does.`,
    "Kinds: create (a layer tree from a NodeSpec), update (set props), delete, move (by dx, dy), reparent, reorder, duplicate and wrap_in_layout (wrap layers that share a parent in an auto layout FRAME).",
    COMPONENT_OPERATIONS_HELP,
    'A target is a layer id from get_page_tree, or "$name" for a layer that an earlier operation in the same batch created with ref "name".',
    "Auto layout frames place their children and the result is relaid out like in the editor.",
    'fillColor, strokeColor, radius, gap and padding props, and textStyle on TEXT, accept { "var": "<id or folder/name>" } from list_variables to bind a variable; { "var": null } unbinds and keeps the value. An unknown variable or one of the wrong type rejects the batch.',
    "A batch with a delete operation on an existing layer saves nothing on the first call and returns a preview of the layers it would delete plus a confirm code; deleting needs the same call again with that confirm code.",
    "Returns the new rev, created (ref → layer id) and changedCount. On error nothing is saved and the message names the failing operation.",
  ].join(" "),
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
    expectedRev: expectedRevSchema,
    operations: z.array(operationSchema).min(1).max(MAX_OPERATIONS),
    confirm: confirmSchema,
  },
  run: async (ctx, input) => {
    requireDeletePermissionFor(ctx, input.operations);
    const access = await requireProjectAccess(ctx, input.projectId, "edit");
    const operations = input.operations.map(toAgentOperation);
    const preview = await deletionPreviewFor(ctx, input, operations);
    if (preview !== null) return { text: preview };
    const resources = await loadOperationResources(
      access.organizationId,
      operations,
    );
    const outcome = await runAgentEdit({
      tool: "apply_operations",
      access,
      pageId: input.pageId,
      operations,
      resources,
      expectedRev: input.expectedRev,
    });
    return {
      text: toToon({
        rev: outcome.rev,
        pageId: input.pageId,
        created: outcome.created,
        changedCount: outcome.changedCount,
      }),
    };
  },
});
