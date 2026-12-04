import { TOOL_REGISTRY } from "./registry";

const UNKNOWN_TOOL_TITLE = "Unknown tool";

export function toolTitleOf(tool: string): string {
  const found = TOOL_REGISTRY.find((entry) => entry.name === tool);
  return found === undefined ? UNKNOWN_TOOL_TITLE : found.title;
}
