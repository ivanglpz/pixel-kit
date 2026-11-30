import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { IProject } from "@/db/ports/records";
import { useDeleteProject } from "@/hooks/useProjectMutations";
import { Loader2 } from "lucide-react";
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

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || deleteProject.isPending) return;
    deleteProject.reset();
    onClose();
  };

  const handleDelete = () => {
    if (project === null) return;
    deleteProject.mutate(project._id, { onSuccess: onClose });
  };

  return (
    <AlertDialog open={project !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">
            {project !== null && t("title", { name: project.name })}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {t("description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteProject.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t("error")}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteProject.isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteProject.isPending}
            onClick={handleDelete}
          >
            {deleteProject.isPending && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {deleteProject.isPending ? t("deleting") : t("submit")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
