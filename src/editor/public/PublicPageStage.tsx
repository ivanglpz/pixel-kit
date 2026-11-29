import { useState } from "react";
import { CoreProvider } from "../bridge/CoreProvider";
import { NativeStage } from "../canvas/NativeStage";
import type { DocumentState } from "../core/document";
import { createEditorCore } from "../core/session";
import { PublicAutoFit } from "./PublicAutoFit";
import { PublicEmptyPage } from "./PublicEmptyPage";
import { PublicZoomControls } from "./PublicZoomControls";

interface PublicPageStageProps {
  readonly doc: DocumentState;
}

export function PublicPageStage({ doc }: PublicPageStageProps) {
  const [core] = useState(() => createEditorCore(doc));

  return (
    <CoreProvider core={core}>
      <NativeStage isPanDraggable canEdit={false} />
      <PublicEmptyPage />
      <PublicZoomControls />
      <PublicAutoFit />
    </CoreProvider>
  );
}
