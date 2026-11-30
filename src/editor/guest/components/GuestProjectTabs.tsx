import { useTranslations } from "next-intl";
import { TabList } from "@/editor/app-bar/TabList";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";
import { GuestProjectTab } from "./GuestProjectTab";

interface GuestProjectTabsProps {
  readonly tabs: readonly GuestProjectSummary[];
  readonly activeId: string;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onClose: (projectId: string) => void;
}

export function GuestProjectTabs({
  tabs,
  activeId,
  onRename,
  onClose,
}: GuestProjectTabsProps) {
  const t = useTranslations("editor.tab");

  return (
    <TabList label={t("openProjects")}>
      {tabs.map((project) => (
        <GuestProjectTab
          key={project.id}
          project={project}
          isSelected={project.id === activeId}
          onRename={onRename}
          onClose={onClose}
        />
      ))}
    </TabList>
  );
}
