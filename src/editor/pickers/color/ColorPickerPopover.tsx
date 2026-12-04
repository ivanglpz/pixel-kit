import { useState, type ReactNode } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { parseColor, toHex } from "../../utils/color-model";
import { ColorPickerPanel } from "./ColorPickerPanel";
import { recentColorsStore } from "./recent-colors";

interface ColorPickerPopoverProps {
  readonly value: string | null;
  readonly onCommit: (value: string) => void;
  readonly children: ReactNode;
}

const FALLBACK_COLOR = "#ffffff";

function rememberColor(value: string | null) {
  const parsed = value === null ? null : parseColor(value);
  if (parsed === null || parsed.a === 0) return;
  recentColorsStore.push(toHex(parsed));
}

export function ColorPickerPopover({
  value,
  onCommit,
  children,
}: ColorPickerPopoverProps) {
  const [openedWith, setOpenedWith] = useState<string | null>(null);

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) setOpenedWith(value);
    else if (value !== openedWith) rememberColor(value);
  };

  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="left"
        align="start"
        sideOffset={8}
        collisionPadding={8}
        sticky="always"
        className="w-64 max-h-(--radix-popover-content-available-height) overflow-y-auto p-3"
      >
        <ColorPickerPanel value={value ?? FALLBACK_COLOR} onCommit={onCommit} />
      </PopoverContent>
    </Popover>
  );
}
