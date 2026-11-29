import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";

interface AuthSubmitButtonProps {
  readonly label: string;
  readonly pendingLabel: string;
  readonly isPending: boolean;
  readonly isSuccess: boolean;
}

function resolveLabel({
  label,
  pendingLabel,
  isPending,
  isSuccess,
}: AuthSubmitButtonProps) {
  if (isSuccess) return "Redirecting…";
  return isPending ? pendingLabel : label;
}

export function AuthSubmitButton(props: AuthSubmitButtonProps) {
  const { isPending, isSuccess } = props;
  const isBusy = isPending || isSuccess;

  return (
    <Button
      type="submit"
      size="lg"
      disabled={isBusy}
      aria-busy={isBusy}
      className="h-10 w-full disabled:opacity-80"
    >
      {isPending && (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {isSuccess && <Check aria-hidden="true" />}
      {resolveLabel(props)}
    </Button>
  );
}
