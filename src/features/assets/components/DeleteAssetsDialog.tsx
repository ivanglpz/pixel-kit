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
import {
  hasDeletionFailure,
  mergeAssetUsage,
  resolveAssetDeleteState,
  summarizeAssetDeletion,
} from "../utils/asset-usage-view";
import { useAssetUsage } from "../hooks/useAssetUsage";
import { useDeleteAssets } from "../hooks/useDeleteAssets";
import type {
  AssetDeletionSummary,
  LiveAssetUsage,
} from "../utils/asset-usage-view";
import type { AssetSummary, AssetUsage } from "@/domain/assets";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DeleteAssetsUsage } from "./DeleteAssetsUsage";
import { useTranslations } from "next-intl";

interface DeleteAssetsDialogProps {
  readonly assets: readonly AssetSummary[];
  readonly liveUsage: LiveAssetUsage | null;
  readonly canWrite: boolean;
  readonly onClose: () => void;
  readonly onDeleted: ((summary: AssetDeletionSummary) => void) | null;
}

type DeleteKind = "all" | "unused";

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

export function DeleteAssetsDialog({
  assets,
  liveUsage,
  canWrite,
  onClose,
  onDeleted,
}: DeleteAssetsDialogProps) {
  const t = useTranslations("assets.delete");
  const assetUsage = useAssetUsage(assets.map((asset) => asset._id));
  const deleteAssets = useDeleteAssets();

  const [deleteKind, setDeleteKind] = useState<DeleteKind>("all");

  const assetIds = assets.map((asset) => asset._id);

  const isOpen = assets.length > 0;
  const single = assets.length === 1 ? (assets[0] ?? null) : null;
  const count = assets.length;
  const copy =
    single === null
      ? {
          title: t("titleMany", { count }),
          description: t("descriptionMany"),
          confirm: t("confirmMany", { count }),
          forbidden: t("forbiddenMany"),
          failed: t("failedMany"),
        }
      : {
          title: t("titleOne", { name: single.name }),
          description: t("descriptionOne", { project: single.project.name }),
          confirm: t("confirmOne"),
          forbidden: t("forbiddenOne"),
          failed: t("failedOne"),
        };
  const usages = resolveUsages(assets, assetUsage.data, liveUsage);
  const deleteState = resolveAssetDeleteState({ canWrite, usages });
  const unusedIds = deleteState.kind === "allowed" ? deleteState.unusedIds : [];
  const canDeleteUnused =
    assets.length > 1 &&
    deleteState.kind === "allowed" &&
    deleteState.usedIds.length > 0 &&
    unusedIds.length > 0;
  const summary =
    deleteAssets.data === undefined
      ? null
      : summarizeAssetDeletion(deleteAssets.data);
  const isForbidden =
    summary !== null && hasDeletionFailure(summary, "forbidden");
  const isFailed =
    deleteAssets.isError ||
    (summary !== null && hasDeletionFailure(summary, "server"));
  const isDeletingUnused = deleteAssets.isPending && deleteKind === "unused";
  const isDeletingAll = deleteAssets.isPending && deleteKind === "all";
  const canConfirm = deleteState.kind === "allowed" && !deleteAssets.isPending;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || deleteAssets.isPending) return;
    deleteAssets.reset();
    onClose();
  };

  const handleDeleted = (result: AssetDeletionSummary) => {
    if (result.deletedIds.length === 0) return;
    if (result.failures.length > 0) {
      toast.error(
        t("toast.partial", {
          deleted: result.deletedIds.length,
          failed: result.failures.length,
        }),
      );
    } else {
      toast.success(t("toast.deleted", { count: result.deletedIds.length }));
    }
    if (onDeleted !== null) onDeleted(result);
    deleteAssets.reset();
    onClose();
  };

  const deleteIds = (kind: DeleteKind, ids: readonly string[]) => {
    setDeleteKind(kind);
    deleteAssets.mutate(ids, {
      onSuccess: (batches) => handleDeleted(summarizeAssetDeletion(batches)),
    });
  };

  const handleDeleteAll = () => deleteIds("all", assetIds);
  const handleDeleteUnused = () => deleteIds("unused", unusedIds);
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
        {isFailed && (
          <Alert variant="destructive" className="py-2 text-xs">
            {copy.failed}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteAssets.isPending}>
            {t("cancel")}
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
                ? t("deleting")
                : t("deleteUnused", { count: unusedIds.length })}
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
            {isDeletingAll ? t("deleting") : copy.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
