import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface DeleteComponentDialogProps {
  readonly open: boolean;
  readonly name: string;
  readonly instances: number;
  readonly pages: number;
  readonly onOpenChange: (open: boolean) => void;
  readonly onConfirm: () => void;
}

export function DeleteComponentDialog({
  open,
  name,
  instances,
  pages,
  onOpenChange,
  onConfirm,
}: DeleteComponentDialogProps) {
  const t = useTranslations("editor.components");
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="truncate" title={name}>
            {t("deleteDialog.title", { name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("deleteDialog.description", {
              usage: t("usage", { instances, pages }),
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("deleteDialog.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            onClick={onConfirm}
          >
            {t("deleteDialog.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
