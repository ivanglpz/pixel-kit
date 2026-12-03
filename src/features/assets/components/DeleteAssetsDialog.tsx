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

type DeleteFlow = ReturnType<typeof useDeleteFlow>;

interface DeleteCopy {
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

function resolveDeletePlan(
  canWrite: boolean,
  assetCount: number,
  usages: readonly AssetUsage[] | null,
) {
  const deleteState = resolveAssetDeleteState({ canWrite, usages });
  const unusedIds = deleteState.kind === "allowed" ? deleteState.unusedIds : [];
  const canDeleteUnused =
    assetCount > 1 &&
    deleteState.kind === "allowed" &&
    deleteState.usedIds.length > 0 &&
    unusedIds.length > 0;
  return { deleteState, unusedIds, canDeleteUnused };
}

function useDeleteCopy(assets: readonly AssetSummary[]): DeleteCopy {
  const t = useTranslations("assets.delete");
  const single = assets.length === 1 ? (assets[0] ?? null) : null;
  const count = assets.length;
  if (single === null) {
    return {
      title: t("titleMany", { count }),
      description: t("descriptionMany"),
      confirm: t("confirmMany", { count }),
      forbidden: t("forbiddenMany"),
      failed: t("failedMany"),
    };
  }
  return {
    title: t("titleOne", { name: single.name }),
    description: t("descriptionOne", { project: single.project.name }),
    confirm: t("confirmOne"),
    forbidden: t("forbiddenOne"),
    failed: t("failedOne"),
  };
}

function useDeleteUsages(
  assets: readonly AssetSummary[],
  liveUsage: LiveAssetUsage | null,
) {
  const assetUsage = useAssetUsage(assets.map((asset) => asset._id));
  const usages = resolveUsages(assets, assetUsage.data, liveUsage);

  const retry = () => assetUsage.refetch();

  return { usages, isError: assetUsage.isError, retry };
}

function useDeleteFlow(
  onClose: () => void,
  onDeleted: ((summary: AssetDeletionSummary) => void) | null,
) {
  const t = useTranslations("assets.delete");
  const deleteAssets = useDeleteAssets();
  const [deleteKind, setDeleteKind] = useState<DeleteKind>("all");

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

  return { deleteAssets, deleteKind, deleteIds, handleOpenChange };
}

interface DeleteAssetsHeaderProps {
  readonly title: string;
  readonly description: string;
}

function DeleteAssetsHeader({ title, description }: DeleteAssetsHeaderProps) {
  return (
    <AlertDialogHeader>
      <AlertDialogTitle title={title} className="max-w-full truncate text-base">
        {title}
      </AlertDialogTitle>
      <AlertDialogDescription className="text-xs">
        {description}
      </AlertDialogDescription>
    </AlertDialogHeader>
  );
}

interface DeleteAssetsMessagesProps {
  readonly copy: DeleteCopy;
  readonly deleteAssets: DeleteFlow["deleteAssets"];
}

function DeleteAssetsMessages({
  copy,
  deleteAssets,
}: DeleteAssetsMessagesProps) {
  const summary =
    deleteAssets.data === undefined
      ? null
      : summarizeAssetDeletion(deleteAssets.data);
  const isForbidden =
    summary !== null && hasDeletionFailure(summary, "forbidden");
  const isFailed =
    deleteAssets.isError ||
    (summary !== null && hasDeletionFailure(summary, "server"));

  return (
    <>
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
    </>
  );
}

interface DeleteActionButtonProps {
  readonly variant: "outline" | "destructive";
  readonly disabled: boolean;
  readonly isLoading: boolean;
  readonly label: string;
  readonly onClick: () => void;
}

function DeleteActionButton({
  variant,
  disabled,
  isLoading,
  label,
  onClick,
}: DeleteActionButtonProps) {
  const t = useTranslations("assets.delete");
  return (
    <Button
      type="button"
      variant={variant}
      disabled={disabled}
      onClick={onClick}
    >
      {isLoading && (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {isLoading ? t("deleting") : label}
    </Button>
  );
}

interface DeleteAssetsFooterProps {
  readonly assetIds: readonly string[];
  readonly unusedIds: readonly string[];
  readonly confirmLabel: string;
  readonly isAllowed: boolean;
  readonly canDeleteUnused: boolean;
  readonly isPending: boolean;
  readonly deleteKind: DeleteFlow["deleteKind"];
  readonly onDelete: (kind: DeleteKind, ids: readonly string[]) => void;
}

function DeleteAssetsFooter({
  assetIds,
  unusedIds,
  confirmLabel,
  isAllowed,
  canDeleteUnused,
  isPending,
  deleteKind,
  onDelete,
}: DeleteAssetsFooterProps) {
  const t = useTranslations("assets.delete");
  const canConfirm = isAllowed && !isPending;

  const handleDeleteAll = () => onDelete("all", assetIds);
  const handleDeleteUnused = () => onDelete("unused", unusedIds);

  return (
    <AlertDialogFooter>
      <AlertDialogCancel disabled={isPending}>{t("cancel")}</AlertDialogCancel>
      {canDeleteUnused && (
        <DeleteActionButton
          variant="outline"
          disabled={!canConfirm}
          isLoading={isPending && deleteKind === "unused"}
          label={t("deleteUnused", { count: unusedIds.length })}
          onClick={handleDeleteUnused}
        />
      )}
      <DeleteActionButton
        variant="destructive"
        disabled={!canConfirm}
        isLoading={isPending && deleteKind === "all"}
        label={confirmLabel}
        onClick={handleDeleteAll}
      />
    </AlertDialogFooter>
  );
}

export function DeleteAssetsDialog({
  assets,
  liveUsage,
  canWrite,
  onClose,
  onDeleted,
}: DeleteAssetsDialogProps) {
  const copy = useDeleteCopy(assets);
  const usage = useDeleteUsages(assets, liveUsage);
  const flow = useDeleteFlow(onClose, onDeleted);

  const assetIds = assets.map((asset) => asset._id);
  const plan = resolveDeletePlan(canWrite, assets.length, usage.usages);
  const isOpen = assets.length > 0;

  return (
    <AlertDialog open={isOpen} onOpenChange={flow.handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <DeleteAssetsHeader title={copy.title} description={copy.description} />
        <DeleteAssetsUsage
          assetCount={assets.length}
          usages={usage.usages}
          currentProjectId={liveUsage === null ? null : liveUsage.projectId}
          isError={usage.isError}
          onRetry={usage.retry}
        />
        <DeleteAssetsMessages copy={copy} deleteAssets={flow.deleteAssets} />
        <DeleteAssetsFooter
          assetIds={assetIds}
          unusedIds={plan.unusedIds}
          confirmLabel={copy.confirm}
          isAllowed={plan.deleteState.kind === "allowed"}
          canDeleteUnused={plan.canDeleteUnused}
          isPending={flow.deleteAssets.isPending}
          deleteKind={flow.deleteKind}
          onDelete={flow.deleteIds}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
