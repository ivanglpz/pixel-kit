import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { track } from "@/services/analytics";
import { ActiveCoreProvider } from "../bridge/ActiveCoreProvider";
import { NativeStage } from "../canvas/NativeStage";
import { GUEST_SESSION_ID } from "../constants/guest";
import { EditorModeContext, type EditorMode } from "../hooks/EditorModeContext";
import { useStopZoom } from "../hooks/useStopZoom";
import { LeftSidebar } from "../sidebar/left/LeftSidebar";
import { RightSidebar } from "../sidebar/right/RightSidebar";
import { Toolbar } from "../toolbar/Toolbar";
import type { OAuthProvider } from "@/utils/oauth";
import type { GateReason } from "../utils/accountGate";
import type { GuestRecord } from "../utils/guestRecord";
import { GuestAppBar } from "./GuestAppBar";
import { SignupGateDialog } from "./SignupGateDialog";
import { useGuestLocalSave } from "./useGuestLocalSave";
import { useGuestProject, type GuestStorageStatus } from "./useGuestProject";

function GuestLoading() {
  const t = useTranslations("editor.guest");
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

interface GuestWorkspaceProps {
  readonly record: GuestRecord;
  readonly storage: GuestStorageStatus;
}

function GuestWorkspace({ record, storage }: GuestWorkspaceProps) {
  const status = useGuestLocalSave(record, storage);

  return (
    <TooltipProvider>
      <GuestAppBar name={record.name} status={status} />
      <div className="relative grid min-h-0 w-full flex-1 grid-cols-[240px_40px_minmax(0,1fr)_256px] overflow-hidden bg-panel">
        <LeftSidebar />
        <Toolbar />
        <main className="relative min-w-0 overflow-hidden">
          <NativeStage isPanDraggable={false} canEdit />
        </main>
        <RightSidebar />
      </div>
    </TooltipProvider>
  );
}

interface GuestEditorViewProps {
  readonly oauthProviders: readonly OAuthProvider[];
}

export function GuestEditorView({ oauthProviders }: GuestEditorViewProps) {
  const t = useTranslations("editor.guest");
  const project = useGuestProject();
  const [gateReason, setGateReason] = useState<GateReason | null>(null);

  const mode: EditorMode = {
    kind: "guest",
    requestAccount: (reason) => {
      track("guest_gate_shown", { reason });
      setGateReason(reason);
    },
  };

  const handleCloseGate = () => setGateReason(null);

  useStopZoom();

  if (project.kind === "error") {
    return (
      <div
        id="pixel-app"
        role="alert"
        className="flex h-dvh w-full flex-col items-center justify-center gap-3 bg-bg text-text"
      >
        <p className="text-sm">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={project.retry}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  return (
    <div
      id="pixel-app"
      className="flex h-dvh w-full flex-col overflow-hidden bg-bg"
    >
      <EditorModeContext value={mode}>
        {project.kind === "ready" ? (
          <ActiveCoreProvider
            projectId={GUEST_SESSION_ID}
            fallback={<GuestLoading />}
          >
            <GuestWorkspace record={project.record} storage={project.storage} />
          </ActiveCoreProvider>
        ) : (
          <GuestLoading />
        )}
        <SignupGateDialog
          reason={gateReason}
          providers={oauthProviders}
          onClose={handleCloseGate}
        />
      </EditorModeContext>
    </div>
  );
}
