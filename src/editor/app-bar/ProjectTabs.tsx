import { useTabs } from "@/hooks/useTabs";
import { useRouteProjectId } from "../hooks/useRouteProjectId";
import { ProjectTab } from "./ProjectTab";
import { useTranslations } from "next-intl";

interface ProjectTabsProps {
  readonly savingTabId: string | null;
  readonly onCloseTab: (projectId: string) => void;
}

const STOPPED_KEYS = ["Delete", "Backspace", "ArrowLeft", "ArrowRight"];

function resolveArrowStep(key: string): number {
  if (key === "ArrowRight") return 1;
  if (key === "ArrowLeft") return -1;
  return 0;
}

export function ProjectTabs({ savingTabId, onCloseTab }: ProjectTabsProps) {
  const t = useTranslations("editor.tab");
  const selectedId = useRouteProjectId();
  const { userTabs } = useTabs();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (STOPPED_KEYS.includes(event.key)) event.stopPropagation();
    const step = resolveArrowStep(event.key);
    if (step === 0) return;
    const links = Array.from(
      event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[role="tab"]'),
    );
    const index = links.findIndex((link) => link === event.target);
    if (index === -1) return;
    event.preventDefault();
    links.at((index + step) % links.length)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={t("openProjects")}
      onKeyDown={handleKeyDown}
      className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {userTabs.map((tab) => (
        <ProjectTab
          key={tab._id}
          tab={tab}
          isSelected={tab._id === selectedId}
          isClosing={tab._id === savingTabId}
          onClose={onCloseTab}
        />
      ))}
    </div>
  );
}
