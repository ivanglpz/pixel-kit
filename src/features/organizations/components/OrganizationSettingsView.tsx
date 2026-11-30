import { OrganizationNotFoundState } from "./OrganizationNotFoundState";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useOrganizations } from "@/features/organizations/hooks/useOrganizations";
import { useOrganizationVisibility } from "@/features/organizations/hooks/useOrganizationVisibility";
import { canManageOrganizationSettings } from "@/utils/organizationPermissions";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import { suggestOrganizationSlug } from "@/utils/organizationSlug";
import { findOrganization } from "@/utils/projectList";
import { ChevronLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/router";
import { PublicProfileForm } from "./PublicProfileForm";

interface OrganizationSettingsViewProps {
  readonly organizationId: string | null;
}

function SettingsLoadingState() {
  const t = useTranslations("organizationSettings");
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{t("loading")}</span>
      <div
        aria-hidden="true"
        className="h-40 animate-pulse rounded-xl bg-field motion-reduce:animate-none"
      />
      <div
        aria-hidden="true"
        className="h-24 animate-pulse rounded-xl bg-field motion-reduce:animate-none"
      />
    </div>
  );
}

function LoadErrorState({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => unknown;
}) {
  const t = useTranslations("organizationSettings");
  return (
    <Alert
      variant="destructive"
      className="flex max-w-md items-center justify-between gap-3"
    >
      <span>{message}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs text-text"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </Alert>
  );
}

export function OrganizationSettingsView({
  organizationId,
}: OrganizationSettingsViewProps) {
  const t = useTranslations("organizationSettings");
  const router = useRouter();

  const organizations = useOrganizations();
  const visibility = useOrganizationVisibility(
    findOrganization(organizations.data ?? [], organizationId)?._id ?? null,
  );

  const organization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );

  const isOrganizationMissing =
    router.isReady && organizations.isSuccess && organization === null;
  const isOrganizationLoading = !router.isReady || organizations.isPending;
  const canManage =
    organization !== null && canManageOrganizationSettings(organization.role);

  const handleRetryOrganizations = () => organizations.refetch();
  const handleRetryVisibility = () => visibility.refetch();

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-10">
        {isOrganizationLoading && <SettingsLoadingState />}
        {organizations.isError && (
          <LoadErrorState
            message={t("organizationsError")}
            onRetry={handleRetryOrganizations}
          />
        )}
        {isOrganizationMissing && <OrganizationNotFoundState />}
        {organization !== null && (
          <div className="flex w-full max-w-5xl flex-col gap-6">
            <div className="flex flex-col items-start gap-1 pt-6">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="-ml-2 gap-1 text-xs"
              >
                <Link href={buildOrganizationHref(organization._id)}>
                  <ChevronLeft aria-hidden="true" />
                  {t("projects")}
                </Link>
              </Button>
              <p
                className="max-w-full truncate text-xs text-subtle"
                title={organization.name}
              >
                {organization.name}
              </p>
              <h1 className="text-base font-semibold">{t("title")}</h1>
            </div>
            {visibility.isPending && <SettingsLoadingState />}
            {visibility.isError && (
              <LoadErrorState
                message={t("loadError")}
                onRetry={handleRetryVisibility}
              />
            )}
            {visibility.isSuccess && (
              <PublicProfileForm
                key={JSON.stringify(visibility.data)}
                organizationId={organization._id}
                organizationName={organization.name}
                initial={visibility.data}
                initialSlug={
                  visibility.data.slug === null
                    ? suggestOrganizationSlug(organization.name)
                    : visibility.data.slug
                }
                canManage={canManage}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
