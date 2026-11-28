import type { LucideIcon } from "lucide-react";
import { constants } from "../../constants/color";

interface IconToggleButtonProps {
  icon: LucideIcon;
  isActive: boolean;
  onClick: () => void;
}

export function IconToggleButton({
  icon: Icon,
  isActive,
  onClick,
}: IconToggleButtonProps) {
  return (
    <button
      onClick={onClick}
      className="cursor-pointer w-7.5 h-7.5 flex items-center justify-center border border-solid rounded-[6px]"
      style={{
        backgroundColor: isActive
          ? constants.theme.colors.background
          : "transparent",
        borderColor: isActive ? constants.theme.colors.primary : "transparent",
      }}
    >
      <Icon
        size={constants.icon.size}
        color={
          isActive
            ? constants.theme.colors.primary
            : constants.theme.colors.white
        }
        strokeWidth={constants.icon.strokeWidth}
      />
    </button>
  );
}
