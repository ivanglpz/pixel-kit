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
import type { IProject } from "@/db/schemas/types";
import { useDeleteProject } from "@/hooks/useProjectMutations";
import { Loader2 } from "lucide-react";

interface DeleteProjectDialogProps {
  readonly project: IProject | null;
  readonly onClose: () => void;
}

export function DeleteProjectDialog({
  project,
  onClose,
}: DeleteProjectDialogProps) {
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
            Delete &quot;{project?.name ?? ""}&quot;?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            This permanently deletes the project, its pages and its files. This
            can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteProject.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            We couldn&apos;t delete this project. Try again.
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteProject.isPending}>
            Cancel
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
            {deleteProject.isPending ? "Deleting..." : "Delete project"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
