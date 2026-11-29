import { z } from "zod";
import {
  AGENT_NODE_KINDS,
  AGENT_PROP_KEYS,
  AGENT_PROP_RULES,
  BINDABLE_PROP_TYPES,
  BINDABLE_PROPS,
  COLOR_PATTERN,
  DEFAULT_ICON_VARIANT,
  MAX_COLOR_LENGTH,
  type AgentPropKey,
  type BindableProp,
  type PropRule,
} from "@/editor/agent";

export const MAX_LIST_LIMIT = 50;
export const DEFAULT_LIST_LIMIT = 20;
export const MAX_TREE_NODES = 1500;
export const DEFAULT_TREE_NODES = 500;
export const MAX_TREE_DEPTH = 20;
export const MAX_TREE_CHARS = 60_000;
export const MAX_NODE_IDS = 100;
const MAX_ID_LENGTH = 64;
const MAX_QUERY_LENGTH = 100;
const MAX_VARIABLE_REF_LENGTH = 200;

export const idSchema = z.string().trim().min(1).max(MAX_ID_LENGTH);

export const projectIdSchema = idSchema.describe(
  "Project id from list_projects",
);

export const pageIdSchema = idSchema.describe("Page id from get_project");

export const organizationIdSchema = idSchema.describe(
  "Organization id from list_organizations",
);

export const querySchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_QUERY_LENGTH)
  .nullable()
  .default(null);

export function limitSchema(max: number, fallback: number) {
  return z.number().int().min(1).max(max).default(fallback);
}

export const MAX_OPERATIONS = 200;
export const MAX_TARGETS = 500;
export const MAX_NAME_LENGTH = 100;
export const MAX_SPEC_CHILDREN = 500;
const MAX_OFFSET = 100_000;
const REF_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export const expectedRevSchema = z
  .number()
  .int()
  .min(0)
  .nullable()
  .default(null)
  .describe(
    "rev you read last; the write fails with conflict if the project moved on. null applies on the latest rev",
  );

export const nameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH);

const colorValueSchema = z
  .string()
  .min(1)
  .max(MAX_COLOR_LENGTH)
  .regex(COLOR_PATTERN);

export const colorSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_COLOR_LENGTH)
  .regex(COLOR_PATTERN)
  .describe("Hex color such as #1f2937, #1f293780, or transparent");

export const indexSchema = z.number().int().min(0).nullable().default(null);

export const variableModeSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_VARIABLE_REF_LENGTH)
  .nullable()
  .default(null)
  .describe(
    'Variable mode for this page\'s layers: a mode name or id from list_variables, "default" for the collection default, or null to keep it',
  );

export const refSchema = z
  .string()
  .regex(REF_PATTERN)
  .describe("Name to reuse this layer later in the batch as $name");

export const targetSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_ID_LENGTH + 1)
  .describe(
    "Layer id from get_page_tree, or $ref of a layer created earlier in this batch",
  );

export const targetsSchema = z.array(targetSchema).min(1).max(MAX_TARGETS);

const offsetSchema = z.number().min(-MAX_OFFSET).max(MAX_OFFSET);

function ruleSchema(rule: PropRule) {
  switch (rule.kind) {
    case "number":
      return z.number().min(rule.min).max(rule.max).describe(rule.description);
    case "boolean":
      return z.boolean().describe(rule.description);
    case "color":
      return colorValueSchema.describe(rule.description);
    case "text":
      return z.string().max(rule.maxLength).describe(rule.description);
    case "enum":
      return z
        .string()
        .refine((value) => rule.values.includes(value), {
          message: rule.issue ?? `must be one of ${rule.values.join(", ")}`,
        })
        .describe(`${rule.description}. One of ${rule.values.join(", ")}`);
  }
}

export const variableRefSchema = z
  .strictObject({
    var: z
      .string()
      .trim()
      .min(1)
      .max(MAX_VARIABLE_REF_LENGTH)
      .nullable()
      .describe(
        "Variable id or name (folder/name) from list_variables, or null to unbind",
      ),
  })
  .describe("Binds the prop to a variable; the layer follows its value");

function isBindableKey(key: AgentPropKey): key is AgentPropKey & BindableProp {
  return BINDABLE_PROPS.some((prop) => prop === key);
}

function propSchema(key: AgentPropKey) {
  const literal = ruleSchema(AGENT_PROP_RULES[key]);
  return isBindableKey(key)
    ? z
        .union([literal, variableRefSchema])
        .describe(
          `${AGENT_PROP_RULES[key].description}, or { "var": ... } with a ${BINDABLE_PROP_TYPES[key]} variable`,
        )
    : literal;
}

export const agentPropsSchema = z
  .strictObject({
    ...Object.fromEntries(
      AGENT_PROP_KEYS.map((key) => [key, propSchema(key).optional()]),
    ),
    textStyle: variableRefSchema
      .optional()
      .describe(
        'TEXT only: { "var": ... } with a textStyle variable sets fontFamily, fontSize and fontWeight',
      ),
  })
  .describe("Only the props to set; see pixelkit://docs/node-schema");

const imageSourceSchema = z
  .object({ assetId: idSchema.describe("assetId from list_assets") })
  .nullable()
  .default(null)
  .describe("Required on IMAGE, null otherwise");

const iconSourceSchema = z
  .object({
    catalogId: idSchema.describe("catalogId from search_icons"),
    name: idSchema.describe("Icon name from search_icons"),
    variant: idSchema.default(DEFAULT_ICON_VARIANT),
  })
  .nullable()
  .default(null)
  .describe("Required on ICON, null otherwise");

export const nodeSpecSchema = z.object({
  kind: z.enum(AGENT_NODE_KINDS),
  name: nameSchema.nullable().default(null).describe("Layer name"),
  props: agentPropsSchema.default({}),
  image: imageSourceSchema,
  icon: iconSourceSchema,
  get children(): z.ZodDefault<z.ZodArray<z.ZodType>> {
    return z
      .array<z.ZodType>(nodeSpecSchema)
      .max(MAX_SPEC_CHILDREN)
      .default([])
      .describe("Child layers; only FRAME can have children");
  },
});

export const operationSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("create"),
    ref: refSchema.nullable().default(null),
    parent: targetSchema
      .nullable()
      .default(null)
      .describe("FRAME id or $ref to put the layer in, or null for the page"),
    index: indexSchema.describe(
      "Position among the siblings, or null for last",
    ),
    node: nodeSpecSchema,
  }),
  z.object({
    kind: z.literal("update"),
    target: targetSchema,
    props: agentPropsSchema,
  }),
  z.object({ kind: z.literal("delete"), targets: targetsSchema }),
  z.object({
    kind: z.literal("move"),
    targets: targetsSchema,
    dx: offsetSchema,
    dy: offsetSchema,
  }),
  z.object({
    kind: z.literal("reparent"),
    targets: targetsSchema,
    parent: targetSchema
      .nullable()
      .describe("New FRAME parent, or null for the page"),
    index: indexSchema,
  }),
  z.object({
    kind: z.literal("reorder"),
    target: targetSchema,
    index: z.number().int().min(0),
  }),
  z.object({
    kind: z.literal("duplicate"),
    targets: targetsSchema,
    dx: offsetSchema.default(0),
    dy: offsetSchema.default(0),
    refs: z
      .array(refSchema)
      .max(MAX_TARGETS)
      .nullable()
      .default(null)
      .describe("One ref per target for its copy, in the same order"),
  }),
  z.object({
    kind: z.literal("wrap_in_layout"),
    targets: targetsSchema.describe("Layers with the same parent"),
    ref: refSchema.nullable().default(null),
  }),
]);

export type OperationInput = z.output<typeof operationSchema>;
