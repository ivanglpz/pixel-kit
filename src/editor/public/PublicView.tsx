import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { PublicProjectIndex } from "@/domain/public-project";
import { Loader2 } from "lucide-react";
import { usePublicProjectIndex } from "@/editor/hooks/project/usePublicProject";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { useStopZoom } from "../hooks/useStopZoom";
import { PublicCanvas } from "./PublicCanvas";
import { PublicHeader } from "./PublicHeader";
import { useTranslations } from "next-intl";

type PublicProjectStatus = "ready" | "error" | "loading";

interface PublicProjectState {
  readonly hasData: boolean;
  readonly isError: boolean;
}

function resolvePublicProjectStatus({
  hasData,
  isError,
}: PublicProjectState): PublicProjectStatus {
  if (hasData) return "ready";
  if (isError) return "error";
  return "loading";
}

interface PublicViewProps {
  readonly initialIndex: PublicProjectIndex | null;
}

export function PublicView({ initialIndex }: PublicViewProps) {
  const t = useTranslations("editor.load");
  const projectId = useRouteProjectId();
  const project = usePublicProjectIndex(projectId, initialIndex);

  const status = resolvePublicProjectStatus({
    hasData: project.data !== undefined && projectId !== null,
    isError: project.isError,
  });

  useStopZoom();

  return (
    <div
      id="pixel-app"
      className="flex h-full w-full flex-col overflow-hidden bg-bg text-text"
    >
      <TooltipProvider>
        {status === "ready" &&
          project.data !== undefined &&
          projectId !== null && (
            <PublicCanvas
              key={project.data.id}
              projectId={projectId}
              index={project.data}
            />
          )}
        {status !== "ready" && (
          <PublicHeader
            projectId={projectId}
            summary={null}
            isLoading={status === "loading"}
          />
        )}
        {status === "error" && (
          <main
            role="alert"
            className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <p className="text-sm">{t("error")}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => project.refetch()}
            >
              {t("retry")}
            </Button>
          </main>
        )}
        {status === "loading" && (
          <main
            role="status"
            aria-label={t("loading")}
            className="flex min-h-0 flex-1 items-center justify-center"
          >
            <Loader2 className="size-5 animate-spin text-brand motion-reduce:animate-none" />
          </main>
        )}
      </TooltipProvider>
    </div>
  );
}
