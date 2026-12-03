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

function LimitReachedPanel({
  limit,
  onManageTokens,
}: {
  readonly limit: number;
  readonly onManageTokens: () => void;
}) {
  const t = useTranslations("onboarding.connect");
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="text-xs">{t("limit", { limit })}</p>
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

function FailedPanel({ onCreate }: { readonly onCreate: () => void }) {
  const t = useTranslations("onboarding.connect");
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

function IdlePanel({
  client,
  isPending,
  onCreate,
}: {
  readonly client: FeaturedConnectClient;
  readonly isPending: boolean;
  readonly onCreate: () => void;
}) {
  const t = useTranslations("onboarding.connect");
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
  if (error?.kind === "limit-reached") {
    return (
      <LimitReachedPanel limit={error.limit} onManageTokens={onManageTokens} />
    );
  }

  if (error?.kind === "failed") return <FailedPanel onCreate={onCreate} />;

  return (
    <IdlePanel client={client} isPending={isPending} onCreate={onCreate} />
  );
}

function InstallLinkButton({
  href,
  label,
}: {
  readonly href: string;
  readonly label: string;
}) {
  const t = useTranslations("settings.connect");
  return (
    <Button asChild variant="outline" size="sm" className="self-start">
      <a href={href}>
        <ExternalLink aria-hidden="true" />
        {t("addTo", { client: label })}
      </a>
    </Button>
  );
}

type ConnectSnippet = ReturnType<typeof buildConnectSnippet>;

interface CommandCopyFieldProps {
  readonly client: FeaturedConnectClient;
  readonly label: string;
  readonly code: string;
  readonly codeKind: ConnectSnippet["codeKind"];
}

function CommandCopyField({
  client,
  label,
  code,
  codeKind,
}: CommandCopyFieldProps) {
  const t = useTranslations("settings.connect");
  const tTokens = useTranslations("settings.tokens");

  const handleCommandCopied = () =>
    track("mcp_command_copied", { client, surface: "connect" });

  return (
    <>
      <CopyField
        id={`connect-ai-${client}`}
        label={t("setup", { client: label })}
        value={code}
        copyLabel={t(`copy.${codeKind}`)}
        copiedMessage={t(`copied.${codeKind}`)}
        display="code"
        autoFocus={false}
        onCopy={handleCommandCopied}
      />
      <p className="flex items-center gap-2 text-2xs text-subtle">
        <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
        {tTokens("copyNow")}
      </p>
    </>
  );
}

interface ConnectRunStepProps {
  readonly client: FeaturedConnectClient;
  readonly origin: string;
  readonly token: string;
}

function ConnectRunStep({ client, origin, token }: ConnectRunStepProps) {
  const t = useTranslations("onboarding.connect");
  const tSettings = useTranslations("settings.connect");

  const snippet = buildConnectSnippet(origin, token, client);

  return (
    <ConnectStep
      number={1}
      title={snippet.codeKind === "command" ? t("stepRun") : t("stepRunCursor")}
    >
      {snippet.installLink !== null && (
        <InstallLinkButton
          href={snippet.installLink.href}
          label={snippet.label}
        />
      )}
      {snippet.codeKind === "config" && (
        <p className="text-xs text-subtle">
          {tSettings(`instructions.${snippet.instruction.key}`, {
            path: snippet.instruction.path,
            alternative: snippet.instruction.isAlternative ? "yes" : "no",
          })}
        </p>
      )}
      <CommandCopyField
        client={client}
        label={snippet.label}
        code={snippet.code}
        codeKind={snippet.codeKind}
      />
    </ConnectStep>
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

  return (
    <>
      <ConnectRunStep
        client={client}
        origin={origin}
        token={connection.token.token}
      />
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

function ConnectAiHeader() {
  const t = useTranslations("onboarding.connect");
  return (
    <header className="flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
        <Sparkles aria-hidden="true" className="size-4" />
      </span>
      <div className="flex flex-col gap-0.5">
        <h1 className="text-base font-semibold">{t("title")}</h1>
        <p className="text-xs text-subtle">{t("subtitle")}</p>
      </div>
    </header>
  );
}

function useConnectToken(client: FeaturedConnectClient) {
  const locale = useLocale();
  const createToken = useCreateAccessToken("connect");
  const [connection, setConnection] = useState<CreatedConnection | null>(null);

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

  return { createToken, connection, status, handleCreate };
}

function useConnectAi() {
  const [client, setClient] = useState<FeaturedConnectClient>("claude-code");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [origin] = useState(readOrigin);
  const token = useConnectToken(client);

  const handleSettingsOpenChange = (isOpen: boolean) => {
    setIsSettingsOpen(isOpen);
    if (!isOpen) token.createToken.reset();
  };

  return {
    client,
    setClient,
    isSettingsOpen,
    setIsSettingsOpen,
    origin,
    token,
    handleSettingsOpenChange,
  };
}

interface ConnectAiContentProps {
  readonly client: FeaturedConnectClient;
  readonly origin: string;
  readonly connection: CreatedConnection | null;
  readonly isPending: boolean;
  readonly error: CreateTokenError | null;
  readonly status: ReturnType<typeof useTokenConnection>;
  readonly onClientChange: (client: FeaturedConnectClient) => void;
  readonly onCreate: () => void;
  readonly onManageTokens: () => void;
}

function ConnectAiContent({
  client,
  origin,
  connection,
  isPending,
  error,
  status,
  onClientChange,
  onCreate,
  onManageTokens,
}: ConnectAiContentProps) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10">
      <ConnectAiHeader />
      <ConnectClientTabs client={client} onClientChange={onClientChange}>
        {connection === null ? (
          <CreateTokenPanel
            client={client}
            isPending={isPending}
            error={error}
            onCreate={onCreate}
            onManageTokens={onManageTokens}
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
  );
}

export function ConnectAiView() {
  const ai = useConnectAi();
  const { connection, createToken, status } = ai.token;

  const handleManageTokens = () => ai.setIsSettingsOpen(true);
  const handleSettingsCloseAutoFocus = (event: Event) => event.preventDefault();

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <ConnectAiContent
        client={ai.client}
        origin={ai.origin}
        connection={connection}
        isPending={createToken.isPending}
        error={createToken.error}
        status={status}
        onClientChange={ai.setClient}
        onCreate={ai.token.handleCreate}
        onManageTokens={handleManageTokens}
      />
      <SettingsDialog
        open={ai.isSettingsOpen}
        initialSection="tokens"
        onOpenChange={ai.handleSettingsOpenChange}
        onCloseAutoFocus={handleSettingsCloseAutoFocus}
      />
    </div>
  );
}
