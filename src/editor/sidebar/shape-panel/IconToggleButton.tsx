import type { LucideIcon } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";

interface IconToggleButtonProps {
  icon: LucideIcon;
  label: string;
  isActive: boolean;
  onClick: () => void;
}

export function IconToggleButton({
  icon: Icon,
  label,
  isActive,
  onClick,
}: IconToggleButtonProps) {
  return (
    <IconButton aria-label={label} pressed={isActive} onClick={onClick}>
      <Icon />
    </IconButton>
  );
}
