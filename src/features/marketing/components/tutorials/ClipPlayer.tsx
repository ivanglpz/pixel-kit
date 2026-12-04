import {
  STEP_TRANSITION,
  type ClipWorldProps,
} from "@/features/marketing/components/tutorials/ClipCanvas";
import { ClipEditor } from "@/features/marketing/components/tutorials/ClipEditor";
import {
  ClipPublic,
  ClipSettings,
} from "@/features/marketing/components/tutorials/ClipScreens";
import { usePlatform } from "@/features/marketing/hooks/usePlatform";
import { useScenePlayback } from "@/features/marketing/hooks/useScenePlayback";
import { cn } from "@/lib/utils";
import {
  sceneFrame,
  sceneLength,
  type ClipFrame,
  type ClipScript,
  ZOOM_SCALE,
} from "@/features/marketing/utils/clip-scene";
import { clipScript } from "@/features/marketing/utils/clip-scripts";
import type { EditorWorld } from "@/features/marketing/utils/clip-world";
import {
  keyLabel,
  type ClipId,
  type Platform,
} from "@/features/marketing/utils/docs-clips";
import { MousePointer2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface KeysProps {
  readonly keys: readonly string[];
  readonly platform: Platform;
}

function KeysOverlay({ keys, platform }: KeysProps) {
  const t = useTranslations("docs.clips.inputs");

  return (
    <span className="absolute bottom-[5%] left-1/2 flex -translate-x-1/2 items-center gap-[0.4em] rounded-[0.7em] bg-zinc-900/90 p-[0.45em] text-[1.8em] text-white shadow-xl">
      {keys.map((key) => {
        const label = keyLabel(key, platform);
        return label.kind === "key" ? (
          <kbd
            key={key}
            className="min-w-[1.8em] rounded-[0.4em] bg-zinc-700 px-[0.5em] py-[0.15em] text-center font-sans font-medium shadow-[inset_0_-0.12em_0] shadow-zinc-950"
          >
            {label.text}
          </kbd>
        ) : (
          <span key={key} className="px-[0.3em] font-medium text-violet-300">
            {t(label.input)}
          </span>
        );
      })}
    </span>
  );
}

interface CursorProps {
  readonly frame: ClipFrame<EditorWorld>;
}

function Cursor({ frame }: CursorProps) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute inset-0 transition-transform",
        STEP_TRANSITION,
      )}
      style={{
        transform: `translate(${frame.cursor.x}%, ${frame.cursor.y}%)`,
      }}
    >
      {frame.ripple !== null && (
        <span
          className={cn(
            "absolute top-0 left-0 size-[4em] rounded-full border-[0.25em] border-brand bg-brand/20 transition-[transform,opacity]",
            STEP_TRANSITION,
          )}
          style={{
            transform: `translate(-50%, -50%) scale(${0.3 + frame.ripple * 0.9})`,
            opacity: 1 - frame.ripple,
          }}
        />
      )}
      <MousePointer2
        className={cn(
          "absolute top-0 left-0 size-[2.6em] -translate-x-[15%] -translate-y-[10%] fill-foreground text-background drop-shadow-md transition-transform duration-100",
          frame.isPressed && "scale-80",
        )}
      />
    </span>
  );
}

interface ClipStageProps {
  readonly frame: ClipFrame<EditorWorld>;
  readonly isAnimated: boolean;
  readonly platform: Platform;
}

function ClipScreen({ world }: ClipWorldProps) {
  switch (world.screen) {
    case "editor":
      return <ClipEditor world={world} />;
    case "settings":
      return <ClipSettings world={world} />;
    case "public":
      return <ClipPublic world={world} />;
  }
}

export function ClipStage({ frame, isAnimated, platform }: ClipStageProps) {
  const { zoom } = frame;
  return (
    <div className="rounded-2xl border border-border bg-muted p-[3.5%]">
      <div className="@container relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        <div className="absolute inset-0 text-[1.15cqw] leading-tight">
          <div
            className={cn(
              "absolute inset-0",
              isAnimated &&
                "transition-[transform,transform-origin] duration-700 ease-out",
            )}
            style={{
              transform: `scale(${zoom === null ? 1 : ZOOM_SCALE})`,
              transformOrigin:
                zoom === null ? "50% 50%" : `${zoom.x}% ${zoom.y}%`,
            }}
          >
            <ClipScreen world={frame.world} />
            {isAnimated && !frame.isDone && <Cursor frame={frame} />}
          </div>
          {frame.keys !== null && (
            <KeysOverlay keys={frame.keys} platform={platform} />
          )}
        </div>
      </div>
    </div>
  );
}

interface ScenePlayerProps {
  readonly script: ClipScript<EditorWorld>;
  readonly label: string;
  readonly platform: Platform;
}

function ScenePlayer({ script, label, platform }: ScenePlayerProps) {
  const { containerRef, tick, isAnimated } = useScenePlayback(
    sceneLength(script.steps),
  );

  const frame = sceneFrame(script, tick);

  return (
    <div ref={containerRef} role="img" aria-label={label}>
      <div aria-hidden="true">
        <ClipStage frame={frame} isAnimated={isAnimated} platform={platform} />
      </div>
    </div>
  );
}

interface ClipPlayerProps {
  readonly id: ClipId;
  readonly title: string;
}

export function ClipPlayer({ id, title }: ClipPlayerProps) {
  const t = useTranslations("docs.clips");
  const platform = usePlatform();

  return (
    <ScenePlayer
      script={clipScript(id, { text: t("stage.sampleText") })}
      label={t("animationLabel", { title })}
      platform={platform}
    />
  );
}
