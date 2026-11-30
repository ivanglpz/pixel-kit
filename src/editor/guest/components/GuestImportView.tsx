import { AlertTriangle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useLastOrganization } from "@/hooks/useLastOrganization";
import {
  buildGuestKeepHref,
  buildProjectsHref,
} from "@/utils/organizationRoutes";
import { GuestImportPicker } from "./GuestImportPicker";
import { useImportGuestProjects } from "@/editor/guest/hooks/useImportGuestProjects";

function ImportProgress({ count }: { readonly count: number | null }) {
  const t = useTranslations("editor.guest.import");
  const tGuest = useTranslations("editor.guest");
  return (
    <div
      role="status"
      className="flex h-full w-full flex-col items-center justify-center gap-3 bg-bg text-text"
    >
      <Loader2
        aria-hidden
        className="size-5 animate-spin text-brand motion-reduce:animate-none"
      />
      <p className="text-sm">
        {count === null ? tGuest("loading") : t("moving", { count })}
      </p>
    </div>
  );
}

export function GuestImportView() {
  const t = useTranslations("editor.guest.import");
  const lastOrganizationId = useLastOrganization();
  const guestImport = useImportGuestProjects();

  const { state } = guestImport;

  if (state.kind === "loading") return <ImportProgress count={null} />;
  if (state.kind === "importing") {
    return <ImportProgress count={state.count} />;
  }
  if (state.kind === "picking") {
    return (
      <GuestImportPicker
        records={state.records}
        isPending={guestImport.isPending}
        onImport={guestImport.start}
      />
    );
  }

  const projectsLink = (
    <Button variant="outline" size="sm" asChild>
      <Link href={buildProjectsHref(lastOrganizationId)}>
        {t("goToProjects")}
      </Link>
    </Button>
  );

  if (state.kind === "partial") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-bg px-4 text-text">
        <section
          role="alert"
          className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-edge bg-panel p-5"
        >
          <p className="text-sm">{t("partial")}</p>
          <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
            {state.failed.map((failed) => (
              <li
                key={failed.record.importId}
                className="flex min-w-0 items-center gap-2 py-1"
              >
                <AlertTriangle
                  aria-hidden
                  className="size-3.5 shrink-0 text-destructive"
                />
                <span
                  title={failed.record.name}
                  className="min-w-0 flex-1 truncate text-xs"
                >
                  {failed.record.name}
                </span>
                <span className="shrink-0 text-2xs text-destructive">
                  {t(`rowFailure.${failed.reason}`)}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-end gap-2">
            {projectsLink}
            <Button variant="ghost" size="sm" asChild>
              <Link href={buildGuestKeepHref()}>{t("keepInBrowser")}</Link>
            </Button>
            <Button
              size="sm"
              disabled={guestImport.isPending}
              onClick={guestImport.retry}
            >
              {t("retryFailed")}
            </Button>
          </div>
        </section>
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
        {projectsLink}
        {(state.failure === "rejected" || state.failure === "forbidden") && (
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
