import { Loader2 } from "lucide-react";
import { useRouter } from "next/router";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { track } from "@/analytics/client";
import type { GuestEntry } from "@/domain/guest-entry";
import type { OAuthProvider } from "@/domain/oauth";
import { buildGuestProjectHref } from "@/config/routes";
import { reportError } from "@/utils/report-error";
import { ActiveCoreProvider } from "@/editor/bridge/ActiveCoreProvider";
import { NativeStage } from "@/editor/canvas/NativeStage";
import {
  EditorModeContext,
  type EditorMode,
} from "@/editor/hooks/EditorModeContext";
import { useStopZoom } from "@/editor/hooks/useStopZoom";
import { LeftSidebar } from "@/editor/sidebar/left/LeftSidebar";
import { RightSidebar } from "@/editor/sidebar/right/RightSidebar";
import { Toolbar } from "@/editor/toolbar/Toolbar";
import type { GateReason } from "@/editor/utils/accountGate";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";
import {
  guestSessionId,
  type GuestSource,
} from "@/editor/guest/utils/guest-source";
import { GuestAppBar, type GuestAppBarProps } from "./GuestAppBar";
import { GalleryEditInvite } from "./GalleryEditInvite";
import { GuestProjectsView } from "./GuestProjectsView";
import { AccountGateDialog } from "./AccountGateDialog";
import { useCreateGuestProject } from "@/editor/guest/hooks/useCreateGuestProject";
import { useGuestLocalSave } from "@/editor/guest/hooks/useGuestLocalSave";
import {
  useGuestProject,
  type GuestStorageStatus,
} from "@/editor/guest/hooks/useGuestProject";
import {
  useGuestProjects,
  type GuestProjectsState,
} from "@/editor/guest/hooks/useGuestProjects";
import { useGuestStart } from "@/editor/guest/hooks/useGuestStart";
import { useGuestTabs } from "@/editor/guest/hooks/useGuestTabs";
import { useAbandonedLogin } from "@/editor/guest/hooks/useAbandonedLogin";

type AppBarActions = Omit<GuestAppBarProps, "status">;

const TEMPLATE_SOURCE: GuestSource = { kind: "template" };

function GuestLoading() {
  const t = useTranslations("editor.guest");
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="flex h-full min-h-0 w-full flex-1 items-center justify-center"
    >
      <Loader2 className="size-5 animate-spin text-brand motion-reduce:animate-none" />
    </div>
  );
}

interface GuestWorkspaceProps {
  readonly projectId: string;
  readonly entry: GuestEntry;
  readonly storage: GuestStorageStatus;
  readonly appBar: AppBarActions;
}

function GuestWorkspace({
  projectId,
  entry,
  storage,
  appBar,
}: GuestWorkspaceProps) {
  const { status, hasEdited } = useGuestLocalSave(projectId, storage, entry);
  const [isInviteDismissed, setIsInviteDismissed] = useState(false);

  const showsInvite = entry === "gallery" && !hasEdited && !isInviteDismissed;

  return (
    <>
      <GuestAppBar {...appBar} status={status} />
      <div className="relative grid min-h-0 w-full flex-1 grid-cols-[240px_40px_minmax(0,1fr)_256px] overflow-hidden bg-panel">
        <LeftSidebar />
        <Toolbar />
        <main className="relative min-w-0 overflow-hidden">
          <NativeStage isPanDraggable={false} canEdit />
          {showsInvite && (
            <GalleryEditInvite onDismiss={() => setIsInviteDismissed(true)} />
          )}
        </main>
        <RightSidebar />
      </div>
    </>
  );
}

interface GuestBarProps {
  readonly appBar: AppBarActions;
}

function GuestLoadingBar({ appBar }: GuestBarProps) {
  return (
    <>
      <GuestAppBar {...appBar} status={null} />
      <GuestLoading />
    </>
  );
}

interface GuestLoadErrorProps extends GuestBarProps {
  readonly onRetry: () => void;
}

function GuestLoadError({ appBar, onRetry }: GuestLoadErrorProps) {
  const t = useTranslations("editor.guest");

  return (
    <>
      <GuestAppBar {...appBar} status={null} />
      <div
        role="alert"
        className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-3 text-text"
      >
        <p className="text-sm">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      </div>
    </>
  );
}

interface GuestProjectEditorProps {
  readonly projectId: string;
  readonly entry: GuestEntry;
  readonly projects: readonly GuestProjectSummary[] | null;
  readonly isCreating: boolean;
  readonly onNewProject: () => void;
  readonly onRename: (projectId: string, name: string) => void;
}

function GuestProjectEditor({
  projectId,
  entry,
  projects,
  isCreating,
  onNewProject,
  onRename,
}: GuestProjectEditorProps) {
  const project = useGuestProject(projectId);
  const { tabs, closeTab } = useGuestTabs(projectId, projects);

  const appBar: AppBarActions = {
    tabs,
    activeId: projectId,
    isCreating,
    onNewProject,
    onRename,
    onCloseTab: closeTab,
  };

  if (project.state.kind === "error") {
    return <GuestLoadError appBar={appBar} onRetry={project.retry} />;
  }

  if (project.state.kind === "loading") {
    return <GuestLoadingBar appBar={appBar} />;
  }

  return (
    <ActiveCoreProvider
      projectId={guestSessionId(projectId)}
      fallback={<GuestLoading />}
    >
      <GuestWorkspace
        key={projectId}
        projectId={projectId}
        entry={entry}
        storage={project.state.storage}
        appBar={appBar}
      />
    </ActiveCoreProvider>
  );
}

type CreateProject = ReturnType<typeof useCreateGuestProject>["createProject"];
type GuestProjectsApi = ReturnType<typeof useGuestProjects>;

function useGuestGate() {
  const [gateReason, setGateReason] = useState<GateReason | null>(null);
  const [isLoginUnfinished, setIsLoginUnfinished] = useState(false);

  const mode: EditorMode = {
    kind: "guest",
    requestAccount: (reason) => {
      track("guest_gate_shown", { reason });
      setGateReason(reason);
    },
  };

  const closeGate = () => {
    setGateReason(null);
    setIsLoginUnfinished(false);
  };

  const handleLoginAbandoned = (provider: OAuthProvider) => {
    track("guest_login_abandoned", { provider });
    setIsLoginUnfinished(true);
    setGateReason("save");
  };

  useAbandonedLogin(handleLoginAbandoned);

  return { mode, gateReason, isLoginUnfinished, closeGate };
}

function useNewGuestProject(createProject: CreateProject) {
  const router = useRouter();
  const t = useTranslations("editor.guest");

  return () => {
    createProject(TEMPLATE_SOURCE, "direct", new AbortController().signal)
      .then((projectId) => {
        if (projectId === null) return;
        void router.push(
          buildGuestProjectHref(projectId, "direct"),
          undefined,
          {
            shallow: true,
          },
        );
      })
      .catch((error: unknown) => {
        reportError("The guest project couldn't be created", error);
        toast.error(t("loadError"));
      });
  };
}

function useGuestListActions(
  rename: GuestProjectsApi["rename"],
  remove: GuestProjectsApi["remove"],
) {
  const handleRename = (projectId: string, name: string) => {
    void rename(projectId, name);
  };

  const handleDelete = async (projectId: string) => {
    const removed = await remove(projectId);
    return removed.kind !== "failed" && removed.kind !== "quota";
  };

  return { handleRename, handleDelete };
}

function readyProjects(
  state: GuestProjectsState,
): readonly GuestProjectSummary[] | null {
  return state.kind === "ready" ? state.projects : null;
}

function GuestRoutes() {
  const guestProjects = useGuestProjects();
  const { createProject, isCreating } = useCreateGuestProject();
  const { route, isStarting } = useGuestStart(
    guestProjects.state,
    createProject,
  );
  const handleNewProject = useNewGuestProject(createProject);
  const { handleRename, handleDelete } = useGuestListActions(
    guestProjects.rename,
    guestProjects.remove,
  );

  if (route === null || route.kind === "create" || isStarting) {
    return <GuestLoading />;
  }

  if (route.kind === "project") {
    return (
      <GuestProjectEditor
        projectId={route.projectId}
        entry={route.entry}
        projects={readyProjects(guestProjects.state)}
        isCreating={isCreating}
        onNewProject={handleNewProject}
        onRename={handleRename}
      />
    );
  }

  return (
    <GuestProjectsView
      state={guestProjects.state}
      isCreating={isCreating}
      onCreate={handleNewProject}
      onRename={handleRename}
      onDelete={handleDelete}
    />
  );
}

interface GuestEditorViewProps {
  readonly oauthProviders: readonly OAuthProvider[];
}

export function GuestEditorView({ oauthProviders }: GuestEditorViewProps) {
  const gate = useGuestGate();

  useStopZoom();

  return (
    <div
      id="pixel-app"
      className="flex h-dvh w-full flex-col overflow-hidden bg-bg"
    >
      <EditorModeContext value={gate.mode}>
        <GuestRoutes />
        <AccountGateDialog
          reason={gate.gateReason}
          providers={oauthProviders}
          isLoginUnfinished={gate.isLoginUnfinished}
          onClose={gate.closeGate}
        />
      </EditorModeContext>
    </div>
  );
}
