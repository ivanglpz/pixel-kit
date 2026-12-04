import { cn } from "@/lib/utils";
import type { ScenePoint } from "@/features/marketing/utils/clip-scene";
import {
  findLayer,
  resolveFill,
  ROTATE_OFFSET,
  resolveRadius,
  selectionBounds,
  type ClipIcon,
  type ClipLayer,
  type EditorWorld,
  type SceneRect,
} from "@/features/marketing/utils/clip-world";
import {
  Bell,
  Camera,
  Cloud,
  Heart,
  HeartHandshake,
  HeartPulse,
  House,
  ImageIcon,
  Moon,
  Music,
  Smile,
  Star,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";

export const CLIP_ICON_COMPONENTS: Readonly<Record<ClipIcon, LucideIcon>> = {
  heart: Heart,
  "heart-pulse": HeartPulse,
  "heart-handshake": HeartHandshake,
  star: Star,
  smile: Smile,
  sun: Sun,
  moon: Moon,
  bell: Bell,
  camera: Camera,
  cloud: Cloud,
  house: House,
  music: Music,
};

const TEXT_SCALE = 0.4;

export const STEP_TRANSITION = "duration-120 ease-linear";

function settleClass(world: EditorWorld, property: string) {
  return cn(
    property,
    world.isSettling ? "duration-500 ease-out" : STEP_TRANSITION,
  );
}

export function rectStyle(rect: SceneRect): CSSProperties {
  return {
    left: `${rect.x}%`,
    top: `${rect.y}%`,
    width: `${rect.w}%`,
    height: `${rect.h}%`,
  };
}

export interface ClipWorldProps {
  readonly world: EditorWorld;
}

export function centeredAt(
  point: ScenePoint,
  width: number,
  height: number,
): CSSProperties {
  return rectStyle({
    x: point.x - width / 2,
    y: point.y - height / 2,
    w: width,
    h: height,
  });
}

interface LayerProps {
  readonly layer: ClipLayer;
  readonly world: EditorWorld;
}

function TextBody({
  layer,
  fill,
  isEditing,
}: {
  readonly layer: ClipLayer;
  readonly fill: string;
  readonly isEditing: boolean;
}) {
  return (
    <span
      className="flex size-full items-center font-semibold whitespace-nowrap"
      style={{ color: fill, fontSize: `${layer.h * TEXT_SCALE}cqw` }}
    >
      {layer.text}
      {isEditing && (
        <span className="ml-[0.05em] inline-block h-[1em] w-[0.06em] animate-pulse bg-brand" />
      )}
    </span>
  );
}

function LayerBody({ layer, world }: LayerProps) {
  const fill = resolveFill(world, layer);
  const isEditing =
    world.focus === "text" && world.selection.includes(layer.id);
  switch (layer.kind) {
    case "frame":
      return (
        <span
          className="block size-full shadow-sm"
          style={{
            backgroundColor: fill,
            borderRadius: `${resolveRadius(world, layer)}em`,
          }}
        />
      );
    case "text":
      return <TextBody layer={layer} fill={fill} isEditing={isEditing} />;
    case "image":
      return (
        <span
          className="flex size-full items-center justify-center rounded-[0.4em] text-white/90"
          style={{
            backgroundColor: fill,
          }}
        >
          <ImageIcon className="size-1/3" strokeWidth={1.5} />
        </span>
      );
    case "icon": {
      const Icon = CLIP_ICON_COMPONENTS[layer.icon];
      return <Icon className="size-full" style={{ color: fill }} />;
    }
    case "path":
      return null;
  }
}

function Layer({ layer, world }: LayerProps) {
  return (
    <span
      className={cn("absolute", settleClass(world, "transition-all"))}
      style={{
        ...rectStyle(layer),
        transform: `rotate(${layer.rotation}deg)`,
      }}
    >
      <LayerBody layer={layer} world={world} />
    </span>
  );
}

function Paths({ world }: ClipWorldProps) {
  const paths = world.layers.filter((layer) => layer.kind === "path");
  if (paths.length === 0) return null;
  return (
    <svg
      className="absolute inset-0 size-full overflow-visible"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {paths.map((layer) => (
        <polyline
          key={layer.id}
          points={layer.points
            .map((point) => `${point.x},${point.y}`)
            .join(" ")}
          fill="none"
          stroke={resolveFill(world, layer)}
          style={{ strokeWidth: "0.8cqw" }}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

const HANDLE =
  "absolute size-[0.55em] -translate-1/2 rounded-[0.1em] border border-brand bg-white";

function Selection({ world }: ClipWorldProps) {
  const bounds = selectionBounds(world);
  if (bounds === null || world.focus === "text") return null;
  const [selectedId] = world.selection;
  const single =
    world.selection.length === 1 && selectedId !== undefined
      ? findLayer(world, selectedId)
      : null;
  const rotation = single === null ? 0 : single.rotation;
  return (
    <span
      className={cn(
        "absolute border border-brand",
        settleClass(world, "transition-all"),
      )}
      style={{ ...rectStyle(bounds), transform: `rotate(${rotation}deg)` }}
    >
      <span className={cn(HANDLE, "top-0 left-0")} />
      <span className={cn(HANDLE, "top-0 left-full")} />
      <span className={cn(HANDLE, "top-full left-0")} />
      <span className={cn(HANDLE, "top-full left-full")} />
      {world.selection.length === 1 && (
        <span
          className="absolute left-1/2 size-[0.6em] -translate-1/2 rounded-full border border-brand bg-white"
          style={{ top: `${(-ROTATE_OFFSET / bounds.h) * 100}%` }}
        />
      )}
    </span>
  );
}

export function ClipLayers({ world }: ClipWorldProps) {
  return (
    <>
      {world.layers.map((layer) => (
        <Layer key={layer.id} layer={layer} world={world} />
      ))}
      <Paths world={world} />
    </>
  );
}

export function ClipCanvas({ world }: ClipWorldProps) {
  const { camera } = world;
  return (
    <div
      className="absolute inset-0 bg-muted"
      style={{ clipPath: "inset(8% 22% 0 21.5%)" }}
    >
      <div
        className={cn(
          "absolute inset-0 origin-[49.75%_54%]",
          settleClass(world, "transition-transform"),
        )}
        style={{
          transform: `translate(${camera.x}%, ${camera.y}%) scale(${camera.zoom})`,
        }}
      >
        <ClipLayers world={world} />
        <Selection world={world} />
        {world.marquee !== null && (
          <span
            className={cn(
              "absolute border border-brand bg-brand/10 transition-all",
              STEP_TRANSITION,
            )}
            style={rectStyle(world.marquee)}
          />
        )}
      </div>
    </div>
  );
}
