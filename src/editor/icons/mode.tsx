import { LayoutDashboard } from "lucide-react";
import type { JSX } from "react";
import type { MODE } from "@/db/ports/records";

export const ICON_MODES_TABS: { [key in MODE]: JSX.Element } = {
  DESIGN_MODE: <LayoutDashboard size={16} />,
};
