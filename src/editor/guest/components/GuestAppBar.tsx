import { Home, Loader2, Plus, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { buildGuestHref } from "@/config/routes";
import { AppBarLink } from "@/editor/app-bar/AppBarLink";
import { useAccountGate } from "@/editor/hooks/useAccountGate";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";
import { GuestProjectTabs } from "./GuestProjectTabs";
import { GuestSettingsMenu } from "./GuestSettingsMenu";
import { GuestStorageStatus } from "./GuestStorageStatus";
import type { GuestStorageStatus as StorageStatus } from "@/editor/guest/hooks/useGuestProject";

export interface GuestAppBarProps {
  readonly tabs: readonly GuestProjectSummary[];
  readonly activeId: string;
  readonly status: StorageStatus | null;
  readonly isCreating: boolean;
  readonly onNewProject: () => void;
  readonly onRename: (projectId: string, name: string) => void;
  readonly onCloseTab: (projectId: string) => void;
}

function ShareButton() {
  const t = useTranslations("editor.guest");
  const { requestAccount } = useAccountGate();

  const handleShare = () => requestAccount("share");

  return (
    <IconButton aria-label={t("appBar.share")} onClick={handleShare}>
      <Share2 />
    </IconButton>
  );
}

interface AppBarEndProps {
  readonly status: StorageStatus | null;
}

function AppBarEnd({ status }: AppBarEndProps) {
  const t = useTranslations("editor.guest");
  const { requestAccount } = useAccountGate();

  const handleSave = () => requestAccount("save");

  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      {status !== null && <GuestStorageStatus status={status} />}
      <Button size="sm" onClick={handleSave}>
        {t("storage.signUp")}
      </Button>
      <GuestSettingsMenu />
    </div>
  );
}

export function GuestAppBar({
  tabs,
  activeId,
  status,
  isCreating,
  onNewProject,
  onRename,
  onCloseTab,
}: GuestAppBarProps) {
  const t = useTranslations("editor.guest");

  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge bg-panel px-2">
      <AppBarLink href={buildGuestHref()} label={t("appBar.home")}>
        <Home />
      </AppBarLink>
      <GuestProjectTabs
        tabs={tabs}
        activeId={activeId}
        onRename={onRename}
        onClose={onCloseTab}
      />
      <IconButton
        aria-label={t("appBar.newProject")}
        disabled={isCreating}
        onClick={onNewProject}
      >
        {isCreating ? (
          <Loader2 className="animate-spin motion-reduce:animate-none" />
        ) : (
          <Plus />
        )}
      </IconButton>
      <ShareButton />
      <AppBarEnd status={status} />
    </header>
  );
}
