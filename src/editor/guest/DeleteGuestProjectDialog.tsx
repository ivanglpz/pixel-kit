import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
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
import type { GuestProjectSummary } from "../utils/guestProjects";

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

  const isDeleting = status === "deleting";

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || isDeleting) return;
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
        {status === "failed" && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t("error")}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>
            {t("cancel")}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {t("submit")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
