import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { selectCursorClass } from "../input/cursor";
import { useCanvasInput } from "../input/useCanvasInput";
import { TextEditor } from "./TextEditor";
import { useNativeRenderer } from "./useNativeRenderer";

const CURSOR_TOPICS = ["tool", "interaction"] as const;

interface NativeStageProps {
  isPanDraggable: boolean;
}

export function NativeStage({ isPanDraggable }: NativeStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { status, retry } = useNativeRenderer(containerRef, isPanDraggable);

  const cursorClass = useCoreSelector(CURSOR_TOPICS, selectCursorClass);

  useCanvasInput(containerRef, isPanDraggable);

  return (
    <div className={cn("relative h-full w-full overflow-hidden", cursorClass)}>
      <div ref={containerRef} className="absolute inset-0 touch-none" />
      <TextEditor />
      {status === "failed" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm">
          <p>The canvas stopped working several times in a row.</p>
          <Button onClick={retry}>Retry</Button>
        </div>
      )}
    </div>
  );
}
