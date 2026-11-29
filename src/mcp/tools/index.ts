import type { AgentTool } from "../define-tool";
import { listAssetsTool } from "./assets";
import { searchIconsTool } from "./icons";
import { applyOperationsTool, getNodesTool, getPageTreeTool } from "./nodes";
import { listOrganizationsTool } from "./organizations";
import { createPageTool, deletePageTool, updatePageTool } from "./pages";
import { screenshotTool } from "./screenshot";
import {
  createProjectTool,
  getProjectTool,
  listProjectsTool,
  renameProjectTool,
} from "./projects";

export const AGENT_TOOLS: readonly AgentTool[] = [
  listOrganizationsTool,
  listProjectsTool,
  getProjectTool,
  getPageTreeTool,
  getNodesTool,
  listAssetsTool,
  searchIconsTool,
  createProjectTool,
  renameProjectTool,
  createPageTool,
  updatePageTool,
  deletePageTool,
  applyOperationsTool,
  screenshotTool,
];

export const AGENT_TOOL_COSTS: Readonly<Record<string, number>> =
  Object.fromEntries(AGENT_TOOLS.map((tool) => [tool.name, tool.cost]));
