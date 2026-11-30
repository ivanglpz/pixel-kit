import { CardGridSkeleton } from "@/components/CardGridSkeleton";
import type { ProjectsViewMode } from "@/utils/projectList";
import { useTranslations } from "next-intl";

export function ProjectsLoadingState({
  view,
}: {
  readonly view: ProjectsViewMode;
}) {
  const t = useTranslations("dashboard");
  return <CardGridSkeleton view={view} label={t("loading")} />;
}
