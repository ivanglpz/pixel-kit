import type { ToolRegistrar } from "../define-tool";
import { listAssetsTool } from "./assets";
import { searchIconsTool } from "./icons";
import { applyOperationsTool, getNodesTool, getPageTreeTool } from "./nodes";
import { listOrganizationsTool } from "./organizations";
import { createPageTool, deletePageTool, updatePageTool } from "./pages";
import {
  createProjectTool,
  getProjectTool,
  listProjectsTool,
  renameProjectTool,
} from "./projects";

export const AGENT_TOOLS: readonly ToolRegistrar[] = [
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
];
