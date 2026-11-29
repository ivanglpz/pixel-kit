import { DotGrid } from "@/components/canvas-art/DotGrid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CONNECT_CLIENTS, type ConnectClient } from "@/utils/accessTokens";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  Copy,
  KeyRound,
  Layers,
  MousePointerClick,
  PenTool,
  Search,
  Settings,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

interface Step {
  readonly title: string;
  readonly description: string;
  readonly Icon: LucideIcon;
}

interface AgentAbility {
  readonly tool: string;
  readonly label: string;
  readonly Icon: LucideIcon;
}

const COPY = {
  eyebrow: "MCP server",
  title: "Connect your AI in a minute.",
  description:
    "Pixel Kit ships an MCP server. Create an access token, plug it into the coding agent you already use and ask it to design: it reads your pages, builds layers on the canvas and checks its own work.",
  cta: "Connect your AI",
  panelTitle: "Connect an AI client",
  panelSubtitle: "Settings · Integrations · Access tokens",
  oneClick: "1-click install",
  copyConfig: "Copy config",
  abilitiesTitle: "What the agent can do",
  tokenNote: "Tokens belong to your account and can be revoked anytime.",
} as const;

const STEPS: readonly Step[] = [
  {
    title: "Open Settings",
    description: "Go to Integrations → Access tokens.",
    Icon: Settings,
  },
  {
    title: "Create a token",
    description: "Name it after the tool that will use it, like “Cursor”.",
    Icon: KeyRound,
  },
  {
    title: "Install in one click",
    description:
      "Add it to Cursor or VS Code with one click, or copy the ready-made config for any other client.",
    Icon: MousePointerClick,
  },
];

const CLIENT_LABELS = {
  "claude-code": "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  vscode: "VS Code",
  windsurf: "Windsurf",
  "claude-desktop": "Claude Desktop",
  "gemini-cli": "Gemini CLI",
} as const satisfies Record<ConnectClient, string>;

const ONE_CLICK_CLIENTS: ReadonlySet<ConnectClient> = new Set([
  "cursor",
  "vscode",
]);

const AGENT_ABILITIES: readonly AgentAbility[] = [
  { tool: "get_page_tree", label: "Read pages and layers", Icon: Layers },
  { tool: "apply_operations", label: "Build on the canvas", Icon: PenTool },
  {
    tool: "search_fonts · search_icons",
    label: "Pick fonts and icons",
    Icon: Search,
  },
  { tool: "screenshot", label: "Check its own work", Icon: Camera },
];

function clientMonogram(label: string): string {
  return label
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);
}

function ConnectPanel() {
  return (
    <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-muted/40 p-4 sm:p-6">
      <DotGrid className="-z-10" />
      <div className="absolute -top-16 -right-16 -z-10 size-72 rounded-full bg-brand-soft blur-3xl" />
      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
            <KeyRound aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {COPY.panelTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {COPY.panelSubtitle}
            </p>
          </div>
        </div>
        <ul className="flex flex-col p-2">
          {CONNECT_CLIENTS.map((client) => {
            const label = CLIENT_LABELS[client];
            const oneClick = ONE_CLICK_CLIENTS.has(client);
            return (
              <li
                key={client}
                className="flex items-center gap-3 rounded-lg px-2 py-2"
              >
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-2xs font-semibold text-muted-foreground"
                >
                  {clientMonogram(label)}
                </span>
                <span className="flex-1 truncate text-sm text-foreground">
                  {label}
                </span>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-2xs font-medium",
                    oneClick
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground",
                  )}
                >
                  {oneClick ? (
                    <MousePointerClick aria-hidden="true" className="size-3" />
                  ) : (
                    <Copy aria-hidden="true" className="size-3" />
                  )}
                  {oneClick ? COPY.oneClick : COPY.copyConfig}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <p className="text-xs font-medium text-muted-foreground">
          {COPY.abilitiesTitle}
        </p>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {AGENT_ABILITIES.map(({ tool, label, Icon }) => (
            <li key={tool} className="flex items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
                <Icon aria-hidden="true" className="size-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-foreground">{label}</span>
                <code className="block truncate font-mono text-2xs text-muted-foreground">
                  {tool}
                </code>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function HomeMcp() {
  return (
    <section
      id="mcp"
      aria-labelledby="mcp-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-sm font-medium text-brand">{COPY.eyebrow}</p>
          <h2
            id="mcp-title"
            className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {COPY.title}
          </h2>
          <p className="mt-4 max-w-lg text-lg text-pretty text-muted-foreground">
            {COPY.description}
          </p>
          <ol className="mt-8 flex flex-col gap-5">
            {STEPS.map(({ title, description, Icon }, index) => (
              <motion.li
                key={title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
                className="flex items-start gap-4"
              >
                <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-brand">
                  <Icon aria-hidden="true" className="size-4.5" />
                  <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-brand text-2xs font-semibold text-on-brand tabular-nums">
                    {index + 1}
                  </span>
                </span>
                <div>
                  <p className="font-semibold text-foreground">{title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {description}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
          <div className="mt-8 flex flex-col items-start gap-3">
            <Button asChild size="lg" className="max-sm:w-full">
              <Link href="/signup">
                {COPY.cta}
                <ArrowRight />
              </Link>
            </Button>
            <p className="text-xs text-muted-foreground">{COPY.tokenNote}</p>
          </div>
        </div>
        <ConnectPanel />
      </div>
    </section>
  );
}
