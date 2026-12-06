import type { AgentTool } from "../define-tool";
import { listAssetsTool, uploadImageFromUrlTool } from "./assets";
import { exportCodeTool } from "./export-code";
import { searchFontsTool } from "./fonts";
import { getDesignSystemTool } from "./get-design-system";
import { searchIconsTool } from "./icons";
import { listComponentsTool } from "./list-components";
import { applyOperationsTool, getNodesTool, getPageTreeTool } from "./nodes";
import { listOrganizationsTool } from "./organizations";
import { createPageTool, deletePageTool, updatePageTool } from "./pages";
import { screenshotTool } from "./screenshot";
import { screenshotPagesTool } from "./screenshot-pages";
import { showDesignTool } from "./show-design";
import {
  createVariableTool,
  deleteVariableTool,
  listVariablesTool,
  updateVariableTool,
} from "./variables";
import {
  createProjectTool,
  deleteProjectTool,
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
  searchFontsTool,
  listVariablesTool,
  createProjectTool,
  renameProjectTool,
  deleteProjectTool,
  createPageTool,
  updatePageTool,
  deletePageTool,
  applyOperationsTool,
  createVariableTool,
  updateVariableTool,
  deleteVariableTool,
  uploadImageFromUrlTool,
  screenshotTool,
  listComponentsTool,
  getDesignSystemTool,
  screenshotPagesTool,
  exportCodeTool,
  showDesignTool,
];

export const AGENT_TOOL_COSTS: Readonly<Record<string, number>> =
  Object.fromEntries(AGENT_TOOLS.map((tool) => [tool.name, tool.cost]));
