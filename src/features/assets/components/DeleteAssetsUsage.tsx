import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AssetUsage } from "@/domain/assets";
import { useAssetUsageFormat } from "../hooks/useAssetUsageFormat";
import {
  ASSET_USAGE_PROJECTS_SHOWN,
  sumProjectUsage,
} from "../utils/asset-usage-view";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

interface DeleteAssetsUsageProps {
  readonly assetCount: number;
  readonly usages: readonly AssetUsage[] | null;
  readonly currentProjectId: string | null;
  readonly isError: boolean;
  readonly onRetry: () => void;
}

function UsageCheckError({
  assetCount,
  onRetry,
}: {
  readonly assetCount: number;
  readonly onRetry: () => void;
}) {
  const t = useTranslations("assets.usage");
  return (
    <Alert variant="destructive" className="py-2 text-xs">
      <AlertTitle>{t("checkError", { count: assetCount })}</AlertTitle>
      <AlertDescription>
        <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
          {t("tryAgain")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function UsageChecking({ assetCount }: { readonly assetCount: number }) {
  const t = useTranslations("assets.usage");
  return (
    <div role="status">
      <span className="sr-only">{t("checking", { count: assetCount })}</span>
      <div
        aria-hidden="true"
        className="h-4 w-48 animate-pulse rounded-sm bg-field motion-reduce:animate-none"
      />
    </div>
  );
}

function UsageProjectList({
  projects,
}: {
  readonly projects: ReturnType<typeof sumProjectUsage>;
}) {
  const t = useTranslations("assets.usage");
  const { formatLayers } = useAssetUsageFormat();
  return (
    <ul className="mt-1 w-full">
      {projects.map((project) => (
        <li
          key={project._id}
          title={project.name}
          className="truncate tabular-nums"
        >
          {t("projectLayers", {
            project: project.name,
            layers: formatLayers(project.layerCount),
          })}
        </li>
      ))}
    </ul>
  );
}

interface UsageWarningProps {
  readonly usages: readonly AssetUsage[];
  readonly currentProjectId: string | null;
}

function UsageWarning({ usages, currentProjectId }: UsageWarningProps) {
  const t = useTranslations("assets.usage");
  const { formatUsage, formatSeveralUsage } = useAssetUsageFormat();

  const projects = sumProjectUsage(usages);
  const shown = projects.slice(0, ASSET_USAGE_PROJECTS_SHOWN);
  const hidden = projects.length - shown.length;

  const [only] = usages;
  const title =
    usages.length === 1 && only !== undefined
      ? formatUsage(only, currentProjectId)
      : formatSeveralUsage(usages);

  return (
    <Alert className="py-2 text-xs">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="text-xs">
        <p>{t("placeholder")}</p>
        <UsageProjectList projects={shown} />
        {hidden > 0 && (
          <p className="text-subtle">{t("moreProjects", { count: hidden })}</p>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function DeleteAssetsUsage({
  assetCount,
  usages,
  currentProjectId,
  isError,
  onRetry,
}: DeleteAssetsUsageProps) {
  if (isError) {
    return <UsageCheckError assetCount={assetCount} onRetry={onRetry} />;
  }
  if (usages === null) return <UsageChecking assetCount={assetCount} />;
  if (usages.every((usage) => usage.layerCount === 0)) return null;
  return <UsageWarning usages={usages} currentProjectId={currentProjectId} />;
}
