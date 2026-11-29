import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AssetUsage } from "@/utils/assets";
import {
  ASSET_USAGE_PROJECTS_SHOWN,
  describeAssetUsage,
  describeSeveralAssetsUsage,
  formatLayerCount,
  sumProjectUsage,
} from "@/utils/assetUsageView";
import { AlertTriangle } from "lucide-react";

interface DeleteAssetsUsageProps {
  readonly assetCount: number;
  readonly usages: readonly AssetUsage[] | null;
  readonly currentProjectId: string | null;
  readonly isError: boolean;
  readonly onRetry: () => void;
}

function describeUsages(
  usages: readonly AssetUsage[],
  currentProjectId: string | null,
): string {
  const [only] = usages;
  return usages.length === 1
    ? describeAssetUsage(only, currentProjectId)
    : describeSeveralAssetsUsage(usages);
}

export function DeleteAssetsUsage({
  assetCount,
  usages,
  currentProjectId,
  isError,
  onRetry,
}: DeleteAssetsUsageProps) {
  if (isError) {
    return (
      <Alert variant="destructive" className="py-2 text-xs">
        <AlertTitle>
          {assetCount === 1
            ? "We couldn't check where this image is used."
            : "We couldn't check where these images are used."}
        </AlertTitle>
        <AlertDescription>
          <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (usages === null) {
    return (
      <div role="status">
        <span className="sr-only">
          {assetCount === 1
            ? "Checking where this image is used"
            : "Checking where these images are used"}
        </span>
        <div
          aria-hidden="true"
          className="h-4 w-48 animate-pulse rounded-sm bg-field motion-reduce:animate-none"
        />
      </div>
    );
  }
  if (usages.every((usage) => usage.layerCount === 0)) return null;
  const projects = sumProjectUsage(usages);
  const shown = projects.slice(0, ASSET_USAGE_PROJECTS_SHOWN);
  const hidden = projects.length - shown.length;
  return (
    <Alert className="py-2 text-xs">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>{describeUsages(usages, currentProjectId)}</AlertTitle>
      <AlertDescription className="text-xs">
        <p>Those layers will show an empty image placeholder.</p>
        <ul className="mt-1 w-full">
          {shown.map((project) => (
            <li
              key={project._id}
              title={project.name}
              className="truncate tabular-nums"
            >
              {`${project.name} · ${formatLayerCount(project.layerCount)}`}
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <p className="text-subtle">
            {`and ${hidden} more ${hidden === 1 ? "project" : "projects"}`}
          </p>
        )}
      </AlertDescription>
    </Alert>
  );
}
