import { useIdentifyAnalyticsUser } from "@/features/account";
import { useLastOrganization } from "@/features/organizations";
import {
  buildHomeHref,
  buildNewProjectHref,
  buildProjectsHref,
} from "@/config/routes";
import { Home, Plus } from "lucide-react";
import { AppBarLink } from "./AppBarLink";
import { ProfileMenu } from "./ProfileMenu";
import { ProjectTabs } from "./ProjectTabs";
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";
import { useAppBarActions } from "./useAppBarActions";
import { useTranslations } from "next-intl";

export function AppBar() {
  const t = useTranslations("editor.appBar");
  const lastOrganizationId = useLastOrganization();
  const actions = useAppBarActions();

  const newProjectHref =
    lastOrganizationId === null
      ? buildHomeHref()
      : buildNewProjectHref(lastOrganizationId);

  useIdentifyAnalyticsUser();

  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge bg-panel px-2">
      <AppBarLink
        href={buildProjectsHref(lastOrganizationId)}
        label={t("projects")}
      >
        <Home />
      </AppBarLink>
      <ProjectTabs
        savingTabId={actions.savingTabId}
        onCloseTab={actions.handleCloseTab}
        onCloseOtherTabs={actions.handleCloseOtherTabs}
      />
      <AppBarLink href={newProjectHref} label={t("newProject")}>
        <Plus />
      </AppBarLink>
      <div className="ml-auto flex items-center">
        <ProfileMenu onLogout={actions.handleLogout} />
      </div>
      <UnsavedChangesDialog
        open={actions.unsavedGuard.isBlocked}
        onCancel={actions.unsavedGuard.cancel}
        onDiscard={actions.unsavedGuard.discard}
      />
    </header>
  );
}
