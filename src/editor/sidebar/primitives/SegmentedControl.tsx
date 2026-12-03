import type { ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SegmentedOption<Value extends string> {
  readonly value: Value;
  readonly label: string;
  readonly icon: ReactNode | null;
}

interface SegmentedControlProps<Value extends string> {
  readonly "aria-label": string;
  readonly value: Value | null;
  readonly options: readonly SegmentedOption<Value>[];
  readonly onChange: (value: Value) => void;
}

export function SegmentedControl<Value extends string>({
  "aria-label": ariaLabel,
  value,
  options,
  onChange,
}: SegmentedControlProps<Value>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid h-7 min-w-0 grid-flow-col auto-cols-fr gap-0.5 rounded-md bg-field p-0.5"
    >
      {options.map((option) => {
        const isActive = option.value === value;
        const className = cn(
          "flex items-center justify-center rounded-[4px] text-subtle outline-none transition-colors duration-100 hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none [&_svg]:size-3.5",
          isActive && "bg-panel text-text shadow-xs",
        );
        if (option.icon === null) {
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onChange(option.value)}
              className={cn(className, "text-2xs font-medium")}
            >
              {option.label}
            </button>
          );
        }
        return (
          <Tooltip key={option.value}>
            <TooltipTrigger asChild>
              <button
                type="button"
                role="radio"
                aria-checked={isActive}
                aria-label={option.label}
                onClick={() => onChange(option.value)}
                className={className}
              >
                {option.icon}
              </button>
            </TooltipTrigger>
            <TooltipContent>{option.label}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
