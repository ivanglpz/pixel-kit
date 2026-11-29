import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface AuthSubmitButtonProps {
  readonly label: string;
  readonly pendingLabel: string;
  readonly isPending: boolean;
  readonly isSuccess: boolean;
}

export function AuthSubmitButton({
  label,
  pendingLabel,
  isPending,
  isSuccess,
}: AuthSubmitButtonProps) {
  const t = useTranslations("auth");

  const isBusy = isPending || isSuccess;
  const idleLabel = isPending ? pendingLabel : label;
  const currentLabel = isSuccess ? t("redirecting") : idleLabel;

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
      {currentLabel}
    </Button>
  );
}
