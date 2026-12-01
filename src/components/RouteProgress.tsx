import { useRouteChangePending } from "@/hooks/useRouteChangePending";
import { useTranslations } from "next-intl";

export function RouteProgress() {
  const t = useTranslations("common");
  const isPending = useRouteChangePending();

  if (!isPending) return null;

  return (
    <div
      role="progressbar"
      aria-label={t("navigating")}
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5"
    >
      <div className="h-full origin-left animate-route-progress bg-brand motion-reduce:animate-none" />
    </div>
  );
}
