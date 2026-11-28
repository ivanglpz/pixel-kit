import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useCanvasInput } from "../input/useCanvasInput";
import { useNativeRenderer } from "./useNativeRenderer";

interface NativeStageProps {
  isPanDraggable: boolean;
}

export function NativeStage({ isPanDraggable }: NativeStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { status, retry } = useNativeRenderer(containerRef);

  useCanvasInput(containerRef, isPanDraggable);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="absolute inset-0 touch-none" />
      {status === "failed" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm">
          <p>The canvas stopped working several times in a row.</p>
          <Button onClick={retry}>Retry</Button>
        </div>
      )}
    </div>
  );
}
