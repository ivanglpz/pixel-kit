import {
  useContext,
  useEffect,
  useState,
  type ContextType,
  type RefObject,
} from "react";
import { CoreContext } from "../bridge/CoreContext";
import {
  createRendererClient,
  type RendererCrashReason,
} from "../renderer/client";
import { connectCore } from "../renderer/connect-core";
import type { RendererSize } from "../renderer/protocol";
import { publishRenderer } from "./activeRenderer";
import { watchPixelRatio } from "./pixel-ratio";

export type NativeRendererStatus = "ready" | "failed";

interface RendererHealth {
  readonly attempt: number;
  readonly isWorkerAllowed: boolean;
  readonly crashTimes: readonly number[];
}

const CANVAS_CLASS = "absolute inset-0 block h-full w-full";
const MAX_CRASHES = 3;
const CRASH_WINDOW_MS = 60_000;
const INITIAL_HEALTH: RendererHealth = {
  attempt: 0,
  isWorkerAllowed: true,
  crashTimes: [],
};

function createLayer(isInteractive: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute(
    "class",
    isInteractive ? CANVAS_CLASS : `${CANVAS_CLASS} pointer-events-none`,
  );
  return canvas;
}

function readSize(width: number, height: number): RendererSize {
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
    dpr: window.devicePixelRatio || 1,
  };
}

function registerCrash(
  health: RendererHealth,
  reason: RendererCrashReason,
  now: number,
): RendererHealth {
  if (reason === "worker-unavailable") {
    return { ...health, attempt: health.attempt + 1, isWorkerAllowed: false };
  }
  return {
    ...health,
    attempt: health.attempt + 1,
    crashTimes: [
      ...health.crashTimes.filter((time) => now - time < CRASH_WINDOW_MS),
      now,
    ],
  };
}

function resolveStatus(health: RendererHealth): NativeRendererStatus {
  if (health.crashTimes.length >= MAX_CRASHES) return "failed";
  return "ready";
}

type ActiveCore = NonNullable<ContextType<typeof CoreContext>>;

function mountRenderer(
  container: HTMLDivElement,
  core: ActiveCore,
  isWorkerAllowed: boolean,
  isReadOnly: boolean,
  onCrash: (reason: RendererCrashReason) => void,
): () => void {
  const content = createLayer(false);
  const overlay = createLayer(true);
  container.append(content, overlay);

  const client = createRendererClient(
    content,
    overlay,
    readSize(container.clientWidth, container.clientHeight),
    isWorkerAllowed,
    onCrash,
  );

  const stopCore = connectCore(core, client, isReadOnly);
  const unpublishRenderer = publishRenderer(core, client);

  const resizeToContainer = () =>
    client.resize(readSize(container.clientWidth, container.clientHeight));

  const observer = new ResizeObserver(resizeToContainer);
  observer.observe(container);
  const stopWatchingPixelRatio = watchPixelRatio(resizeToContainer);

  return () => {
    stopWatchingPixelRatio();
    observer.disconnect();
    stopCore();
    unpublishRenderer();
    client.dispose();
    content.remove();
    overlay.remove();
  };
}

export function useNativeRenderer(
  containerRef: RefObject<HTMLDivElement | null>,
  isReadOnly: boolean,
) {
  const core = useContext(CoreContext);

  const [health, setHealth] = useState(INITIAL_HEALTH);

  const status = resolveStatus(health);

  const retry = () =>
    setHealth((previous) => ({
      ...previous,
      attempt: previous.attempt + 1,
      crashTimes: [],
    }));

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || core === null || status !== "ready") return;

    return mountRenderer(
      container,
      core,
      health.isWorkerAllowed,
      isReadOnly,
      (reason) =>
        setHealth((previous) => registerCrash(previous, reason, Date.now())),
    );
  }, [
    containerRef,
    core,
    isReadOnly,
    status,
    health.attempt,
    health.isWorkerAllowed,
  ]);

  return { status, retry };
}
