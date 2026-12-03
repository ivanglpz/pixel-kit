import { cn } from "@/lib/utils";
import { iconsWithTools, TOOL_BUTTONS, type Tool } from "@/editor/ui";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

export type MockLayerKind = keyof typeof iconsWithTools;

interface MockPanelProps {
  readonly children: ReactNode;
  readonly className?: string;
}

interface MockSectionProps {
  readonly title: string;
  readonly children: ReactNode;
}

interface MockFieldProps {
  readonly label: ReactNode;
  readonly value: string;
}

interface MockSelectProps {
  readonly value: string;
  readonly style?: CSSProperties;
  readonly className?: string;
}

interface MockTabsProps {
  readonly tabs: readonly string[];
  readonly active: string;
}

interface MockSectionHeaderProps {
  readonly title: string;
}

interface MockLayerRowProps {
  readonly kind: MockLayerKind;
  readonly name: string;
  readonly depth: number;
  readonly selected: boolean;
  readonly expanded: boolean | null;
}

interface MockSegmentedProps {
  readonly options: readonly string[];
  readonly active: string;
  readonly className?: string;
}

interface MockChipsProps {
  readonly options: readonly string[];
  readonly active: string;
}

interface MockToolbarProps {
  readonly activeTool: Tool;
}

const LAYER_INDENT_PX = 12;

export function MockPanel({ children, className }: MockPanelProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-edge bg-panel text-text shadow-xl shadow-foreground/5",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function MockSection({ title, children }: MockSectionProps) {
  return (
    <div className="flex flex-col gap-2 border-b border-edge px-3 py-3 last:border-b-0">
      <p className="flex h-6 items-center text-2xs font-medium text-subtle">
        {title}
      </p>
      {children}
    </div>
  );
}

export function MockField({ label, value }: MockFieldProps) {
  return (
    <span className="flex h-7 min-w-0 items-center rounded-md bg-field">
      <span className="flex size-6 shrink-0 items-center justify-center text-2xs font-medium text-subtle [&_svg]:size-3.5">
        {label}
      </span>
      <span className="min-w-0 flex-1 truncate px-1 text-xs text-text tabular-nums">
        {value}
      </span>
    </span>
  );
}

export function MockSelect({ value, style, className }: MockSelectProps) {
  return (
    <span
      className={cn(
        "flex h-7 min-w-0 items-center justify-between gap-2 rounded-md bg-field px-2 text-xs text-text",
        className,
      )}
    >
      <span className="truncate" style={style}>
        {value}
      </span>
      <ChevronDown className="size-3 shrink-0 text-subtle" />
    </span>
  );
}

export function MockTabs({ tabs, active }: MockTabsProps) {
  return (
    <div className="flex h-9 shrink-0 items-stretch border-b border-edge px-1">
      {tabs.map((tab) => (
        <span
          key={tab}
          className={cn(
            "relative inline-flex h-9 items-center px-2 text-xs font-medium text-subtle",
            tab === active &&
              "text-text after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-text",
          )}
        >
          {tab}
        </span>
      ))}
    </div>
  );
}

export function MockSectionHeader({ title }: MockSectionHeaderProps) {
  return (
    <p className="flex h-8 shrink-0 items-center px-3 text-2xs font-medium text-subtle">
      {title}
    </p>
  );
}

export function MockLayerRow({
  kind,
  name,
  depth,
  selected,
  expanded,
}: MockLayerRowProps) {
  return (
    <span
      style={{ paddingLeft: depth * LAYER_INDENT_PX }}
      className={cn(
        "flex h-7 min-w-0 items-center rounded-md pr-1 text-xs text-text",
        selected && "bg-selected",
      )}
    >
      <span className="w-3.5 shrink-0" />
      <span className="flex size-4 shrink-0 items-center justify-center opacity-60">
        {expanded === true && <ChevronDown className="size-3" />}
        {expanded === false && <ChevronRight className="size-3" />}
      </span>
      <span className="mr-1.5 flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
        {iconsWithTools[kind]}
      </span>
      <span className="min-w-0 flex-1 truncate">{name}</span>
    </span>
  );
}

export function MockToolbar({ activeTool }: MockToolbarProps) {
  return (
    <div className="flex h-full w-10 flex-col items-center gap-1 border-r border-edge bg-panel py-2">
      {TOOL_BUTTONS.map((button, index) => (
        <span key={button.tool} className="contents">
          {index > 0 && TOOL_BUTTONS[index - 1]?.group !== button.group && (
            <span className="my-1 h-px w-5 bg-edge" />
          )}
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-md text-subtle [&_svg]:size-3.5",
              button.tool === activeTool && "bg-brand-soft text-brand",
            )}
          >
            {button.icon}
          </span>
        </span>
      ))}
    </div>
  );
}

export function MockSegmented({
  options,
  active,
  className,
}: MockSegmentedProps) {
  return (
    <span
      className={cn(
        "grid h-7 min-w-0 auto-cols-fr grid-flow-col gap-0.5 rounded-md bg-field p-0.5",
        className,
      )}
    >
      {options.map((option) => (
        <span
          key={option}
          className={cn(
            "flex items-center justify-center rounded-[4px] text-2xs font-medium text-subtle",
            option === active && "bg-panel text-text shadow-xs",
          )}
        >
          {option}
        </span>
      ))}
    </span>
  );
}

export function MockChips({ options, active }: MockChipsProps) {
  return (
    <span className="flex gap-1 overflow-hidden">
      {options.map((option) => (
        <span
          key={option}
          className={cn(
            "flex h-6 shrink-0 items-center rounded-full px-2 text-2xs font-medium",
            option === active
              ? "bg-brand-soft text-brand"
              : "bg-field text-subtle",
          )}
        >
          {option}
        </span>
      ))}
    </span>
  );
}
