import { useState } from "react";
import { CoreProvider } from "../bridge/CoreProvider";
import { NativeStage } from "../canvas/NativeStage";
import type { DocumentState } from "../core/document";
import { createEditorCore } from "../core/session";
import type { ProjectSummary } from "../hooks/useProject";
import { PublicAutoFit } from "./PublicAutoFit";
import { PublicEmptyPage } from "./PublicEmptyPage";
import { PublicHeader } from "./PublicHeader";
import { PublicPageSwitcher } from "./PublicPageSwitcher";
import { PublicZoomControls } from "./PublicZoomControls";

interface PublicCanvasProps {
  readonly projectId: string;
  readonly summary: ProjectSummary;
  readonly doc: DocumentState;
}

export function PublicCanvas({ projectId, summary, doc }: PublicCanvasProps) {
  const [core] = useState(() => createEditorCore(doc));

  return (
    <CoreProvider core={core}>
      <PublicHeader projectId={projectId} summary={summary} isLoading={false}>
        <PublicPageSwitcher />
      </PublicHeader>
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <NativeStage isPanDraggable canEdit={false} />
        <PublicEmptyPage />
        <PublicZoomControls />
        <PublicAutoFit />
      </main>
    </CoreProvider>
  );
}
