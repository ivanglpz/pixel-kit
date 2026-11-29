import type { JSX } from "react";
import type { Tool } from "../core/types";
import { icons } from "../icons/tool-icons";

type ToolGroup = "navigate" | "create" | "draw";

interface ToolButton {
  readonly tool: Tool;
  readonly label: string;
  readonly shortcut: string;
  readonly group: ToolGroup;
  readonly icon: JSX.Element;
}

export const TOOL_BUTTONS: readonly ToolButton[] = [
  {
    tool: "MOVE",
    label: "Move",
    shortcut: "Q",
    group: "navigate",
    icon: icons.cursor,
  },
  {
    tool: "FRAME",
    label: "Frame",
    shortcut: "W",
    group: "create",
    icon: icons.box,
  },
  {
    tool: "IMAGE",
    label: "Image",
    shortcut: "E",
    group: "create",
    icon: icons.image,
  },
  {
    tool: "TEXT",
    label: "Text",
    shortcut: "R",
    group: "create",
    icon: icons.text,
  },
  {
    tool: "ICON",
    label: "Icon",
    shortcut: "A",
    group: "create",
    icon: icons.icon,
  },
  {
    tool: "DRAW",
    label: "Draw",
    shortcut: "S",
    group: "draw",
    icon: icons.peentool,
  },
];
