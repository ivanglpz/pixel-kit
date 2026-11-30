import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AssetUsage } from "@/utils/assets";
import { useAssetUsageFormat } from "@/features/asset-library/hooks/useAssetUsageFormat";
import { ASSET_USAGE_PROJECTS_SHOWN, sumProjectUsage } from "@/features/assets";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

interface DeleteAssetsUsageProps {
  readonly assetCount: number;
  readonly usages: readonly AssetUsage[] | null;
  readonly currentProjectId: string | null;
  readonly isError: boolean;
  readonly onRetry: () => void;
}

export function DeleteAssetsUsage({
  assetCount,
  usages,
  currentProjectId,
  isError,
  onRetry,
}: DeleteAssetsUsageProps) {
  const t = useTranslations("assets.usage");
  const { formatLayers, formatUsage, formatSeveralUsage } =
    useAssetUsageFormat();

  const projects = usages === null ? [] : sumProjectUsage(usages);
  const shown = projects.slice(0, ASSET_USAGE_PROJECTS_SHOWN);
  const hidden = projects.length - shown.length;

  const describeUsages = (list: readonly AssetUsage[]) => {
    const [only] = list;
    return list.length === 1 && only !== undefined
      ? formatUsage(only, currentProjectId)
      : formatSeveralUsage(list);
  };

  if (isError) {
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
  if (usages === null) {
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
  if (usages.every((usage) => usage.layerCount === 0)) return null;
  return (
    <Alert className="py-2 text-xs">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>{describeUsages(usages)}</AlertTitle>
      <AlertDescription className="text-xs">
        <p>{t("placeholder")}</p>
        <ul className="mt-1 w-full">
          {shown.map((project) => (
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
        {hidden > 0 && (
          <p className="text-subtle">{t("moreProjects", { count: hidden })}</p>
        )}
      </AlertDescription>
    </Alert>
  );
}
