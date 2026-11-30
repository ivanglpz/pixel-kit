import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useLastOrganization } from "@/hooks/useLastOrganization";
import {
  buildGuestKeepHref,
  buildProjectsHref,
} from "@/utils/organizationRoutes";
import { useImportGuestProject } from "./useImportGuestProject";

export function GuestImportView() {
  const t = useTranslations("editor.guest.import");
  const lastOrganizationId = useLastOrganization();
  const guestImport = useImportGuestProject();

  const { state } = guestImport;
  const canKeepLocally =
    state.kind === "error" &&
    (state.failure === "rejected" || state.failure === "forbidden");

  if (state.kind === "importing") {
    return (
      <div
        role="status"
        className="flex h-full w-full flex-col items-center justify-center gap-3 bg-bg text-text"
      >
        <Loader2
          aria-hidden
          className="size-5 animate-spin text-brand motion-reduce:animate-none"
        />
        <p className="text-sm">{t("moving")}</p>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex h-full w-full flex-col items-center justify-center gap-3 bg-bg px-4 text-center text-text"
    >
      <p className="max-w-sm text-sm">{t(state.failure)}</p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={buildProjectsHref(lastOrganizationId)}>
            {t("goToProjects")}
          </Link>
        </Button>
        {canKeepLocally && (
          <Button variant="ghost" size="sm" asChild>
            <Link href={buildGuestKeepHref()}>{t("keepInBrowser")}</Link>
          </Button>
        )}
        {state.failure === "failed" && (
          <Button
            size="sm"
            disabled={guestImport.isPending}
            onClick={guestImport.retry}
          >
            {t("retry")}
          </Button>
        )}
      </div>
    </div>
  );
}
