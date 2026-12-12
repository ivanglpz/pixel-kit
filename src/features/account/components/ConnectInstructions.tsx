import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { track } from "@/analytics/client";
import {
  buildConnectSnippets,
  CONNECT_CLIENTS,
  type McpCopySurface,
} from "@/domain/access-tokens";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { CopyField } from "./CopyField";
import { McpNextStep } from "./McpNextStep";
import { useTranslations } from "next-intl";

interface ConnectInstructionsProps {
  readonly token: string | null;
  readonly origin: string | null;
  readonly surface: McpCopySurface;
}

function readOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

type ConnectSnippet = ReturnType<typeof buildConnectSnippets>[number];

interface SnippetPanelProps {
  readonly snippet: ConnectSnippet;
  readonly surface: McpCopySurface;
}

function SnippetCopy({ snippet, surface }: SnippetPanelProps) {
  const t = useTranslations("settings.connect");
  const [hasCopied, setHasCopied] = useState(false);

  const handleCopy = () => {
    track("mcp_command_copied", { client: snippet.client, surface });
    setHasCopied(true);
  };

  return (
    <>
      <CopyField
        id={`connect-${snippet.client}`}
        label={t("setup", { client: snippet.label })}
        value={snippet.code}
        copyLabel={t(`copy.${snippet.codeKind}`)}
        copiedMessage={t(`copied.${snippet.codeKind}`)}
        display="code"
        autoFocus={false}
        onCopy={handleCopy}
      />
      {hasCopied && <McpNextStep />}
    </>
  );
}

function SnippetPanel({ snippet, surface }: SnippetPanelProps) {
  const t = useTranslations("settings.connect");
  return (
    <TabsContent value={snippet.client} className="flex flex-col gap-2">
      {snippet.installLink !== null && (
        <Button
          asChild
          variant="outline"
          size="sm"
          className="self-start text-xs"
        >
          <a href={snippet.installLink.href}>
            <ExternalLink aria-hidden="true" />
            {t("addTo", { client: snippet.label })}
          </a>
        </Button>
      )}
      <p className="text-xs text-subtle">
        {t(`instructions.${snippet.instruction.key}`, {
          path: snippet.instruction.path,
          alternative: snippet.instruction.isAlternative ? "yes" : "no",
        })}
      </p>
      <SnippetCopy snippet={snippet} surface={surface} />
    </TabsContent>
  );
}

export function ConnectInstructions({
  token,
  origin,
  surface,
}: ConnectInstructionsProps) {
  const t = useTranslations("settings.connect");
  const [windowOrigin] = useState(readOrigin);

  const snippets = buildConnectSnippets(origin ?? windowOrigin, token);

  return (
    <div className="flex flex-col gap-3">
      {token === null && (
        <p className="text-xs text-subtle">{t("needToken")}</p>
      )}
      <Tabs defaultValue={CONNECT_CLIENTS[0]} className="gap-3">
        <TabsList aria-label={t("tool")} className="h-auto flex-wrap px-0">
          {snippets.map((snippet) => (
            <TabsTrigger key={snippet.client} value={snippet.client}>
              {snippet.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {snippets.map((snippet) => (
          <SnippetPanel
            key={snippet.client}
            snippet={snippet}
            surface={surface}
          />
        ))}
      </Tabs>
    </div>
  );
}
