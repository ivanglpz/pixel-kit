import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export function ProjectsErrorState({
  onRetry,
}: {
  readonly onRetry: () => void;
}) {
  const t = useTranslations("dashboard");
  return (
    <Alert
      variant="destructive"
      className="flex max-w-md items-center justify-between gap-3"
    >
      <span>{t("loadError")}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs text-text"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </Alert>
  );
}
