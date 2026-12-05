import { track } from "@/analytics/client";
import { Button } from "@/components/ui/button";
import {
  MCP_LANDING_PROMPTS,
  type McpLandingAgent,
  type McpLandingPrompt,
} from "@/domain/mcp-landing";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";

interface PromptCardProps {
  readonly prompt: McpLandingPrompt;
  readonly agent: McpLandingAgent;
}

function PromptCard({ prompt, agent }: PromptCardProps) {
  const t = useTranslations("mcpLanding.prompts");
  const { isCopied, copyThen } = useCopyToClipboard();
  const text = t(`items.${prompt}.text`);

  const handleCopy = () =>
    copyThen(text, t("copied"), () =>
      track("mcp_landing_prompt_copied", { prompt, agent }),
    );

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <h3 className="font-semibold text-foreground">
        {t(`items.${prompt}.title`)}
      </h3>
      <p className="flex-1 text-sm text-pretty text-muted-foreground">{text}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={handleCopy}
      >
        {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {isCopied ? t("copied") : t("copy")}
      </Button>
    </li>
  );
}

export function McpLandingPrompts({
  agent,
}: {
  readonly agent: McpLandingAgent;
}) {
  const t = useTranslations("mcpLanding.prompts");

  return (
    <section
      id="prompts"
      aria-labelledby="mcp-prompts-title"
      className="mx-auto max-w-5xl scroll-mt-20 px-4 py-12 sm:px-6"
    >
      <h2
        id="mcp-prompts-title"
        className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
      >
        {t("title")}
      </h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">{t("description")}</p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MCP_LANDING_PROMPTS.map((prompt) => (
          <PromptCard key={prompt} prompt={prompt} agent={agent} />
        ))}
      </ul>
    </section>
  );
}
