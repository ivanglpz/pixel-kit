import { useTabs } from "./useTabs";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { ProjectTab } from "./ProjectTab";
import { TabList } from "./TabList";
import { useTranslations } from "next-intl";

interface ProjectTabsProps {
  readonly savingTabId: string | null;
  readonly onCloseTab: (projectId: string) => void;
  readonly onCloseOtherTabs: (projectId: string) => void;
}

export function ProjectTabs({
  savingTabId,
  onCloseTab,
  onCloseOtherTabs,
}: ProjectTabsProps) {
  const t = useTranslations("editor.tab");
  const selectedId = useRouteProjectId();
  const { userTabs } = useTabs();

  return (
    <TabList label={t("openProjects")}>
      {userTabs.map((tab) => (
        <ProjectTab
          key={tab._id}
          tab={tab}
          isSelected={tab._id === selectedId}
          isClosing={tab._id === savingTabId}
          onClose={onCloseTab}
          onCloseOthers={userTabs.length > 1 ? onCloseOtherTabs : null}
        />
      ))}
    </TabList>
  );
}
