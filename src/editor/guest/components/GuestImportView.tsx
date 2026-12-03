import { AlertTriangle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useLastOrganization } from "@/features/organizations";
import { buildGuestKeepHref, buildProjectsHref } from "@/config/routes";
import type { GuestImportFailure } from "@/domain/guest-import";
import { GuestImportPicker } from "./GuestImportPicker";
import {
  useImportGuestProjects,
  type GuestImportFailedProject,
} from "@/editor/guest/hooks/useImportGuestProjects";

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

function ProjectsLink() {
  const t = useTranslations("editor.guest.import");
  const lastOrganizationId = useLastOrganization();

  return (
    <Button variant="outline" size="sm" asChild>
      <Link href={buildProjectsHref(lastOrganizationId)}>
        {t("goToProjects")}
      </Link>
    </Button>
  );
}

function KeepInBrowserLink() {
  const t = useTranslations("editor.guest.import");

  return (
    <Button variant="ghost" size="sm" asChild>
      <Link href={buildGuestKeepHref()}>{t("keepInBrowser")}</Link>
    </Button>
  );
}

function FailedRow({ failed }: { readonly failed: GuestImportFailedProject }) {
  const t = useTranslations("editor.guest.import");

  return (
    <li className="flex min-w-0 items-center gap-2 py-1">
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
  );
}

interface PartialViewProps {
  readonly failed: readonly GuestImportFailedProject[];
  readonly isPending: boolean;
  readonly onRetry: () => void;
}

function PartialView({ failed, isPending, onRetry }: PartialViewProps) {
  const t = useTranslations("editor.guest.import");

  return (
    <div className="flex h-full w-full items-center justify-center bg-bg px-4 text-text">
      <section
        role="alert"
        className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-edge bg-panel p-5"
      >
        <p className="text-sm">{t("partial")}</p>
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {failed.map((item) => (
            <FailedRow key={item.record.importId} failed={item} />
          ))}
        </ul>
        <div className="flex items-center justify-end gap-2">
          <ProjectsLink />
          <KeepInBrowserLink />
          <Button size="sm" disabled={isPending} onClick={onRetry}>
            {t("retryFailed")}
          </Button>
        </div>
      </section>
    </div>
  );
}

interface FailureViewProps {
  readonly failure: GuestImportFailure;
  readonly isPending: boolean;
  readonly onRetry: () => void;
}

function FailureView({ failure, isPending, onRetry }: FailureViewProps) {
  const t = useTranslations("editor.guest.import");

  return (
    <div
      role="alert"
      className="flex h-full w-full flex-col items-center justify-center gap-3 bg-bg px-4 text-center text-text"
    >
      <p className="max-w-sm text-sm">{t(failure)}</p>
      <div className="flex items-center gap-2">
        <ProjectsLink />
        {(failure === "rejected" || failure === "forbidden") && (
          <KeepInBrowserLink />
        )}
        {failure === "failed" && (
          <Button size="sm" disabled={isPending} onClick={onRetry}>
            {t("retry")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function GuestImportView() {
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
  if (state.kind === "partial") {
    return (
      <PartialView
        failed={state.failed}
        isPending={guestImport.isPending}
        onRetry={guestImport.retry}
      />
    );
  }

  return (
    <FailureView
      failure={state.failure}
      isPending={guestImport.isPending}
      onRetry={guestImport.retry}
    />
  );
}
