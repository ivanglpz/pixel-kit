import { DotGrid } from "@/components/canvas-art/DotGrid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CONNECT_CLIENTS,
  MCP_GUIDE_PATH,
  type ConnectClient,
} from "@/utils/accessTokens";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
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
import { useTranslations } from "next-intl";
import Link from "next/link";

interface Step {
  readonly key: "settings" | "token" | "install";
  readonly Icon: LucideIcon;
}

interface AgentAbility {
  readonly tool: string;
  readonly labelKey: "read" | "build" | "pick" | "check";
  readonly Icon: LucideIcon;
}

const STEPS: readonly Step[] = [
  { key: "settings", Icon: Settings },
  { key: "token", Icon: KeyRound },
  { key: "install", Icon: MousePointerClick },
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
  { tool: "get_page_tree", labelKey: "read", Icon: Layers },
  { tool: "apply_operations", labelKey: "build", Icon: PenTool },
  { tool: "search_fonts · search_icons", labelKey: "pick", Icon: Search },
  { tool: "screenshot", labelKey: "check", Icon: Camera },
];

function clientMonogram(label: string): string {
  return label
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);
}

function ConnectPanel() {
  const t = useTranslations("landing.mcp");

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
              {t("panelTitle")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("panelSubtitle")}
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
                  {oneClick ? t("oneClick") : t("copyConfig")}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <p className="text-xs font-medium text-muted-foreground">
          {t("abilitiesTitle")}
        </p>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {AGENT_ABILITIES.map(({ tool, labelKey, Icon }) => (
            <li key={tool} className="flex items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
                <Icon aria-hidden="true" className="size-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-foreground">
                  {t(`abilities.${labelKey}`)}
                </span>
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
  const t = useTranslations("landing.mcp");

  return (
    <section
      id="mcp"
      aria-labelledby="mcp-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
          <h2
            id="mcp-title"
            className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {t("title")}
          </h2>
          <p className="mt-4 max-w-lg text-lg text-pretty text-muted-foreground">
            {t("description")}
          </p>
          <ol className="mt-8 flex flex-col gap-5">
            {STEPS.map(({ key, Icon }, index) => (
              <motion.li
                key={key}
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
                  <p className="font-semibold text-foreground">
                    {t(`steps.${key}.title`)}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {t(`steps.${key}.description`)}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
          <div className="mt-8 flex flex-col items-start gap-3">
            <div className="flex flex-wrap gap-3 max-sm:w-full">
              <Button asChild size="lg" className="max-sm:w-full">
                <Link href="/signup">
                  {t("cta")}
                  <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="max-sm:w-full"
              >
                <Link href={MCP_GUIDE_PATH}>
                  <BookOpen />
                  {t("guide")}
                </Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("tokenNote")}</p>
          </div>
        </div>
        <ConnectPanel />
      </div>
    </section>
  );
}
