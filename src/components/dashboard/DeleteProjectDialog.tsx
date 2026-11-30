import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import type { IProject } from "@/db/schemas/types";
import { useDeleteProject } from "@/hooks/useProjectMutations";
import { useTranslations } from "next-intl";

interface DeleteProjectDialogProps {
  readonly project: IProject | null;
  readonly onClose: () => void;
}

export function DeleteProjectDialog({
  project,
  onClose,
}: DeleteProjectDialogProps) {
  const t = useTranslations("dashboard.deleteProject");
  const deleteProject = useDeleteProject();

  const handleDismiss = () => {
    deleteProject.reset();
    onClose();
  };

  const handleDelete = () => {
    if (project === null) return;
    deleteProject.mutate(project._id, { onSuccess: onClose });
  };

  return (
    <ConfirmDeleteDialog
      isOpen={project !== null}
      title={project === null ? "" : t("title", { name: project.name })}
      description={t("description")}
      errorMessage={t("error")}
      cancelLabel={t("cancel")}
      submitLabel={deleteProject.isPending ? t("deleting") : t("submit")}
      isPending={deleteProject.isPending}
      isError={deleteProject.isError}
      onConfirm={handleDelete}
      onDismiss={handleDismiss}
    />
  );
}
