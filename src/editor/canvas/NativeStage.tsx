import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ANALYTICS_RECORDING_BLOCK_CLASS } from "@/utils/analytics";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { selectCursorClass } from "../input/cursor";
import { useCanvasInput } from "../input/useCanvasInput";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { TextEditor } from "./TextEditor";
import { useNativeRenderer } from "./useNativeRenderer";
import { useTranslations } from "next-intl";

const CURSOR_TOPICS = ["tool", "interaction"] as const;

interface NativeStageProps {
  readonly isPanDraggable: boolean;
  readonly canEdit: boolean;
}

export function NativeStage({ isPanDraggable, canEdit }: NativeStageProps) {
  const t = useTranslations("editor.canvas");
  const containerRef = useRef<HTMLDivElement>(null);

  const { status, retry } = useNativeRenderer(containerRef, isPanDraggable);

  const cursorClass = useCoreSelector(CURSOR_TOPICS, selectCursorClass);

  useCanvasInput(containerRef, isPanDraggable, canEdit);

  return (
    <div className={cn("relative h-full w-full overflow-hidden", cursorClass)}>
      <CanvasContextMenu isReadOnly={isPanDraggable} canEdit={canEdit}>
        <div
          ref={containerRef}
          className={cn(
            "absolute inset-0 touch-none",
            ANALYTICS_RECORDING_BLOCK_CLASS,
          )}
        />
      </CanvasContextMenu>
      <TextEditor />
      {status === "failed" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm">
          <p>{t("crashed")}</p>
          <Button onClick={retry}>{t("retry")}</Button>
        </div>
      )}
    </div>
  );
}
