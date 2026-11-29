import { Alert } from "@/components/ui/alert";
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
  describeAssetDeletion,
  mergeAssetUsage,
  resolveAssetDeleteState,
  summarizeAssetDeletion,
  type AssetDeletionSummary,
  type LiveAssetUsage,
} from "@/utils/assetUsageView";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteAssetsUsage } from "./DeleteAssetsUsage";

interface DeleteAssetsDialogProps {
  readonly assets: readonly AssetSummary[];
  readonly liveUsage: LiveAssetUsage | null;
  readonly canWrite: boolean;
  readonly onClose: () => void;
  readonly onDeleted: ((summary: AssetDeletionSummary) => void) | null;
}

interface DeleteAssetsCopy {
  readonly title: string;
  readonly description: string;
  readonly confirm: string;
  readonly forbidden: string;
  readonly failed: string;
}

function findUsage(assetId: string, usages: readonly AssetUsage[]): AssetUsage {
  const usage = usages.find((candidate) => candidate.assetId === assetId);
  return usage === undefined ? { assetId, layerCount: 0, projects: [] } : usage;
}

function resolveUsages(
  assets: readonly AssetSummary[],
  serverUsages: readonly AssetUsage[] | undefined,
  liveUsage: LiveAssetUsage | null,
): readonly AssetUsage[] | null {
  if (serverUsages === undefined) return null;
  return assets.map((asset) => {
    const usage = findUsage(asset._id, serverUsages);
    return liveUsage === null || assets.length > 1
      ? usage
      : mergeAssetUsage(usage, liveUsage);
  });
}

function buildCopy(assets: readonly AssetSummary[]): DeleteAssetsCopy {
  const [first] = assets;
  if (first !== undefined && assets.length === 1) {
    return {
      title: `Delete "${first.name}"?`,
      description: `This permanently deletes the image from ${first.project.name}. This can't be undone.`,
      confirm: "Delete image",
      forbidden: "You don't have permission to delete this image.",
      failed: "We couldn't delete this image. Try again.",
    };
  }
  return {
    title: `Delete ${assets.length} images?`,
    description:
      "This permanently deletes them from their projects. This can't be undone.",
    confirm: `Delete ${assets.length} images`,
    forbidden: "You don't have permission to delete these images.",
    failed: "We couldn't delete these images. Try again.",
  };
}

export function DeleteAssetsDialog({
  assets,
  liveUsage,
  canWrite,
  onClose,
  onDeleted,
}: DeleteAssetsDialogProps) {
  const assetIds = assets.map((asset) => asset._id);
  const assetUsage = useAssetUsage(assetIds);
  const deleteAssets = useDeleteAssets();

  const isOpen = assets.length > 0;
  const copy = buildCopy(assets);
  const usages = resolveUsages(assets, assetUsage.data, liveUsage);
  const deleteState = resolveAssetDeleteState({ canWrite, usages });
  const unusedIds = deleteState.kind === "allowed" ? deleteState.unusedIds : [];
  const canDeleteUnused =
    assets.length > 1 &&
    deleteState.kind === "allowed" &&
    deleteState.usedIds.length > 0 &&
    unusedIds.length > 0;
  const isForbidden =
    deleteAssets.data !== undefined &&
    deleteAssets.data.some((result) => result.kind === "forbidden");
  const isDeletingUnused =
    deleteAssets.isPending && deleteAssets.variables.length !== assets.length;
  const isDeletingAll = deleteAssets.isPending && !isDeletingUnused;
  const canConfirm = deleteState.kind === "allowed" && !deleteAssets.isPending;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || deleteAssets.isPending) return;
    deleteAssets.reset();
    onClose();
  };

  const handleDeleted = (summary: AssetDeletionSummary) => {
    if (summary.deletedIds.length === 0) return;
    if (summary.failedIds.length > 0) {
      toast.error(describeAssetDeletion(summary));
    } else {
      toast.success(describeAssetDeletion(summary));
    }
    if (onDeleted !== null) onDeleted(summary);
    deleteAssets.reset();
    onClose();
  };

  const deleteIds = (ids: readonly string[]) =>
    deleteAssets.mutate(ids, {
      onSuccess: (results) => handleDeleted(summarizeAssetDeletion(results)),
    });

  const handleDeleteAll = () => deleteIds(assetIds);
  const handleDeleteUnused = () => deleteIds(unusedIds);
  const handleRetryUsage = () => assetUsage.refetch();

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle
            title={copy.title}
            className="max-w-full truncate text-base"
          >
            {copy.title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {copy.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <DeleteAssetsUsage
          assetCount={assets.length}
          usages={usages}
          currentProjectId={liveUsage === null ? null : liveUsage.projectId}
          isError={assetUsage.isError}
          onRetry={handleRetryUsage}
        />
        {isForbidden && (
          <Alert variant="destructive" className="py-2 text-xs">
            {copy.forbidden}
          </Alert>
        )}
        {deleteAssets.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {copy.failed}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteAssets.isPending}>
            Cancel
          </AlertDialogCancel>
          {canDeleteUnused && (
            <Button
              type="button"
              variant="outline"
              disabled={!canConfirm}
              onClick={handleDeleteUnused}
            >
              {isDeletingUnused && (
                <Loader2
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              )}
              {isDeletingUnused
                ? "Deleting..."
                : `Delete ${unusedIds.length} unused`}
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            disabled={!canConfirm}
            onClick={handleDeleteAll}
          >
            {isDeletingAll && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {isDeletingAll ? "Deleting..." : copy.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
