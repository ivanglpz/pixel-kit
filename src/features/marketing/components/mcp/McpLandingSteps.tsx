import { track } from "@/analytics/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_URL } from "@/config/seo";
import { connectClientLabel, TOKEN_PLACEHOLDER } from "@/domain/access-tokens";
import {
  buildMcpLandingSetup,
  MCP_LANDING_AGENTS,
  toMcpLandingAgent,
  type McpLandingAgent,
} from "@/domain/mcp-landing";
import { CopyField } from "@/features/account";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { McpLandingCta } from "./McpLandingCta";

interface McpLandingStepsProps {
  readonly agent: McpLandingAgent;
  readonly onAgentChange: (agent: McpLandingAgent) => void;
}

interface StepProps {
  readonly index: number;
  readonly title: string;
  readonly children: ReactNode;
}

function agentLabel(agent: McpLandingAgent, otherLabel: string): string {
  return agent === "other" ? otherLabel : connectClientLabel(agent);
}

function Step({ index, title, children }: StepProps) {
  return (
    <li className="flex gap-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-on-brand tabular-nums">
        {index}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        {children}
      </div>
    </li>
  );
}

function ConfigStep({ agent }: { readonly agent: McpLandingAgent }) {
  const t = useTranslations("mcpLanding.steps.config");
  const tConnect = useTranslations("settings.connect");
  const setup = buildMcpLandingSetup(SITE_URL, agent);
  const label = agentLabel(agent, t("otherLabel"));

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {setup.instruction === null
          ? t("otherHint")
          : tConnect(`instructions.${setup.instruction.key}`, {
              path: setup.instruction.path,
              alternative: "no",
            })}
      </p>
      <CopyField
        id={`mcp-landing-${agent}`}
        label={tConnect("setup", { client: label })}
        value={setup.code}
        copyLabel={tConnect(`copy.${setup.codeKind}`)}
        copiedMessage={tConnect(`copied.${setup.codeKind}`)}
        display="code"
        autoFocus={false}
        onCopy={() => track("mcp_landing_config_copied", { agent })}
      />
      <p className="text-xs text-muted-foreground">
        {t("tokenHint", { placeholder: TOKEN_PLACEHOLDER })}
      </p>
    </>
  );
}

function AgentSteps({ agent }: { readonly agent: McpLandingAgent }) {
  const t = useTranslations("mcpLanding.steps");
  const label = agentLabel(agent, t("config.otherLabel"));

  return (
    <ol className="flex flex-col gap-8">
      <Step index={1} title={t("token.title")}>
        <p className="text-sm text-muted-foreground">
          {t("token.description")}
        </p>
        <div className="flex">
          <McpLandingCta
            location="step"
            agent={agent}
            label={t("token.cta")}
            size="default"
          />
        </div>
      </Step>
      <Step index={2} title={t("config.title", { agent: label })}>
        <ConfigStep agent={agent} />
      </Step>
      <Step index={3} title={t("ask.title")}>
        <p className="text-sm text-muted-foreground">
          {t("ask.description", { agent: label })}
        </p>
      </Step>
    </ol>
  );
}

function AgentTabs({ agent, onAgentChange }: McpLandingStepsProps) {
  const t = useTranslations("mcpLanding.steps");

  const handleValueChange = (value: string) => {
    const next = toMcpLandingAgent(value);
    if (next === null) return;
    onAgentChange(next);
    track("mcp_landing_agent_selected", { agent: next });
  };

  return (
    <Tabs
      value={agent}
      onValueChange={handleValueChange}
      className="mt-6 gap-8"
    >
      <TabsList aria-label={t("tabs")} className="h-auto flex-wrap px-0">
        {MCP_LANDING_AGENTS.map((item) => (
          <TabsTrigger key={item} value={item}>
            {agentLabel(item, t("config.otherLabel"))}
          </TabsTrigger>
        ))}
      </TabsList>
      {MCP_LANDING_AGENTS.map((item) => (
        <TabsContent key={item} value={item}>
          <AgentSteps agent={item} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function McpLandingSteps({
  agent,
  onAgentChange,
}: McpLandingStepsProps) {
  const t = useTranslations("mcpLanding.steps");

  return (
    <section
      id="steps"
      aria-labelledby="mcp-steps-title"
      className="mx-auto max-w-3xl scroll-mt-20 px-4 py-12 sm:px-6"
    >
      <h2
        id="mcp-steps-title"
        className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
      >
        {t("title")}
      </h2>
      <p className="mt-2 text-muted-foreground">{t("description")}</p>
      <AgentTabs agent={agent} onAgentChange={onAgentChange} />
    </section>
  );
}
