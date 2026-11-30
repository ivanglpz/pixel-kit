import { Loader2 } from "lucide-react";
import { PrivatePageHead } from "@/components/seo";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ActiveCoreProvider } from "../bridge/ActiveCoreProvider";
import { EditorModeContext, type EditorMode } from "../hooks/EditorModeContext";
import { NativeStage } from "../canvas/NativeStage";
import { useCanEditProject } from "@/editor/hooks/project/useCanEditProject";
import { useProjectSession } from "@/editor/hooks/project/useProjectSession";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { useStopZoom } from "../hooks/useStopZoom";
import { RightSidebar } from "../sidebar/right/RightSidebar";
import { LeftSidebar } from "../sidebar/left/LeftSidebar";
import { VariablesDialog } from "../sidebar/right/dialogs/VariablesDialog";
import { Toolbar } from "../toolbar/Toolbar";
import { Autosave } from "./Autosave";
import { PageLoadOverlay } from "./PageLoadOverlay";
import { ProjectPageLoader } from "./ProjectPageLoader";
import { ThumbnailSync } from "./ThumbnailSync";
import { VariablesSync } from "./VariablesSync";
import { useTranslations } from "next-intl";

export function EditorView() {
  const t = useTranslations("editor.load");
  const tSeo = useTranslations("seo.editor");
  const projectId = useRouteProjectId();
  const project = useProjectSession(projectId);
  const canEdit = useCanEditProject(projectId);
  const projectName = project.data?.summary.name ?? null;
  const pageTitle =
    projectName === null || projectName.trim() === ""
      ? tSeo("fallbackTitle")
      : tSeo("title", { name: projectName });
  const editorMode: EditorMode | null =
    projectId === null ? null : { kind: "cloud", projectId };

  useStopZoom();

  if (project.isError) {
    return (
      <div
        id="pixel-app"
        role="alert"
        className="flex h-full w-full flex-col items-center justify-center gap-3 bg-bg text-text"
      >
        <p className="text-sm">{t("error")}</p>
        <Button variant="outline" size="sm" onClick={() => project.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  return (
    <div
      id="pixel-app"
      className="flex h-full w-full flex-col overflow-hidden bg-bg"
    >
      <PrivatePageHead title={pageTitle} />
      <EditorModeContext value={editorMode}>
        <ActiveCoreProvider
          projectId={projectId}
          fallback={
            <div
              role="status"
              aria-label={t("loading")}
              className="flex h-full w-full items-center justify-center"
            >
              <Loader2 className="size-5 animate-spin text-brand motion-reduce:animate-none" />
            </div>
          }
        >
          <ProjectPageLoader>
            <Autosave />
            <ThumbnailSync key={projectId} />
            <VariablesSync />
            <TooltipProvider>
              <div className="relative grid h-full w-full grid-cols-[240px_40px_minmax(0,1fr)_256px] overflow-hidden bg-panel">
                <LeftSidebar />
                <Toolbar />
                <main className="relative min-w-0 overflow-hidden">
                  <NativeStage isPanDraggable={false} canEdit={canEdit} />
                  <PageLoadOverlay />
                </main>
                <RightSidebar />
              </div>
              <VariablesDialog />
            </TooltipProvider>
          </ProjectPageLoader>
        </ActiveCoreProvider>
      </EditorModeContext>
    </div>
  );
}
