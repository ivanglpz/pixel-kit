import { useTranslations } from "next-intl";
import { SidebarCollapseButton } from "../layout/SidebarCollapseButton";

export function RightSidebarRail() {
  const t = useTranslations("editor.sidebar");

  return (
    <nav
      aria-label={t("rightRail")}
      className="flex h-full w-[47px] shrink-0 flex-col items-center py-2"
    >
      <SidebarCollapseButton side="right" />
    </nav>
  );
}
