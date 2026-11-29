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
import { useHasPendingPages } from "../../../bridge/useHasPendingPages";
import { useVariableUsageCount } from "../../../bridge/useVariableUsage";
import type { Variable } from "../../../variables";
import { useTranslations } from "next-intl";

interface DeleteVariableDialogProps {
  readonly variable: Variable | null;
  readonly onClose: () => void;
  readonly onConfirm: (variableId: string) => void;
}

export function DeleteVariableDialog({
  variable,
  onClose,
  onConfirm,
}: DeleteVariableDialogProps) {
  const t = useTranslations("editor.variables.delete");
  const usage = useVariableUsageCount(variable === null ? null : variable.id);
  const hasPendingPages = useHasPendingPages();

  return (
    <AlertDialog
      open={variable !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">
            {t("title", { name: variable === null ? "" : variable.name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {hasPendingPages ? t("pagesLoading") : t("usage", { count: usage })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            disabled={hasPendingPages}
            onClick={() => {
              if (variable !== null) onConfirm(variable.id);
            }}
          >
            {t("confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
