import { Loader2 } from "lucide-react";
import { PrivatePageHead } from "@/components/seo";
import { Button } from "@/components/ui/button";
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
import { EditorLayout } from "../sidebar/layout/EditorLayout";
import { Toolbar } from "../toolbar/Toolbar";
import { AgentEditBar } from "./AgentEditBar";
import { Autosave } from "./Autosave";
import { PageLoadOverlay } from "./PageLoadOverlay";
import { ProjectPageLoader } from "./ProjectPageLoader";
import { ThumbnailSync } from "./ThumbnailSync";
import { VariablesSync } from "./VariablesSync";
import { useTranslations } from "next-intl";

interface EditorLoadErrorProps {
  readonly onRetry: () => void;
}

interface EditorWorkspaceProps {
  readonly projectId: string | null;
  readonly canEdit: boolean;
}

function EditorLoadError({ onRetry }: EditorLoadErrorProps) {
  const t = useTranslations("editor.load");

  return (
    <div
      id="pixel-app"
      role="alert"
      className="flex h-full w-full flex-col items-center justify-center gap-3 bg-bg text-text"
    >
      <p className="text-sm">{t("error")}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {t("retry")}
      </Button>
    </div>
  );
}

function EditorLoading() {
  const t = useTranslations("editor.load");

  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="flex h-full w-full items-center justify-center"
    >
      <Loader2 className="size-5 animate-spin text-brand motion-reduce:animate-none" />
    </div>
  );
}

function EditorWorkspace({ projectId, canEdit }: EditorWorkspaceProps) {
  return (
    <ProjectPageLoader>
      <Autosave />
      <ThumbnailSync key={projectId} />
      <VariablesSync />
      <EditorLayout className="h-full">
        <LeftSidebar />
        <Toolbar />
        <main className="relative min-w-0 overflow-hidden">
          <NativeStage isPanDraggable={false} canEdit={canEdit} />
          <PageLoadOverlay />
          <AgentEditBar />
        </main>
        <RightSidebar />
      </EditorLayout>
      <VariablesDialog />
    </ProjectPageLoader>
  );
}

export function EditorView() {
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
    return <EditorLoadError onRetry={() => project.refetch()} />;
  }

  return (
    <div
      id="pixel-app"
      className="flex h-full w-full flex-col overflow-hidden bg-bg"
    >
      <PrivatePageHead title={pageTitle} />
      <EditorModeContext value={editorMode}>
        <ActiveCoreProvider projectId={projectId} fallback={<EditorLoading />}>
          <EditorWorkspace projectId={projectId} canEdit={canEdit} />
        </ActiveCoreProvider>
      </EditorModeContext>
    </div>
  );
}
