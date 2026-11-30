import { useDashboardPrefs } from "@/features/dashboard/hooks/useDashboardPrefs";
import { useHomeRedirect } from "@/features/dashboard/hooks/useHomeRedirect";
import { useState } from "react";
import { CreateOrganizationDialog } from "@/components/dashboard/CreateOrganizationDialog";
import { InvitationsBanner } from "./InvitationsBanner";
import { NoOrganizationState } from "@/components/dashboard/NoOrganizationState";
import { ProjectsErrorState } from "./ProjectsErrorState";
import { ProjectsLoadingState } from "./ProjectsLoadingState";
import { useTranslations } from "next-intl";

export function HomeView() {
  const t = useTranslations("dashboard");
  const home = useHomeRedirect();
  const { view } = useDashboardPrefs();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const handleOpenCreate = () => setIsCreateOpen(true);

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
        <div className="sticky top-0 z-10 flex flex-col gap-4 bg-bg pt-6 pb-2">
          <h1 className="text-base font-semibold">{t("projects")}</h1>
          {home.kind === "no-organization" && <InvitationsBanner />}
        </div>
        {home.kind === "pending" && <ProjectsLoadingState view={view} />}
        {home.kind === "error" && <ProjectsErrorState onRetry={home.retry} />}
        {home.kind === "no-organization" && (
          <NoOrganizationState onCreateOrganization={handleOpenCreate} />
        )}
      </div>
      <CreateOrganizationDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />
    </div>
  );
}
