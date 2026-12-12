import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { track } from "@/analytics/client";
import { buildHomeHref } from "@/config/routes";
import {
  buildConnectSnippet,
  type FeaturedConnectClient,
} from "@/domain/access-tokens";
import type { useTokenConnection } from "@/features/account";
import {
  CopyField,
  McpNextStep,
  SettingsDialog,
  type CreateTokenError,
} from "@/features/account";
import {
  ExternalLink,
  KeyRound,
  Loader2,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import {
  useConnectAi,
  type ConnectTarget,
  type CreatedConnection,
} from "../hooks/useConnectAi";

import { ConnectClientTabs } from "./ConnectClientTabs";
import { ConnectPromptStep } from "./ConnectPromptStep";
import { ConnectStatusNote } from "./ConnectStatusNote";
import { ConnectStep } from "./ConnectStep";
import { SampleProjectBanner } from "./SampleProjectBanner";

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

function CreatingPanel() {
  const t = useTranslations("onboarding.connect");
  return (
    <p className="flex items-center gap-2 text-xs text-subtle" role="status">
      <Loader2
        aria-hidden="true"
        className="size-4 animate-spin motion-reduce:animate-none"
      />
      {t("creating")}
    </p>
  );
}

function CreateTokenPanel({
  error,
  onCreate,
  onManageTokens,
}: {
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

  return <CreatingPanel />;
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
  const [hasCopied, setHasCopied] = useState(false);

  const handleCommandCopied = () => {
    track("mcp_command_copied", { client, surface: "connect" });
    setHasCopied(true);
  };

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
      {hasCopied && <McpNextStep />}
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
      title={
        snippet.codeKind === "command"
          ? t("stepRun")
          : t("stepConfig", { client: snippet.label })
      }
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
  target,
}: {
  readonly client: FeaturedConnectClient;
  readonly connection: CreatedConnection;
  readonly origin: string;
  readonly target: ConnectTarget;
}) {
  return (
    <>
      <ConnectRunStep
        client={client}
        origin={origin}
        token={connection.token.token}
      />
      <ConnectPromptStep client={client} target={target} />
    </>
  );
}

function SkipConnectLink() {
  const t = useTranslations("onboarding.connect");
  const handleSkip = () => track("onboarding_path_chosen", { path: "skip" });

  return (
    <Button
      asChild
      variant="link"
      size="sm"
      className="self-center text-subtle"
    >
      <Link href={buildHomeHref()} onClick={handleSkip}>
        {t("skip")}
      </Link>
    </Button>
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

function ConnectAiTop({ target }: { readonly target: ConnectTarget }) {
  return (
    <>
      <ConnectAiHeader />
      <SampleProjectBanner target={target} />
    </>
  );
}

interface ConnectAiContentProps {
  readonly client: FeaturedConnectClient;
  readonly origin: string;
  readonly connection: CreatedConnection | null;
  readonly target: ConnectTarget;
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
  target,
  error,
  status,
  onClientChange,
  onCreate,
  onManageTokens,
}: ConnectAiContentProps) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10">
      <ConnectAiTop target={target} />
      <ConnectClientTabs client={client} onClientChange={onClientChange}>
        {connection === null ? (
          <CreateTokenPanel
            error={error}
            onCreate={onCreate}
            onManageTokens={onManageTokens}
          />
        ) : (
          <ConnectSteps
            client={client}
            connection={connection}
            origin={origin}
            target={target}
          />
        )}
      </ConnectClientTabs>
      {status.kind !== "idle" && (
        <>
          <Separator />
          <ConnectStatusNote status={status} />
        </>
      )}
      {status.kind !== "connected" && <SkipConnectLink />}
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
        target={ai.target}
        error={createToken.error}
        status={status}
        onClientChange={ai.handleClientChange}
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
