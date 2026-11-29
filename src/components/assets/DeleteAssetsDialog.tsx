import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAssetUsage } from "@/hooks/useAssetUsage";
import { useDeleteAssets } from "@/hooks/useDeleteAssets";
import type { AssetSummary, AssetUsage } from "@/utils/assets";
import {
  ASSET_USAGE_PROJECTS_SHOWN,
  describeAssetUsage,
  formatLayerCount,
  mergeAssetUsage,
  resolveAssetDeleteState,
  type LiveAssetUsage,
} from "@/utils/assetUsageView";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface DeleteAssetsDialogProps {
  readonly asset: AssetSummary | null;
  readonly liveUsage: LiveAssetUsage | null;
  readonly canWrite: boolean;
  readonly onClose: () => void;
}

interface AssetUsageBlockProps {
  readonly usage: AssetUsage | null;
  readonly currentProjectId: string | null;
  readonly isError: boolean;
  readonly onRetry: () => void;
}

function findUsage(
  assetId: string,
  usages: readonly AssetUsage[] | undefined,
): AssetUsage | null {
  if (usages === undefined) return null;
  const usage = usages.find((candidate) => candidate.assetId === assetId);
  return usage === undefined ? { assetId, layerCount: 0, projects: [] } : usage;
}

function AssetUsageBlock({
  usage,
  currentProjectId,
  isError,
  onRetry,
}: AssetUsageBlockProps) {
  if (isError) {
    return (
      <Alert variant="destructive" className="py-2 text-xs">
        <AlertTitle>
          We couldn&apos;t check where this image is used.
        </AlertTitle>
        <AlertDescription>
          <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (usage === null) {
    return (
      <div role="status">
        <span className="sr-only">Checking where this image is used</span>
        <div
          aria-hidden="true"
          className="h-4 w-48 animate-pulse rounded-sm bg-field motion-reduce:animate-none"
        />
      </div>
    );
  }
  if (usage.layerCount === 0) return null;
  const shown = usage.projects.slice(0, ASSET_USAGE_PROJECTS_SHOWN);
  const hidden = usage.projects.length - shown.length;
  return (
    <Alert className="py-2 text-xs">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>{describeAssetUsage(usage, currentProjectId)}</AlertTitle>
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

export function DeleteAssetsDialog({
  asset,
  liveUsage,
  canWrite,
  onClose,
}: DeleteAssetsDialogProps) {
  const assetUsage = useAssetUsage(asset === null ? [] : [asset._id]);
  const deleteAssets = useDeleteAssets();

  const serverUsage =
    asset === null ? null : findUsage(asset._id, assetUsage.data);
  const usage =
    serverUsage === null || liveUsage === null
      ? serverUsage
      : mergeAssetUsage(serverUsage, liveUsage);
  const deleteState = resolveAssetDeleteState({
    canWrite,
    usages: usage === null ? null : [usage],
  });
  const isForbidden =
    deleteAssets.data !== undefined &&
    deleteAssets.data.some((result) => result.kind === "forbidden");
  const canConfirm = deleteState.kind === "allowed" && !deleteAssets.isPending;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || deleteAssets.isPending) return;
    deleteAssets.reset();
    onClose();
  };

  const handleDelete = () => {
    if (asset === null) return;
    deleteAssets.mutate([asset._id], {
      onSuccess: (results) => {
        if (results.some((result) => result.kind === "forbidden")) return;
        toast.success("Image deleted");
        deleteAssets.reset();
        onClose();
      },
    });
  };

  return (
    <AlertDialog open={asset !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle
            title={asset?.name}
            className="max-w-full truncate text-base"
          >
            Delete &quot;{asset?.name}&quot;?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            This permanently deletes the image from {asset?.project.name}. This
            can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AssetUsageBlock
          usage={usage}
          currentProjectId={liveUsage === null ? null : liveUsage.projectId}
          isError={assetUsage.isError}
          onRetry={() => void assetUsage.refetch()}
        />
        {isForbidden && (
          <Alert variant="destructive" className="py-2 text-xs">
            You don&apos;t have permission to delete this image.
          </Alert>
        )}
        {deleteAssets.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            We couldn&apos;t delete this image. Try again.
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteAssets.isPending}>
            Cancel
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={!canConfirm}
            onClick={handleDelete}
          >
            {deleteAssets.isPending && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {deleteAssets.isPending ? "Deleting..." : "Delete image"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
