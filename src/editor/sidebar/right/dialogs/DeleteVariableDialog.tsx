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
import { useVariableUsageCount } from "../../../bridge/useVariableUsage";
import type { Variable } from "../../../variables";

interface DeleteVariableDialogProps {
  readonly variable: Variable | null;
  readonly onClose: () => void;
  readonly onConfirm: (variableId: string) => void;
}

function describeUsage(count: number): string {
  if (count === 0) {
    return "No layers in this project use it. Layers in other projects keep their current look.";
  }
  const layers = count === 1 ? "1 layer" : `${count} layers`;
  return `${layers} in this project ${count === 1 ? "uses" : "use"} it. They keep their current look, but stop updating when the variable changes.`;
}

export function DeleteVariableDialog({
  variable,
  onClose,
  onConfirm,
}: DeleteVariableDialogProps) {
  const usage = useVariableUsageCount(variable === null ? null : variable.id);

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
            Delete &quot;{variable?.name}&quot;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {describeUsage(usage)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            onClick={() => {
              if (variable !== null) onConfirm(variable.id);
            }}
          >
            Delete variable
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
