import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";

type DeleteStatus = "idle" | "deleting" | "failed";

interface DeleteGuestProjectDialogProps {
  readonly project: GuestProjectSummary | null;
  readonly onDelete: (projectId: string) => Promise<boolean>;
  readonly onClose: () => void;
}

export function DeleteGuestProjectDialog({
  project,
  onDelete,
  onClose,
}: DeleteGuestProjectDialogProps) {
  const t = useTranslations("editor.guest.deleteProject");
  const [status, setStatus] = useState<DeleteStatus>("idle");

  const handleDismiss = () => {
    setStatus("idle");
    onClose();
  };

  const handleDelete = async () => {
    if (project === null) return;
    setStatus("deleting");
    const deleted = await onDelete(project.id);
    setStatus(deleted ? "idle" : "failed");
    if (deleted) onClose();
  };

  return (
    <ConfirmDeleteDialog
      isOpen={project !== null}
      title={project === null ? "" : t("title", { name: project.name })}
      description={t("description")}
      errorMessage={t("error")}
      cancelLabel={t("cancel")}
      submitLabel={t("submit")}
      isPending={status === "deleting"}
      isError={status === "failed"}
      onConfirm={handleDelete}
      onDismiss={handleDismiss}
    />
  );
}
