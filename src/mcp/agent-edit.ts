import { v4 as createId } from "uuid";
import { recordAgentEdit } from "@/db/agentEdits";
import { commitAgentEdit } from "@/db/agentProjects";
import { findOrganizationAssetImages } from "@/db/assets";
import type { AllowedProjectAccess } from "@/db/projectAccess";
import {
  buildAgentIconSource,
  collectDraftSources,
  describeOverridableProps,
  iconSourceKey,
  MAX_AGENT_CREATED_NODES,
  toCommands,
  type AgentOperation,
  type AgentResources,
  type NodeDraft,
  type OperationErrorReason,
} from "@/editor/agent";
import { AgentToolError } from "./define-tool";

export interface AgentEditInput {
  readonly tool: string;
  readonly access: AllowedProjectAccess;
  readonly pageId: string | null;
  readonly operations: readonly AgentOperation[];
  readonly resources: AgentResources;
  readonly expectedRev: number | null;
}

export interface AgentEditOutcome {
  readonly rev: number;
  readonly created: Readonly<Record<string, string>>;
  readonly changedCount: number;
}

interface OperationFailure {
  readonly index: number;
  readonly reason: OperationErrorReason;
  readonly subject: string | null;
}

export const NO_RESOURCES: AgentResources = { images: {}, icons: {} };

const REASON_HINTS: Readonly<Record<OperationErrorReason, string>> = {
  "unknown-page": "the page doesn't exist. Call get_project to list the pages",
  "unknown-node":
    "a target layer isn't on this page. Call get_page_tree and use its ids",
  "unknown-parent":
    "the parent isn't on this page. Call get_page_tree and use a FRAME id",
  "parent-not-frame": "the parent isn't a FRAME. Use a FRAME as parent",
  "parent-is-mirror":
    "the parent is a component instance and can't take children. Use another FRAME",
  "duplicate-id": "a generated id clashed. Call the tool again",
  cycle: "a layer can't move inside itself or its own children",
  "empty-selection": "targets is empty. Pass at least one layer",
  "different-parents":
    "the targets have different parents. Wrap layers that share a parent",
  "missing-id-map": "the copy couldn't be planned. Call the tool again",
  "last-page":
    "a project needs at least one page. Create another page before deleting this one",
  "cross-page-transaction":
    "every operation must stay on the same page. Split the batch per page",
  "unknown-variable": "call list_variables and use its id or name",
  "unknown-variable-mode":
    'that mode doesn\'t exist. Call list_variables to see the modes, or pass "default"',
  "incompatible-variable":
    "that variable's type doesn't fit this prop; colors go to fillColor and strokeColor, numbers to radius, gap and padding, text styles to textStyle",
  "unknown-ref":
    "that $ref wasn't defined earlier in this batch. Set ref on a create, duplicate or wrap_in_layout before using it",
  "duplicate-ref": "that ref is already used in this batch. Pick a unique ref",
  "missing-image":
    "that asset isn't in this organization. Call list_assets and use its assetId",
  "missing-icon":
    "that icon doesn't exist. Call search_icons and use its catalogId, name and variant",
  "page-not-loaded": "the page isn't loaded yet. Call the tool again",
  "not-overridable": `layers inside an instance only take, by kind, ${describeOverridableProps()}, without variables. Edit the component named above (update on its layers, from get_page_tree on its page) or detach the instance`,
  "image-needs-instance-layer":
    "image on update only replaces the image of an IMAGE layer inside an instance (instanceId>childId). To change a plain IMAGE layer, delete it and create it again with image.assetId",
  "components-page-exists":
    "the project already has a components page. Call get_design_system for its componentsPageId and use that page",
  "instance-child-locked":
    "that layer lives inside an instance. Edit the main component, or detach the instance first",
  "page-has-components":
    "this page holds components that instances still use. Delete those components first",
  "too-deep": "instances can nest at most 8 levels deep",
  "unknown-component":
    "that component doesn't exist or was deleted. Call get_page_tree on the components page",
  "not-a-frame": "only a FRAME can become a component",
  "not-an-instance": "that layer isn't an instance",
  "too-many-nodes": `one batch can create at most ${MAX_AGENT_CREATED_NODES} layers. Split it into smaller batches`,
};

function rejectedError(failure: OperationFailure): AgentToolError {
  const subject = failure.subject === null ? "" : ` "${failure.subject}"`;
  return new AgentToolError(
    "rejected",
    `operation ${failure.index} (${failure.reason})${subject} — ${REASON_HINTS[failure.reason]}. Nothing was saved.`,
  );
}

type AgentEditCommit = Awaited<
  ReturnType<
    typeof commitAgentEdit<Readonly<Record<string, string>>, OperationFailure>
  >
>;

function commitError(
  result: Exclude<AgentEditCommit, { readonly kind: "committed" }>,
  access: AllowedProjectAccess,
): AgentToolError {
  switch (result.kind) {
    case "failed":
      return rejectedError(result.failure);
    case "rejected":
      return rejectedError({
        index: result.index,
        reason: result.reason,
        subject: null,
      });
    case "too-large":
      return new AgentToolError(
        "too_large",
        `the change touches ${result.opCount} rows, more than one save allows. Split it into smaller batches.`,
      );
    case "conflict":
      return new AgentToolError(
        "conflict",
        `the project is at rev ${result.rev}. Call get_page_tree and retry with the new rev.`,
      );
    case "forbidden":
      return new AgentToolError(
        "forbidden",
        `your role (${access.role}) can't edit this project. Ask an owner or admin for access.`,
      );
    case "not-found":
      return new AgentToolError(
        "not_found",
        `project "${access.projectId}" doesn't exist anymore. Call list_projects.`,
      );
    case "unreadable":
      return new AgentToolError(
        "unreadable",
        `the project couldn't be read (${result.reason}). Open it in the pixel-kit editor once to repair it.`,
      );
  }
}

function plannerFor(input: AgentEditInput) {
  return (doc: Parameters<typeof toCommands>[0]) => {
    const planned = toCommands(doc, {
      pageId: input.pageId,
      operations: input.operations,
      resources: input.resources,
      createId,
    });
    return planned.kind === "ok"
      ? {
          kind: "commands" as const,
          commands: planned.commands,
          value: planned.created,
        }
      : { kind: "failed" as const, failure: planned };
  };
}

export async function runAgentEdit(
  input: AgentEditInput,
): Promise<AgentEditOutcome> {
  const result = await commitAgentEdit<
    Readonly<Record<string, string>>,
    OperationFailure
  >(input.access, plannerFor(input), input.expectedRev);
  if (result.kind === "committed") {
    if (result.edit !== null) {
      await recordAgentEdit({
        projectId: input.access.projectId,
        tool: input.tool,
        rev: result.rev,
        fromRev: result.fromRev,
        capture: result.edit,
      });
    }
    return {
      rev: result.rev,
      created: result.value,
      changedCount: result.changedCount,
    };
  }
  throw commitError(result, input.access);
}

function createdDrafts(
  operations: readonly AgentOperation[],
): readonly NodeDraft[] {
  return operations.flatMap((operation) =>
    operation.kind === "create" ? [operation.node] : [],
  );
}

function overrideAssetIds(
  operations: readonly AgentOperation[],
): readonly string[] {
  return operations.flatMap((operation) =>
    operation.kind === "update" && operation.image !== null
      ? [operation.image.assetId]
      : [],
  );
}

export async function loadOperationResources(
  organizationId: string,
  operations: readonly AgentOperation[],
): Promise<AgentResources> {
  const sources = collectDraftSources(createdDrafts(operations));
  const assetIds = [...sources.assetIds, ...overrideAssetIds(operations)];
  const [images, icons] = await Promise.all([
    findOrganizationAssetImages(
      organizationId,
      assetIds.filter((id, index) => assetIds.indexOf(id) === index),
    ),
    Promise.all(
      sources.icons.map(async (icon) => {
        const image = await buildAgentIconSource(icon);
        return image === null ? [] : [{ key: iconSourceKey(icon), image }];
      }),
    ),
  ]);
  return {
    images,
    icons: Object.fromEntries(
      icons.flat().map(({ key, image }) => [key, image]),
    ),
  };
}
