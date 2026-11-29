import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  AGENT_PROP_KEYS,
  AGENT_PROP_RULES,
  DEFAULT_NODE_PROPS,
  NODE_KINDS,
} from "@/editor/agent";
import { DESIGN_GUIDE } from "./design-guide";

const NODE_SCHEMA_URI = "pixelkit://docs/node-schema";
const DESIGN_GUIDE_URI = "pixelkit://docs/design-guide";

function buildNodeSchema(): string {
  return JSON.stringify({
    kinds: NODE_KINDS,
    coordinates: "x and y are relative to the parent layer",
    props: Object.fromEntries(
      AGENT_PROP_KEYS.map((key) => [
        key,
        { ...AGENT_PROP_RULES[key], default: DEFAULT_NODE_PROPS[key] },
      ]),
    ),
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
}
