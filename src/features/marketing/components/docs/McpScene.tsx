import { CopyField } from "@/components/settings/CopyField";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useScenePlayback } from "@/hooks/useScenePlayback";
import { cn } from "@/lib/utils";
import {
  buildConnectSnippets,
  type ConnectClient,
  type ConnectSnippet,
} from "@/utils/accessTokens";
import {
  buildScene,
  SCENE_CLIENTS,
  SCENE_EXAMPLE_TOKEN,
  sceneFrame,
  sceneLength,
  type SceneClient,
  type SceneFrame,
  type SceneLineKind,
  type SceneStep,
  type SceneTarget,
  type VisibleLine,
} from "@/utils/mcpScene";
import { SITE_URL } from "@/utils/seo";
import { Check, Copy, MousePointer2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface Point {
  readonly x: number;
  readonly y: number;
}

const ZOOM_SCALE = 1.3;
const TERMINAL_ZOOM: Point = { x: 4, y: 70 };

const TAB_LEFT = 4;
const TAB_STEP = 17;
const TAB_WIDTH = 16;

const LINE_STYLES: Readonly<Record<SceneLineKind, string>> = {
  command: "text-zinc-100 before:text-emerald-400 before:content-['$_']",
  file: "text-zinc-500",
  code: "text-amber-200",
  prompt: "text-sky-300 before:text-sky-500 before:content-['>_']",
  tool: "text-zinc-400 before:text-emerald-400 before:content-['●_']",
  reply: "text-zinc-100",
};

const EXAMPLE_SNIPPETS = buildConnectSnippets(SITE_URL, SCENE_EXAMPLE_TOKEN);
const COPY_SNIPPETS = buildConnectSnippets(SITE_URL, null);

interface SceneSnippets {
  readonly client: SceneClient;
  readonly example: ConnectSnippet;
  readonly real: ConnectSnippet;
}

function isSceneClient(client: ConnectClient): client is SceneClient {
  return SCENE_CLIENTS.some((sceneClient) => sceneClient === client);
}

const SCENE_SNIPPETS: readonly SceneSnippets[] = EXAMPLE_SNIPPETS.flatMap(
  (example) => {
    const { client } = example;
    const real =
      COPY_SNIPPETS.find((snippet) => snippet.client === client) ?? null;
    return isSceneClient(client) && real !== null
      ? [{ client, example, real }]
      : [];
  },
);

function targetPoint(target: SceneTarget, clientIndex: number): Point {
  switch (target) {
    case "start":
      return { x: 72, y: 96 };
    case "tab":
      return { x: TAB_LEFT + TAB_STEP * clientIndex + TAB_WIDTH / 2, y: 18 };
    case "copy":
      return { x: 91.5, y: 31 };
    case "terminal":
      return { x: 50, y: 70 };
  }
}

interface TerminalLineProps {
  readonly line: VisibleLine;
}

function zoomPoint(target: SceneTarget, clientIndex: number): Point {
  return target === "terminal"
    ? TERMINAL_ZOOM
    : targetPoint(target, clientIndex);
}

function TerminalLine({ line }: TerminalLineProps) {
  return (
    <p className={cn("break-all whitespace-pre-wrap", LINE_STYLES[line.kind])}>
      {line.text}
      {line.isTyping && (
        <span className="ml-px inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-zinc-100" />
      )}
    </p>
  );
}

interface StageProps {
  readonly clientIndex: number;
  readonly code: string;
  readonly frame: SceneFrame;
  readonly isAnimated: boolean;
}

function Stage({ clientIndex, code, frame, isAnimated }: StageProps) {
  const t = useTranslations("docs.clips.scene");

  const cursor = targetPoint(frame.cursor, clientIndex);
  const zoom = frame.zoom === null ? null : zoomPoint(frame.zoom, clientIndex);
  const selectedIndex = frame.isTabSelected ? clientIndex : 0;

  return (
    <div
      className={cn(
        "absolute inset-0 bg-card",
        isAnimated &&
          "transition-[transform,transform-origin] duration-700 ease-out",
      )}
      style={{
        transform: `scale(${zoom === null ? 1 : ZOOM_SCALE})`,
        transformOrigin: zoom === null ? "50% 50%" : `${zoom.x}% ${zoom.y}%`,
      }}
    >
      <p className="absolute top-[4%] left-[4%] text-[clamp(8px,1.8cqw,13px)] font-semibold text-foreground">
        {t("howToConnect")}
      </p>
      {SCENE_SNIPPETS.map(({ client, example }, index) => (
        <span
          key={client}
          className={cn(
            "absolute top-[13%] flex h-[10%] items-center justify-center rounded-md text-[clamp(7px,1.5cqw,12px)]",
            index === selectedIndex
              ? "bg-brand text-on-brand"
              : "bg-muted text-muted-foreground",
          )}
          style={{
            left: `${TAB_LEFT + TAB_STEP * index}%`,
            width: `${TAB_WIDTH}%`,
          }}
        >
          {example.label}
        </span>
      ))}
      <div className="absolute top-[26%] right-[4%] left-[4%] flex h-[10%] items-center gap-2 rounded-md border border-border bg-muted/50 pl-2">
        <code className="min-w-0 flex-1 truncate font-mono text-[clamp(6px,1.3cqw,11px)] text-muted-foreground">
          {code.split("\n").join(" ")}
        </code>
        <span
          className={cn(
            "flex aspect-square h-full items-center justify-center rounded-md border-l border-border",
            frame.isCopied ? "text-brand" : "text-muted-foreground",
          )}
        >
          {frame.isCopied ? (
            <Check className="size-[45%]" />
          ) : (
            <Copy className="size-[45%]" />
          )}
        </span>
      </div>
      <div className="absolute top-[42%] right-[4%] bottom-[5%] left-[4%] flex flex-col justify-end gap-[0.35em] overflow-hidden rounded-lg bg-zinc-950 p-[2.5%] font-mono text-[clamp(7px,1.45cqw,12px)] leading-snug">
        {frame.lines.length === 0 && (
          <p className="text-zinc-500">{t("waiting")}</p>
        )}
        {frame.lines.map((line) => (
          <TerminalLine key={line.id} line={line} />
        ))}
      </div>
      {isAnimated && !frame.isDone && (
        <span
          className="pointer-events-none absolute inset-0 transition-transform duration-[780ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translate(${cursor.x}%, ${cursor.y}%)` }}
        >
          {frame.isClicking && (
            <span
              key={frame.clickCount}
              className="absolute top-0 left-0 size-[clamp(18px,5cqw,40px)] -translate-1/2 animate-ping rounded-full bg-brand/50"
            />
          )}
          <MousePointer2
            className={cn(
              "absolute top-0 left-0 size-[clamp(14px,3cqw,24px)] -translate-x-[15%] -translate-y-[10%] fill-foreground text-background drop-shadow-md transition-transform",
              frame.isClicking && "scale-85",
            )}
          />
        </span>
      )}
    </div>
  );
}

interface ClientSceneProps {
  readonly snippets: SceneSnippets;
  readonly clientIndex: number;
  readonly steps: readonly SceneStep[];
}

function ClientScene({ snippets, clientIndex, steps }: ClientSceneProps) {
  const t = useTranslations("docs.clips.scene");
  const tConnect = useTranslations("settings.connect");
  const { containerRef, tick, isAnimated } = useScenePlayback(
    sceneLength(steps),
  );

  const { client, example, real } = snippets;
  const frame = sceneFrame(steps, tick);

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={containerRef}
        role="img"
        aria-label={t("label", { client: example.label })}
        className="rounded-3xl border border-border bg-muted p-[4%]"
      >
        <div
          aria-hidden="true"
          className="@container relative aspect-[16/10] overflow-hidden rounded-xl border border-border shadow-2xl"
        >
          <Stage
            clientIndex={clientIndex}
            code={example.code}
            frame={frame}
            isAnimated={isAnimated}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          {tConnect(`instructions.${real.instruction.key}`, {
            path: real.instruction.path,
            alternative: "no",
          })}
        </p>
        <CopyField
          id={`scene-${client}`}
          label={tConnect("setup", { client: real.label })}
          value={real.code}
          copyLabel={tConnect(`copy.${real.codeKind}`)}
          copiedMessage={tConnect(`copied.${real.codeKind}`)}
          display="code"
          autoFocus={false}
        />
      </div>
    </div>
  );
}

export function McpScene() {
  const t = useTranslations("docs.clips.scene");
  const tConnect = useTranslations("settings.connect");

  const copy = {
    prompt: t("prompt"),
    connected: t("connected"),
    reply: t("reply"),
  };

  return (
    <Tabs defaultValue={SCENE_CLIENTS[0]} className="gap-4">
      <TabsList aria-label={tConnect("tool")} className="h-auto flex-wrap px-0">
        {SCENE_SNIPPETS.map(({ client, real }) => (
          <TabsTrigger key={client} value={client}>
            {real.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {SCENE_SNIPPETS.map((snippets, index) => (
        <TabsContent key={snippets.client} value={snippets.client}>
          <ClientScene
            snippets={snippets}
            clientIndex={index}
            steps={buildScene(snippets.client, snippets.example.code, copy)}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
