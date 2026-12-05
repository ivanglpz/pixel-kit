import { LOGIN_PATH } from "@/config/trust";
import { ConnectInstructions, CopyField } from "@/features/account";
import { Button } from "@/components/ui/button";
import { mcpServerUrl, TOKEN_PLACEHOLDER } from "@/domain/access-tokens";
import { TUTORIALS_PATH } from "@/config/tutorials";
import { SITE_URL } from "@/config/seo";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

const NUMBERED_STEPS = ["url", "token", "clients", "check"] as const;
const SECTION_IDS = [...NUMBERED_STEPS, "tools", "troubleshooting"] as const;
type SectionId = (typeof SECTION_IDS)[number];

const TOKEN_STEPS = ["account", "settings", "tokens", "copy"] as const;

const CHECK_PROMPTS = ["list", "build"] as const;

const TOOL_GROUPS = [
  {
    key: "read",
    tools: [
      "list_organizations",
      "list_projects",
      "get_project",
      "get_page_tree",
      "get_nodes",
    ],
  },
  {
    key: "build",
    tools: [
      "create_project",
      "rename_project",
      "set_project_prompt",
      "delete_project",
      "create_page",
      "update_page",
      "delete_page",
      "apply_operations",
    ],
  },
  { key: "assets", tools: ["search_fonts", "search_icons", "list_assets"] },
  {
    key: "variables",
    tools: [
      "list_variables",
      "create_variable",
      "update_variable",
      "delete_variable",
    ],
  },
  { key: "check", tools: ["screenshot"] },
] as const;

const PROBLEMS = [
  "unauthorized",
  "notListed",
  "node",
  "forbidden",
  "rateLimited",
] as const;

const MCP_URL = mcpServerUrl(SITE_URL);
const AUTHORIZATION_HEADER = `Authorization: Bearer ${TOKEN_PLACEHOLDER}`;

interface GuideSectionProps {
  readonly id: SectionId;
  readonly title: string;
  readonly children: ReactNode;
}

function GuideSection({ id, title, children }: GuideSectionProps) {
  const stepIndex = NUMBERED_STEPS.findIndex((step) => step === id);
  const number = stepIndex === -1 ? null : stepIndex + 1;

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-20 border-t border-border pt-10"
    >
      <h2
        id={`${id}-title`}
        className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-foreground"
      >
        {number !== null && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-on-brand tabular-nums">
            {number}
          </span>
        )}
        {title}
      </h2>
      <div className="mt-4 flex flex-col gap-4 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

function TableOfContents() {
  const t = useTranslations("docs.mcp");

  return (
    <nav
      aria-labelledby="contents-title"
      className="rounded-2xl border border-border bg-muted/40 p-5"
    >
      <p
        id="contents-title"
        className="text-xs font-medium text-muted-foreground"
      >
        {t("contents")}
      </p>
      <ol className="mt-3 flex flex-col gap-2">
        {SECTION_IDS.map((id) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="rounded-sm text-sm text-foreground outline-none transition-colors hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {t(`${id}.title`)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function McpHeader() {
  const t = useTranslations("docs.mcp");
  const tTutorial = useTranslations("docs.tutorial");

  return (
    <header>
      <Link
        href={TUTORIALS_PATH}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {tTutorial("backToTutorials")}
      </Link>
      <p className="mt-8 text-sm font-medium text-brand">{t("eyebrow")}</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-4 text-lg text-pretty text-muted-foreground">
        {t("intro")}
      </p>
    </header>
  );
}

function UrlSection() {
  const t = useTranslations("docs.mcp");

  return (
    <GuideSection id="url" title={t("url.title")}>
      <p>{t("url.description")}</p>
      <CopyField
        id="mcp-url"
        label={t("url.label")}
        value={MCP_URL}
        copyLabel={t("url.copy")}
        copiedMessage={t("url.copied")}
        display="code"
        autoFocus={false}
        onCopy={null}
      />
      <p className="text-sm">
        {t("url.headerLabel")}
        <code className="ml-2 rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs break-all text-foreground">
          {AUTHORIZATION_HEADER}
        </code>
      </p>
    </GuideSection>
  );
}

function ToolsSection() {
  const t = useTranslations("docs.mcp");

  return (
    <GuideSection id="tools" title={t("tools.title")}>
      <ul className="flex flex-col gap-4">
        {TOOL_GROUPS.map((group) => (
          <li key={group.key}>
            <p className="text-sm font-medium text-foreground">
              {t(`tools.groups.${group.key}`)}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {group.tools.map((tool) => (
                <code
                  key={tool}
                  className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                >
                  {tool}
                </code>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}

function TroubleshootingSection() {
  const t = useTranslations("docs.mcp");

  return (
    <GuideSection id="troubleshooting" title={t("troubleshooting.title")}>
      <dl className="flex flex-col gap-3">
        {PROBLEMS.map((problem) => (
          <div
            key={problem}
            className="rounded-xl border border-border bg-card px-4 py-3"
          >
            <dt className="flex items-center gap-2 text-sm font-medium text-foreground">
              <AlertTriangle
                aria-hidden="true"
                className="size-4 shrink-0 text-brand"
              />
              {t(`troubleshooting.items.${problem}.problem`)}
            </dt>
            <dd className="mt-1 text-sm">
              {t(`troubleshooting.items.${problem}.fix`)}
            </dd>
          </div>
        ))}
      </dl>
    </GuideSection>
  );
}

function TokenSection() {
  const t = useTranslations("docs.mcp");

  return (
    <GuideSection id="token" title={t("token.title")}>
      <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-brand">
        {TOKEN_STEPS.map((step) => (
          <li key={step}>{t(`token.steps.${step}`)}</li>
        ))}
      </ol>
      <p className="text-sm">{t("token.note")}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href={LOGIN_PATH}>{t("token.login")}</Link>
        </Button>
      </div>
    </GuideSection>
  );
}

function ClientsSection() {
  const t = useTranslations("docs.mcp");

  return (
    <GuideSection id="clients" title={t("clients.title")}>
      <p>{t("clients.description", { placeholder: TOKEN_PLACEHOLDER })}</p>
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <ConnectInstructions token={null} origin={SITE_URL} surface="docs" />
      </div>
    </GuideSection>
  );
}

function CheckSection() {
  const t = useTranslations("docs.mcp");

  return (
    <GuideSection id="check" title={t("check.title")}>
      <p>{t("check.description")}</p>
      <ul className="flex flex-col gap-2">
        {CHECK_PROMPTS.map((prompt) => (
          <li
            key={prompt}
            className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground"
          >
            {t(`check.prompts.${prompt}`)}
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}

export function McpGuide() {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-14 sm:px-6 sm:py-20">
      <McpHeader />

      <TableOfContents />

      <UrlSection />

      <TokenSection />

      <ClientsSection />

      <CheckSection />

      <ToolsSection />

      <TroubleshootingSection />
    </article>
  );
}
