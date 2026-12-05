import { OrganizationNotFoundState } from "./OrganizationNotFoundState";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useOrganizations } from "@/features/organizations/hooks/useOrganizations";
import { useOrganizationVisibility } from "@/features/organizations/hooks/useOrganizationVisibility";
import { canManageOrganizationSettings } from "@/domain/organization-permissions";
import type { OrganizationVisibility } from "@/domain/organization-visibility";
import { buildOrganizationHref } from "@/config/routes";
import { suggestOrganizationSlug } from "@/domain/organization-slug";
import { findOrganization } from "@/domain/project-list";
import { ChevronLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/router";
import { OrganizationNameForm } from "./OrganizationNameForm";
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

function useOrganizationSettings(organizationId: string | null) {
  const router = useRouter();
  const organizations = useOrganizations();
  const visibility = useOrganizationVisibility(
    findOrganization(organizations.data ?? [], organizationId)?._id ?? null,
  );

  const organization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );

  return {
    organizations,
    organization,
    visibility,
    isOrganizationMissing:
      router.isReady && organizations.isSuccess && organization === null,
    isOrganizationLoading: !router.isReady || organizations.isPending,
    canManage:
      organization !== null && canManageOrganizationSettings(organization.role),
  };
}

type OrganizationSettings = ReturnType<typeof useOrganizationSettings>;
type SettingsOrganization = NonNullable<OrganizationSettings["organization"]>;

function OrganizationSettingsHeader({
  organization,
}: {
  readonly organization: SettingsOrganization;
}) {
  const t = useTranslations("organizationSettings");
  return (
    <div className="flex flex-col items-start gap-1 pt-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1 text-xs">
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
  );
}

interface OrganizationSettingsBodyProps {
  readonly organization: SettingsOrganization;
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly data: OrganizationVisibility | null;
  readonly canManage: boolean;
  readonly onRetry: () => void;
}

function OrganizationSettingsBody({
  organization,
  isPending,
  isError,
  data,
  canManage,
  onRetry,
}: OrganizationSettingsBodyProps) {
  const t = useTranslations("organizationSettings");

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6">
      <OrganizationSettingsHeader organization={organization} />
      <OrganizationNameForm
        key={organization.name}
        organizationId={organization._id}
        name={organization.name}
        canManage={canManage}
      />
      {isPending && <SettingsLoadingState />}
      {isError && <LoadErrorState message={t("loadError")} onRetry={onRetry} />}
      {data !== null && (
        <PublicProfileForm
          key={JSON.stringify(data)}
          organizationId={organization._id}
          organizationName={organization.name}
          initial={data}
          initialSlug={
            data.slug === null
              ? suggestOrganizationSlug(organization.name)
              : data.slug
          }
          canManage={canManage}
        />
      )}
    </div>
  );
}

export function OrganizationSettingsView({
  organizationId,
}: OrganizationSettingsViewProps) {
  const t = useTranslations("organizationSettings");
  const settings = useOrganizationSettings(organizationId);
  const { organizations, organization } = settings;

  const handleRetryOrganizations = () => organizations.refetch();
  const handleRetryVisibility = () => settings.visibility.refetch();

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-10">
        {settings.isOrganizationLoading && <SettingsLoadingState />}
        {organizations.isError && (
          <LoadErrorState
            message={t("organizationsError")}
            onRetry={handleRetryOrganizations}
          />
        )}
        {settings.isOrganizationMissing && <OrganizationNotFoundState />}
        {organization !== null && (
          <OrganizationSettingsBody
            organization={organization}
            isPending={settings.visibility.isPending}
            isError={settings.visibility.isError}
            data={
              settings.visibility.isSuccess ? settings.visibility.data : null
            }
            canManage={settings.canManage}
            onRetry={handleRetryVisibility}
          />
        )}
      </div>
    </div>
  );
}
