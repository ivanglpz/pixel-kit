import type { JSX } from "react";
import type { Tool } from "../core/types";
import { icons } from "../icons/tool-icons";

interface ToolButton {
  readonly tool: Tool;
  readonly icon: JSX.Element;
}

export const TOOL_BUTTONS: readonly ToolButton[] = [
  { tool: "MOVE", icon: icons.cursor },
  { tool: "FRAME", icon: icons.box },
  { tool: "IMAGE", icon: icons.image },
  { tool: "TEXT", icon: icons.text },
  { tool: "ICON", icon: icons.icon },
  { tool: "DRAW", icon: icons.peentool },
];
