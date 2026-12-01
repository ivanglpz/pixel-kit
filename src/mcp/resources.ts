import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  AGENT_PROP_KEYS,
  AGENT_PROP_RULES,
  BINDABLE_PROP_TYPES,
  BINDABLE_PROPS,
  DEFAULT_MODE_REF,
  DEFAULT_NODE_PROPS,
  NODE_KINDS,
  TEXT_STYLE_PROPS,
  VARIABLE_TYPES,
  type AgentPropKey,
  type VariableType,
} from "@/editor/agent";
import { FEATURES } from "@/config/features";
import { DESIGN_GUIDE } from "./design-guide";
import { REDESIGN_GUIDE, REDESIGN_GUIDE_URI } from "./redesign-guide";

const NODE_SCHEMA_URI = "pixelkit://docs/node-schema";
const DESIGN_GUIDE_URI = "pixelkit://docs/design-guide";

function bindableType(key: AgentPropKey): VariableType | null {
  const prop = BINDABLE_PROPS.find((candidate) => candidate === key);
  return prop === undefined ? null : BINDABLE_PROP_TYPES[prop];
}

function buildNodeSchema(): string {
  return JSON.stringify({
    kinds: NODE_KINDS,
    coordinates: "x and y are relative to the parent layer",
    props: Object.fromEntries(
      AGENT_PROP_KEYS.map((key) => [
        key,
        {
          ...AGENT_PROP_RULES[key],
          default: DEFAULT_NODE_PROPS[key],
          bindable: bindableType(key),
        },
      ]),
    ),
    variables: {
      types: VARIABLE_TYPES,
      bind: 'In apply_operations, a prop with bindable set takes { "var": "<id or folder/name>" } from list_variables instead of a literal; the variable type must match bindable.',
      unbind:
        '{ "var": null } removes the binding and keeps the current value.',
      textStyle: `TEXT only: textStyle { "var": ... } with a textStyle variable sets ${TEXT_STYLE_PROPS.join(", ")} together. Writing one of them by hand unbinds it.`,
      literalOverride:
        "Writing a literal to a bound prop unbinds it; reads always return the resolved value.",
      modes: `A page shows the values of one mode (update_page variableMode: a mode name or id, or "${DEFAULT_MODE_REF}").`,
      reading:
        "get_nodes lists bindings (prop, variableId, name, status ok or missing); get_page_tree adds the var column with the variable name.",
    },
  });
}

export function registerResources(server: McpServer): void {
  server.registerResource(
    "node-schema",
    NODE_SCHEMA_URI,
    {
      title: "Layer props",
      description:
        "Every layer prop the tools read and write, with its type, range and default.",
      mimeType: "application/json",
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: buildNodeSchema(),
        },
      ],
    }),
  );
  server.registerResource(
    "design-guide",
    DESIGN_GUIDE_URI,
    {
      title: "Design guide",
      description:
        "How pixel-kit layers, auto layout and the tools fit together, plus the limits.",
      mimeType: "text/markdown",
    },
    (uri) => ({
      contents: [
        { uri: uri.href, mimeType: "text/markdown", text: DESIGN_GUIDE },
      ],
    }),
  );
  if (FEATURES.designComponents) {
    registerRedesignGuide(server);
  }
}

function registerRedesignGuide(server: McpServer): void {
  server.registerResource(
    "redesign-guide",
    REDESIGN_GUIDE_URI,
    {
      title: "Redesign guide",
      description:
        "How to redesign many screens consistently: tokens, components, base screens, batches with instances only, and review with screenshot_pages.",
      mimeType: "text/markdown",
    },
    (uri) => ({
      contents: [
        { uri: uri.href, mimeType: "text/markdown", text: REDESIGN_GUIDE },
      ],
    }),
  );
}
