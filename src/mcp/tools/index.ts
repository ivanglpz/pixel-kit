import type { ToolRegistrar } from "../define-tool";
import { listAssetsTool } from "./assets";
import { searchIconsTool } from "./icons";
import { getNodesTool, getPageTreeTool } from "./nodes";
import { listOrganizationsTool } from "./organizations";
import { getProjectTool, listProjectsTool } from "./projects";

export const AGENT_TOOLS: readonly ToolRegistrar[] = [
  listOrganizationsTool,
  listProjectsTool,
  getProjectTool,
  getPageTreeTool,
  getNodesTool,
  listAssetsTool,
  searchIconsTool,
];
