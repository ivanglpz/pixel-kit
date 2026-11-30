import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useProjectPageLoad } from "@/editor/hooks/project/project-page-load-context";

export function PageLoadOverlay() {
  const t = useTranslations("editor.load");
  const load = useProjectPageLoad();

  if (load.status === "ready") return null;
  if (load.status === "error") {
    return (
      <div
        role="alert"
        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-bg text-text"
      >
        <p className="text-sm">{t("pageError")}</p>
        <Button variant="outline" size="sm" onClick={load.retry}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  return (
    <div
      role="status"
      aria-label={t("pageLoading")}
      className="absolute inset-0 z-10 flex items-center justify-center bg-bg"
    >
      <Loader2 className="size-5 animate-spin text-brand motion-reduce:animate-none" />
    </div>
  );
}
