import { LayoutDashboard } from "lucide-react";
import type { JSX } from "react";
import { MODE } from "../states/mode";

export const ICON_MODES_TABS: { [key in MODE]: JSX.Element } = {
  DESIGN_MODE: <LayoutDashboard size={16} />,
};
