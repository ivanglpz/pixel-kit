import { Fragment, useState } from "react";
import type { FocusEvent, KeyboardEvent, ReactNode } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import { selectTool } from "../bridge/selectors";
import { useCoreActions } from "../bridge/useCoreActions";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { TOOL_BUTTONS } from "../constants/tools";
import type { Tool } from "../core/types";
import { useTranslations } from "next-intl";

function resolveNextIndex(
  key: string,
  currentIndex: number,
  count: number,
): number | null {
  if (key === "ArrowDown") return (currentIndex + 1) % count;
  if (key === "ArrowUp") return (currentIndex - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

function createToolbarKeyDown(tabStopTool: Tool) {
  return (event: KeyboardEvent<HTMLElement>) => {
    const buttons = event.currentTarget.querySelectorAll("button");
    const currentIndex = TOOL_BUTTONS.findIndex(
      (button) => button.tool === tabStopTool,
    );
    const nextIndex = resolveNextIndex(
      event.key,
      currentIndex,
      TOOL_BUTTONS.length,
    );
    if (nextIndex === null) return;

    event.preventDefault();
    buttons[nextIndex]?.focus();
  };
}

interface ToolButtonProps {
  readonly tool: Tool;
  readonly shortcut: string;
  readonly icon: ReactNode;
  readonly isActive: boolean;
  readonly isTabStop: boolean;
  readonly onFocusTool: (tool: Tool) => void;
  readonly onSelectTool: (tool: Tool) => void;
}

function ToolButton({
  tool,
  shortcut,
  icon,
  isActive,
  isTabStop,
  onFocusTool,
  onSelectTool,
}: ToolButtonProps) {
  const t = useTranslations("editor.tools");

  return (
    <IconButton
      aria-label={t(tool)}
      shortcut={shortcut}
      tooltipSide="right"
      size="icon-md"
      pressed={isActive}
      tabIndex={isTabStop ? 0 : -1}
      onFocus={() => onFocusTool(tool)}
      onClick={() => onSelectTool(tool)}
    >
      {icon}
    </IconButton>
  );
}

export function Toolbar() {
  const t = useTranslations("editor.tools");
  const { setTool } = useCoreActions();

  const [focusedTool, setFocusedTool] = useState<Tool | null>(null);

  const activeTool = useCoreSelector("tool", selectTool);

  const tabStopTool = focusedTool ?? activeTool;
  const handleKeyDown = createToolbarKeyDown(tabStopTool);

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setFocusedTool(null);
  };

  return (
    <div
      aria-label={t("label")}
      role="toolbar"
      aria-orientation="vertical"
      className="flex h-full w-10 flex-col items-center gap-1 border-r border-edge bg-panel py-2"
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      {TOOL_BUTTONS.map((button, index) => {
        const startsGroup =
          index > 0 && TOOL_BUTTONS[index - 1]?.group !== button.group;

        return (
          <Fragment key={button.tool}>
            {startsGroup && <Separator className="my-1 w-5 bg-edge" />}
            <ToolButton
              {...button}
              isActive={button.tool === activeTool}
              isTabStop={button.tool === tabStopTool}
              onFocusTool={setFocusedTool}
              onSelectTool={setTool}
            />
          </Fragment>
        );
      })}
    </div>
  );
}
