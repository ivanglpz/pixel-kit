import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useNativeRenderer } from "./useNativeRenderer";

interface NativeStageProps {
  isPanDraggable?: boolean;
}

export function NativeStage({ isPanDraggable = false }: NativeStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { status, retry } = useNativeRenderer(containerRef, isPanDraggable);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="absolute inset-0" />
      {status === "unsupported" && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm">
          This browser can&apos;t draw the editor canvas yet. Try a recent
          version of Chrome, Edge or Firefox.
        </div>
      )}
      {status === "failed" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm">
          <p>The canvas stopped working several times in a row.</p>
          <Button onClick={retry}>Retry</Button>
        </div>
      )}
    </div>
  );
}
