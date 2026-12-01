import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { track } from "@/analytics/client";
import {
  buildConnectSnippet,
  connectClientLabel,
  defaultTokenName,
  type CreatedAccessToken,
  type FeaturedConnectClient,
} from "@/domain/access-tokens";
import {
  CopyField,
  SettingsDialog,
  useCreateAccessToken,
  useTokenConnection,
  type CreateTokenError,
} from "@/features/account";
import {
  ExternalLink,
  KeyRound,
  Loader2,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useState } from "react";
import { ConnectClientTabs } from "./ConnectClientTabs";
import { ConnectStatusNote } from "./ConnectStatusNote";

interface CreatedConnection {
  readonly token: CreatedAccessToken;
  readonly startedAt: number;
}

function readOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

function ConnectStep({
  number,
  title,
  children,
}: {
  readonly number: number;
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-xs font-medium">
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center rounded-full bg-field text-2xs font-medium tabular-nums"
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function CreateTokenPanel({
  client,
  isPending,
  error,
  onCreate,
  onManageTokens,
}: {
  readonly client: FeaturedConnectClient;
  readonly isPending: boolean;
  readonly error: CreateTokenError | null;
  readonly onCreate: () => void;
  readonly onManageTokens: () => void;
}) {
  const t = useTranslations("onboarding.connect");

  if (error?.kind === "limit-reached") {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-xs">{t("limit", { limit: error.limit })}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onManageTokens}
        >
          <KeyRound aria-hidden="true" />
          {t("manageTokens")}
        </Button>
      </div>
    );
  }

  if (error?.kind === "failed") {
    return (
      <div className="flex flex-col items-start gap-2">
        <p role="alert" className="text-xs">
          {t("failed")}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onCreate}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-xs text-subtle">
        {t("idleHint", { client: connectClientLabel(client) })}
      </p>
      <Button type="button" size="sm" disabled={isPending} onClick={onCreate}>
        {isPending ? (
          <Loader2
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
        {isPending ? t("creating") : t("create")}
      </Button>
      <p className="text-2xs text-subtle">{t("onceNote")}</p>
    </div>
  );
}

function ConnectSteps({
  client,
  connection,
  origin,
}: {
  readonly client: FeaturedConnectClient;
  readonly connection: CreatedConnection;
  readonly origin: string;
}) {
  const t = useTranslations("onboarding.connect");
  const tSettings = useTranslations("settings.connect");
  const tTokens = useTranslations("settings.tokens");

  const snippet = buildConnectSnippet(origin, connection.token.token, client);

  const handleCommandCopied = () =>
    track("mcp_command_copied", { client, surface: "connect" });

  return (
    <>
      <ConnectStep
        number={1}
        title={
          snippet.codeKind === "command" ? t("stepRun") : t("stepRunCursor")
        }
      >
        {snippet.installLink !== null && (
          <Button asChild variant="outline" size="sm" className="self-start">
            <a href={snippet.installLink.href}>
              <ExternalLink aria-hidden="true" />
              {tSettings("addTo", { client: snippet.label })}
            </a>
          </Button>
        )}
        {snippet.codeKind === "config" && (
          <p className="text-xs text-subtle">
            {tSettings(`instructions.${snippet.instruction.key}`, {
              path: snippet.instruction.path,
              alternative: snippet.instruction.isAlternative ? "yes" : "no",
            })}
          </p>
        )}
        <CopyField
          id={`connect-ai-${client}`}
          label={tSettings("setup", { client: snippet.label })}
          value={snippet.code}
          copyLabel={tSettings(`copy.${snippet.codeKind}`)}
          copiedMessage={tSettings(`copied.${snippet.codeKind}`)}
          display="code"
          autoFocus={false}
          onCopy={handleCommandCopied}
        />
        <p className="flex items-center gap-2 text-2xs text-subtle">
          <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          {tTokens("copyNow")}
        </p>
      </ConnectStep>
      <ConnectStep number={2} title={t("stepAsk")}>
        <CopyField
          id="connect-ai-prompt"
          label={t("promptLabel")}
          value={t("prompt")}
          copyLabel={t("copyPrompt")}
          copiedMessage={t("promptCopied")}
          display="code"
          autoFocus={false}
          onCopy={null}
        />
      </ConnectStep>
    </>
  );
}

export function ConnectAiView() {
  const t = useTranslations("onboarding.connect");
  const locale = useLocale();
  const createToken = useCreateAccessToken("connect");

  const [client, setClient] = useState<FeaturedConnectClient>("claude-code");
  const [connection, setConnection] = useState<CreatedConnection | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [origin] = useState(readOrigin);

  const status = useTokenConnection(
    connection === null
      ? null
      : { tokenId: connection.token.id, startedAt: connection.startedAt },
  );

  const handleCreate = () => {
    createToken.create(defaultTokenName(client, new Date(), locale), {
      onSuccess: (token) => {
        createToken.reset();
        setConnection({ token, startedAt: Date.now() });
      },
    });
  };

  const handleManageTokens = () => setIsSettingsOpen(true);

  const handleSettingsOpenChange = (isOpen: boolean) => {
    setIsSettingsOpen(isOpen);
    if (!isOpen) createToken.reset();
  };

  const handleSettingsCloseAutoFocus = (event: Event) => event.preventDefault();

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10">
        <header className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
            <Sparkles aria-hidden="true" className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-base font-semibold">{t("title")}</h1>
            <p className="text-xs text-subtle">{t("subtitle")}</p>
          </div>
        </header>
        <ConnectClientTabs client={client} onClientChange={setClient}>
          {connection === null ? (
            <CreateTokenPanel
              client={client}
              isPending={createToken.isPending}
              error={createToken.error}
              onCreate={handleCreate}
              onManageTokens={handleManageTokens}
            />
          ) : (
            <ConnectSteps
              client={client}
              connection={connection}
              origin={origin}
            />
          )}
        </ConnectClientTabs>
        {status.kind !== "idle" && (
          <>
            <Separator />
            <ConnectStatusNote status={status} />
          </>
        )}
      </div>
      <SettingsDialog
        open={isSettingsOpen}
        initialSection="tokens"
        onOpenChange={handleSettingsOpenChange}
        onCloseAutoFocus={handleSettingsCloseAutoFocus}
      />
    </div>
  );
}
