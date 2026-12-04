import { AGENT_TOOLS } from "./tools";
import type { ToolMeta } from "./define-tool";

export const TOOL_REGISTRY: readonly ToolMeta[] = AGENT_TOOLS.map(
  (tool) => tool.meta,
);
