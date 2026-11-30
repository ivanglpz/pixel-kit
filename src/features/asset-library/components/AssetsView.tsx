import { TooltipProvider } from "@/components/ui/tooltip";
import { useOrganizations } from "@/features/organizations";
import {
  DEFAULT_ASSET_LIST_FILTERS,
  resolveOrganizationGate,
} from "@/features/assets";
import { findOrganization } from "@/domain/project-list";
import { useRouter } from "next/router";
import { AssetsStates } from "./AssetsStates";
import { OrganizationAssets } from "./OrganizationAssets";
import { useTranslations } from "next-intl";

interface AssetsViewProps {
  readonly organizationId: string | null;
}

export function AssetsView({ organizationId }: AssetsViewProps) {
  const t = useTranslations("assets");
  const router = useRouter();

  const organizations = useOrganizations();

  const organization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );
  const gate = resolveOrganizationGate({
    isReady: router.isReady,
    isPending: organizations.isPending,
    isError: organizations.isError,
    isFound: organization !== null,
  });

  const handleRetry = () => organizations.refetch();

  if (gate === "ready" && organization !== null) {
    return (
      <TooltipProvider>
        <OrganizationAssets
          key={organization._id}
          organization={organization}
        />
      </TooltipProvider>
    );
  }
  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pt-6 pb-6">
        <h1 className="text-base font-semibold">{t("title")}</h1>
        <AssetsStates
          status={gate === "ready" ? "loading" : gate}
          view={DEFAULT_ASSET_LIST_FILTERS.view}
          organizationId={null}
          organizationName={null}
          query=""
          isSearchError={false}
          onRetry={handleRetry}
          onRetrySearch={handleRetry}
          onClearFilters={handleRetry}
          onClearSearch={handleRetry}
        />
      </div>
    </div>
  );
}
