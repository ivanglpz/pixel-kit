import { useState } from "react";
import { CoreProvider } from "../bridge/CoreProvider";
import { NativeStage } from "../canvas/NativeStage";
import type { DocumentState } from "../core/document";
import { createEditorCore } from "../core/session";

interface PublicCanvasProps {
  doc: DocumentState;
}

export function PublicCanvas({ doc }: PublicCanvasProps) {
  const [core] = useState(() => createEditorCore(doc));

  return (
    <CoreProvider core={core}>
      <NativeStage isPanDraggable />
    </CoreProvider>
  );
}
