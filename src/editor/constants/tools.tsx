import type { JSX } from "react";
import type { Tool } from "../core/types";
import { icons } from "@/editor/toolbar/tool-icons";

type ToolGroup = "navigate" | "create" | "draw";

interface ToolButton {
  readonly tool: Tool;
  readonly shortcut: string;
  readonly group: ToolGroup;
  readonly icon: JSX.Element;
}

export const TOOL_BUTTONS: readonly ToolButton[] = [
  {
    tool: "MOVE",
    shortcut: "Q",
    group: "navigate",
    icon: icons.cursor,
  },
  {
    tool: "FRAME",
    shortcut: "W",
    group: "create",
    icon: icons.box,
  },
  {
    tool: "IMAGE",
    shortcut: "E",
    group: "create",
    icon: icons.image,
  },
  {
    tool: "TEXT",
    shortcut: "R",
    group: "create",
    icon: icons.text,
  },
  {
    tool: "ICON",
    shortcut: "A",
    group: "create",
    icon: icons.icon,
  },
  {
    tool: "DRAW",
    shortcut: "S",
    group: "draw",
    icon: icons.peentool,
  },
];
