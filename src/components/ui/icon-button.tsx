import type * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type IconButtonProps = Readonly<{
  "aria-label": string;
  "aria-pressed"?: never;
  asChild?: never;
  variant?: never;
  pressed?: boolean;
  shortcut?: string;
  tooltipSide?: React.ComponentProps<typeof TooltipContent>["side"];
}> &
  React.ComponentProps<typeof Button>;

function IconButton({
  "aria-label": label,
  pressed,
  shortcut,
  tooltipSide,
  size = "icon-sm",
  className,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size={size}
          aria-label={label}
          aria-pressed={pressed}
          className={cn(
            "rounded-md text-subtle transition-colors duration-100 hover:bg-field-hover hover:text-text focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none dark:hover:bg-field-hover [&_svg:not([class*='size-'])]:size-3.5",
            pressed &&
              "bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand dark:hover:bg-brand-soft",
            className,
          )}
          {...props}
        />
      </TooltipTrigger>
      <TooltipContent side={tooltipSide} className="flex items-center gap-2">
        {label}
        {shortcut && <kbd className="font-sans opacity-60">{shortcut}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export { IconButton };
