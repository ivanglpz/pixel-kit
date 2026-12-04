import { v4 as createId } from "uuid";
import { z } from "zod";
import type { AgentContext } from "@/db/accessTokens";
import type { Membership } from "@/db/organizationMembers";
import {
  applyVariableChanges,
  loadVariableIndex,
  type VariableChangeOutcome,
} from "@/db/variables";
import {
  buildModeValues,
  countVariableUsage,
  findVariableByRef,
  MAX_VARIABLE_NAME_LENGTH,
  normalizeVariableName,
  toVariableListing,
  VARIABLE_TYPES,
  type ModeValuesResult,
  type VariableIndex,
  type VariableOp,
  type VariableOpRejectReason,
  type VariableValue,
} from "@/editor/agent";
import { canManageProjects } from "@/domain/organization-permissions";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { AgentToolError, defineTool } from "../define-tool";
import { gateDeletion, previewText } from "../delete-gate";
import { toToon } from "../encode";
import { requireOrganization, requireProject } from "../project-context";
import {
  confirmSchema,
  organizationIdSchema,
  projectIdSchema,
  querySchema,
} from "../schemas";

const MAX_VARIABLE_REF_LENGTH = 200;
const MAX_MODE_VALUES = 20;

const variableTypeSchema = z
  .enum(VARIABLE_TYPES)
  .describe(
    "color (hex such as #a3e635), number (radius, gap, padding) or textStyle ({ fontFamily, fontSize, fontWeight })",
  );

const variableNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_VARIABLE_NAME_LENGTH)
  .describe('Name with "/" between folders, such as brand/lime or space/md');

const variableRefSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_VARIABLE_REF_LENGTH)
  .describe("Variable id or name from list_variables");

const singleValueSchema = z.union([
  z.string().trim().min(1).max(MAX_VARIABLE_REF_LENGTH),
  z.number(),
  z.object({
    fontFamily: z.string().trim().min(1).max(MAX_VARIABLE_REF_LENGTH),
    fontSize: z.number(),
    fontWeight: z.string().trim().min(1).max(MAX_VARIABLE_REF_LENGTH),
  }),
]);

const valuesSchema = z
  .union([
    singleValueSchema,
    z
      .record(
        z.string().trim().min(1).max(MAX_VARIABLE_REF_LENGTH),
        singleValueSchema,
      )
      .refine((values) => Object.keys(values).length <= MAX_MODE_VALUES, {
        message: `takes at most ${MAX_MODE_VALUES} modes`,
      }),
  ])
  .describe(
    'One value for every mode, or values by mode name such as { "Light": "#a3e635", "Dark": "#65a30d" }',
  );

type ModeValues = Readonly<Record<string, VariableValue>>;

const REJECT_HINTS: Readonly<Record<VariableOpRejectReason, string>> = {
  "duplicate-id": "a generated id clashed. Call the tool again",
  "duplicate-name":
    "another variable already has that name. Pick another name or update that one",
  "unknown-variable": "the variable doesn't exist anymore. Call list_variables",
  "unknown-mode": "a mode doesn't exist. Call list_variables to see the modes",
  "missing-mode-value": "every mode needs a value. Pass one value per mode",
  "type-mismatch": "a value doesn't match the variable's type",
  "too-many-variables":
    "the organization reached its variable limit. Delete unused variables first",
};

function requireEditor(membership: Membership): Membership {
  if (!canManageProjects(membership.role)) {
    throw new AgentToolError(
      "forbidden",
      `your role (${membership.role}) can't change this organization's variables. Ask an owner, admin or editor.`,
    );
  }
  return membership;
}

async function requireVariableEditor(
  ctx: AgentContext,
  organizationId: string,
): Promise<Membership> {
  return requireEditor(await requireOrganization(ctx, organizationId));
}

function requireName(raw: string): string {
  const name = normalizeVariableName(raw);
  if (name === null) {
    throw new AgentToolError(
      "invalid_input",
      `name "${raw}" isn't valid. Use up to 4 parts separated by "/" with no empty part, such as brand/lime.`,
    );
  }
  return name;
}

function requireValues(result: ModeValuesResult): ModeValues {
  switch (result.kind) {
    case "ok":
      return result.values;
    case "unknown-mode":
      throw new AgentToolError(
        "invalid_input",
        `mode "${result.mode}" doesn't exist. Call list_variables to see the modes.`,
      );
    case "invalid-value":
      throw new AgentToolError(
        "invalid_input",
        `${result.mode === null ? "the value" : `the value for "${result.mode}"`} doesn't fit the variable's type: colors are hex such as #a3e635, numbers are plain numbers and text styles are { fontFamily, fontSize, fontWeight } with a family from search_fonts.`,
      );
  }
}

function requireVariable(index: VariableIndex, ref: string) {
  const entry = findVariableByRef(index, ref);
  if (entry === null) {
    throw new AgentToolError(
      "not_found",
      `variable "${ref}" doesn't exist. Call list_variables and use its id or name.`,
    );
  }
  return entry;
}

function requireApplied(outcome: VariableChangeOutcome) {
  switch (outcome.kind) {
    case "applied":
      return outcome.collection;
    case "rejected":
      throw new AgentToolError(
        "rejected",
        `${outcome.reason} — ${REJECT_HINTS[outcome.reason]}. Nothing was saved.`,
      );
    case "not-found":
      throw new AgentToolError(
        "not_found",
        "the variable collection doesn't exist anymore. Call list_variables.",
      );
    case "conflict":
      throw new AgentToolError(
        "conflict",
        "the variables changed somewhere else at the same time. Call list_variables and try again.",
      );
  }
}

async function ensureCollection(organizationId: string) {
  const index = await loadVariableIndex(organizationId);
  const [existing] = index.collections;
  if (existing !== undefined) return existing;
  return requireApplied(await applyVariableChanges(organizationId, null, []));
}

function fillMissingModes(
  modes: readonly { readonly id: string }[],
  defaultModeId: string,
  values: ModeValues,
): ModeValues {
  const [firstGiven] = Object.values(values);
  if (firstGiven === undefined) return values;
  const defaultValue = Object.hasOwn(values, defaultModeId)
    ? values[defaultModeId]
    : undefined;
  const fallback = defaultValue === undefined ? firstGiven : defaultValue;
  return Object.fromEntries(
    modes.map((mode) => {
      const own = Object.hasOwn(values, mode.id) ? values[mode.id] : undefined;
      return [mode.id, own === undefined ? fallback : own];
    }),
  );
}

async function countLayersUsing(
  ctx: AgentContext,
  projectId: string | null,
  organizationId: string,
  variableId: string,
): Promise<number | null> {
  if (projectId === null) return null;
  const project = await requireProject(ctx, projectId);
  if (project.access.organizationId !== organizationId) {
    throw new AgentToolError(
      "invalid_input",
      `project "${projectId}" belongs to another organization. Pass a project of this organization or null.`,
    );
  }
  return countVariableUsage(project.doc, variableId);
}

export const listVariablesTool = defineTool({
  name: "list_variables",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "List variables",
  description: [
    "Lists the organization's design variables in TOON, shared by all its projects.",
    "collections: id, name and defaultMode. modes: id, collection and name (Light, Dark…). variables: id, name, type and one column per mode with its value.",
    'Bind them in apply_operations with { "var": "<id or name>" } on fillColor, strokeColor, radius, gap, padding or textStyle, and switch a page\'s mode with update_page variableMode.',
  ].join(" "),
  input: {
    organizationId: organizationIdSchema,
    query: querySchema.describe("Part of the variable name, or null for all"),
    type: z
      .enum(VARIABLE_TYPES)
      .nullable()
      .default(null)
      .describe("Only this type, or null for all"),
  },
  run: async (ctx, input) => {
    const membership = await requireOrganization(ctx, input.organizationId);
    const index = await loadVariableIndex(membership.organizationId);
    return {
      text: toToon({
        ...toVariableListing(index, { query: input.query, type: input.type }),
      }),
    };
  },
});

export const createVariableTool = defineTool({
  name: "create_variable",
  access: "write",
  openWorld: false,
  idempotent: false,
  returnsUserContent: false,
  cost: DEFAULT_CALL_COST,
  title: "Create variable",
  description:
    "Creates a design variable in the organization (color, number or textStyle) with a value per mode, and returns its variableId and the collection rev. A single value is used for every mode. Every project of the organization can bind it.",
  input: {
    organizationId: organizationIdSchema,
    name: variableNameSchema,
    type: variableTypeSchema,
    values: valuesSchema,
  },
  run: async (ctx, input) => {
    const membership = await requireVariableEditor(ctx, input.organizationId);
    const name = requireName(input.name);
    const collection = await ensureCollection(membership.organizationId);
    const values = fillMissingModes(
      collection.modes,
      collection.defaultModeId,
      requireValues(
        buildModeValues(collection.modes, input.type, input.values),
      ),
    );
    const variableId = createId();
    const op: VariableOp = {
      kind: "createVariable",
      variable: {
        id: variableId,
        name,
        type: input.type,
        values,
        deletedAt: null,
      },
    };
    const saved = requireApplied(
      await applyVariableChanges(membership.organizationId, collection.id, [
        op,
      ]),
    );
    return { text: toToon({ variableId, name, rev: saved.rev }) };
  },
});

export const updateVariableTool = defineTool({
  name: "update_variable",
  access: "destructive",
  permission: "edit",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Update variable",
  description:
    "Renames a variable or changes its value in some modes. Every layer bound to it, in every project of the organization, takes the new value the next time it's read or opened. Pass null for what stays the same.",
  input: {
    organizationId: organizationIdSchema,
    variable: variableRefSchema,
    name: variableNameSchema.nullable().default(null),
    values: valuesSchema
      .nullable()
      .default(null)
      .describe(
        "Values by mode name to change (the rest stay), one value for every mode, or null",
      ),
  },
  run: async (ctx, input) => {
    if (input.name === null && input.values === null) {
      throw new AgentToolError(
        "invalid_input",
        "nothing to change. Pass name or values.",
      );
    }
    const membership = await requireVariableEditor(ctx, input.organizationId);
    const index = await loadVariableIndex(membership.organizationId);
    const entry = requireVariable(index, input.variable);
    const op: VariableOp = {
      kind: "updateVariable",
      variableId: entry.variable.id,
      name: input.name === null ? null : requireName(input.name),
      values:
        input.values === null
          ? null
          : requireValues(
              buildModeValues(entry.modes, entry.variable.type, input.values),
            ),
    };
    const saved = requireApplied(
      await applyVariableChanges(
        membership.organizationId,
        entry.collectionId,
        [op],
      ),
    );
    return { text: toToon({ variableId: entry.variable.id, rev: saved.rev }) };
  },
});

interface DeletableVariable {
  readonly id: string;
  readonly name: string;
  readonly type: string;
}

function variableDeletionPreview(
  variable: DeletableVariable,
  layersUsing: number | null,
  code: string,
): string {
  return previewText("delete_variable", code, {
    variable: { id: variable.id, name: variable.name, type: variable.type },
    layersUsing,
  });
}

export const deleteVariableTool = defineTool({
  name: "delete_variable",
  access: "destructive",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Delete variable",
  description:
    "Deletes a variable from the organization. Layers bound to it keep their current look and show the binding as missing in get_nodes. The first call deletes nothing and returns a preview with a confirm code; deleting needs a second call with that code. Pass projectId to count the layers of that project that use the variable.",
  input: {
    organizationId: organizationIdSchema,
    variable: variableRefSchema,
    projectId: projectIdSchema
      .nullable()
      .default(null)
      .describe("Project to count the layers that use it, or null"),
    confirm: confirmSchema,
  },
  run: async (ctx, input) => {
    const membership = await requireVariableEditor(ctx, input.organizationId);
    const index = await loadVariableIndex(membership.organizationId);
    const entry = requireVariable(index, input.variable);
    const layersUsing = await countLayersUsing(
      ctx,
      input.projectId,
      membership.organizationId,
      entry.variable.id,
    );
    const gate = gateDeletion({
      ctx,
      tool: "delete_variable",
      targetId: entry.variable.id,
      state: `${entry.variable.id}:${entry.variable.name}`,
      confirm: input.confirm,
    });
    if (gate.kind === "preview") {
      return {
        text: variableDeletionPreview(entry.variable, layersUsing, gate.code),
      };
    }
    const saved = requireApplied(
      await applyVariableChanges(
        membership.organizationId,
        entry.collectionId,
        [{ kind: "deleteVariable", variableId: entry.variable.id }],
      ),
    );
    return {
      text: toToon({
        variableId: entry.variable.id,
        rev: saved.rev,
        layersUsing,
        hint: "Bound layers keep their current look and show the variable as missing.",
      }),
    };
  },
});
