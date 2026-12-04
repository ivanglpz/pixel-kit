import { track } from "@/analytics/client";
import { CopyField } from "@/features/account";
import { AgentLogo } from "./AgentLogo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useScenePlayback } from "@/features/marketing/hooks/useScenePlayback";
import { cn } from "@/lib/utils";
import {
  buildConnectSnippets,
  type ConnectClient,
  type ConnectSnippet,
} from "@/domain/access-tokens";
import {
  buildScene,
  SCENE_CLIENTS,
  SCENE_EXAMPLE_TOKEN,
  sceneFrame,
  sceneLength,
  type SceneClient,
  type SceneLineKind,
  type SceneStep,
  type VisibleLine,
} from "@/features/marketing/utils/mcp-scene";
import { SITE_URL } from "@/config/seo";
import { useTranslations } from "next-intl";

const TERMINAL_CARET =
  "ml-px inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-zinc-100";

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

interface TerminalLineProps {
  readonly line: VisibleLine;
}

function TerminalLine({ line }: TerminalLineProps) {
  return (
    <p className={cn("break-all whitespace-pre-wrap", LINE_STYLES[line.kind])}>
      {line.text}
      {line.isTyping && <span className={TERMINAL_CARET} />}
    </p>
  );
}

interface ClientSceneProps {
  readonly snippets: SceneSnippets;
  readonly steps: readonly SceneStep[];
}

interface SceneTerminalProps {
  readonly snippets: SceneSnippets;
  readonly lines: readonly VisibleLine[];
}

function SceneTerminal({ snippets, lines }: SceneTerminalProps) {
  const { client, example } = snippets;

  return (
    <>
      <div
        aria-hidden="true"
        className="flex h-9 items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-3"
      >
        <span className="flex w-12 shrink-0 gap-1.5">
          <span className="size-2.5 rounded-full bg-zinc-700" />
          <span className="size-2.5 rounded-full bg-zinc-700" />
          <span className="size-2.5 rounded-full bg-zinc-700" />
        </span>
        <span className="flex min-w-0 flex-1 items-center justify-center gap-1.5 text-xs font-medium text-zinc-300">
          <AgentLogo client={client} className="size-3.5 shrink-0" />
          <span className="truncate">{example.label}</span>
        </span>
        <span className="w-12 shrink-0" />
      </div>
      <div
        aria-hidden="true"
        className="flex h-72 flex-col p-4 font-mono text-[11px] leading-relaxed sm:text-xs"
      >
        <div className="flex max-h-full min-h-0 flex-col justify-end gap-1 overflow-hidden">
          {lines.map((line) => (
            <TerminalLine key={line.id} line={line} />
          ))}
          {lines.length === 0 && (
            <p className={LINE_STYLES.command}>
              <span className={TERMINAL_CARET} />
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function SceneCopy({ snippets }: { readonly snippets: SceneSnippets }) {
  const tConnect = useTranslations("settings.connect");
  const { client, real } = snippets;

  return (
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
        onCopy={() =>
          track("mcp_command_copied", {
            client: real.client,
            surface: "docs",
          })
        }
      />
    </div>
  );
}

function ClientScene({ snippets, steps }: ClientSceneProps) {
  const t = useTranslations("docs.clips.scene");
  const { containerRef, tick } = useScenePlayback(sceneLength(steps));
  const frame = sceneFrame(steps, tick);

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={containerRef}
        role="img"
        aria-label={t("label", { client: snippets.example.label })}
        className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-lg"
      >
        <SceneTerminal snippets={snippets} lines={frame.lines} />
      </div>
      <SceneCopy snippets={snippets} />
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
          <TabsTrigger
            key={client}
            value={client}
            className="gap-1.5 transition-none"
          >
            <AgentLogo client={client} className="size-3.5 shrink-0" />
            {real.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {SCENE_SNIPPETS.map((snippets) => (
        <TabsContent key={snippets.client} value={snippets.client}>
          <ClientScene
            snippets={snippets}
            steps={buildScene(snippets.client, snippets.example.code, copy)}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
