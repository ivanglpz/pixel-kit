import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCreateAccessToken } from "@/features/account/hooks/useAccessTokenMutations";
import { useAccessTokens } from "@/features/account/hooks/useAccessTokens";
import {
  MCP_GUIDE_PATH,
  resolveTokenListStatus,
  type AccessTokenSummary,
  type CreatedAccessToken,
} from "@/domain/access-tokens";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConnectInstructions } from "./ConnectInstructions";
import { ConnectionsCard } from "./ConnectionsCard";
import { CreateTokenForm } from "./CreateTokenForm";
import { NewTokenReveal } from "./NewTokenReveal";
import { RevokeTokenDialog } from "./RevokeTokenDialog";
import { TokenRow } from "./TokenRow";
import { useTranslations } from "next-intl";

interface AccessTokensSettingsProps {
  readonly onRevealChange: (isRevealed: boolean) => void;
}

const CARD_CLASS = "max-w-lg gap-4 border-edge bg-bg/50 p-4 shadow-none";
const SKELETON_ROWS = ["first", "second"] as const;

function TokenListSkeleton() {
  const t = useTranslations("settings.tokens");
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">{t("loading")}</span>
      {SKELETON_ROWS.map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex flex-col gap-1.5 border-b border-edge py-3 last:border-b-0"
        >
          <span className="h-4 w-40 animate-pulse rounded bg-field motion-reduce:animate-none" />
          <span className="h-3 w-56 animate-pulse rounded bg-field motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

function useTokenCreation(onRevealChange: (isRevealed: boolean) => void) {
  const createToken = useCreateAccessToken("settings");
  const [createdToken, setCreatedToken] = useState<CreatedAccessToken | null>(
    null,
  );
  const [shouldFocusName, setShouldFocusName] = useState(false);

  const handleCreate = (name: string) => {
    createToken.create(name, {
      onSuccess: (token) => {
        createToken.reset();
        setCreatedToken(token);
        onRevealChange(true);
      },
    });
  };

  const handleDone = () => {
    setCreatedToken(null);
    setShouldFocusName(true);
    onRevealChange(false);
  };

  return {
    createToken,
    createdToken,
    shouldFocusName,
    handleCreate,
    handleDone,
  };
}

interface CreateTokenCardProps {
  readonly createdToken: CreatedAccessToken | null;
  readonly isPending: boolean;
  readonly error: ReturnType<typeof useCreateAccessToken>["error"];
  readonly autoFocus: boolean;
  readonly onCreate: (name: string) => void;
  readonly onDone: () => void;
}

function CreateTokenCard({
  createdToken,
  isPending,
  error,
  autoFocus,
  onCreate,
  onDone,
}: CreateTokenCardProps) {
  const t = useTranslations("settings.tokens");
  return (
    <Card className={CARD_CLASS}>
      <p className="text-xs font-medium">{t("create")}</p>
      {createdToken === null ? (
        <CreateTokenForm
          isPending={isPending}
          error={error}
          autoFocus={autoFocus}
          onCreate={onCreate}
        />
      ) : (
        <NewTokenReveal token={createdToken} onDone={onDone} />
      )}
    </Card>
  );
}

interface TokenListCardProps {
  readonly listStatus: ReturnType<typeof resolveTokenListStatus>;
  readonly savedTokens: readonly AccessTokenSummary[];
  readonly now: Date;
  readonly onRetry: () => void;
  readonly onRevoke: (token: AccessTokenSummary) => void;
}

function TokenListError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("settings.tokens");
  return (
    <div className="flex flex-col items-start gap-2">
      <Alert variant="destructive" className="py-2 text-xs">
        {t("loadError")}
      </Alert>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </div>
  );
}

function TokenListCard({
  listStatus,
  savedTokens,
  now,
  onRetry,
  onRevoke,
}: TokenListCardProps) {
  const t = useTranslations("settings.tokens");
  return (
    <Card className={CARD_CLASS}>
      <p className="text-xs font-medium">{t("yourTokens")}</p>
      {listStatus === "loading" && <TokenListSkeleton />}
      {listStatus === "error" && <TokenListError onRetry={onRetry} />}
      {listStatus === "empty" && (
        <p role="status" className="text-xs text-subtle">
          {t("empty")}
        </p>
      )}
      {listStatus === "ready" && (
        <ul className="flex flex-col">
          {savedTokens.map((token) => (
            <TokenRow
              key={token.id}
              token={token}
              now={now}
              onRevoke={onRevoke}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function ConnectCard() {
  const t = useTranslations("settings.tokens");
  return (
    <Card className={CARD_CLASS}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium">{t("howToConnect")}</p>
        <Link
          href={MCP_GUIDE_PATH}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-sm text-xs text-subtle outline-none transition-colors hover:text-text focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {t("guide")}
          <ExternalLink aria-hidden="true" className="size-3" />
        </Link>
      </div>
      <ConnectInstructions token={null} origin={null} surface="settings" />
    </Card>
  );
}

function TokensHeader() {
  const t = useTranslations("settings.tokens");
  return (
    <div className="flex flex-col gap-1 pr-8">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      <p className="text-xs text-subtle">{t("description")}</p>
    </div>
  );
}

function describeTokenList(
  data: readonly AccessTokenSummary[] | undefined,
  isPending: boolean,
  isError: boolean,
) {
  const savedTokens: readonly AccessTokenSummary[] = data ?? [];
  const listStatus = resolveTokenListStatus({
    isPending,
    isError,
    tokenCount: savedTokens.length,
  });
  return { savedTokens, listStatus };
}

export function AccessTokensSettings({
  onRevealChange,
}: AccessTokensSettingsProps) {
  const tokens = useAccessTokens();
  const creation = useTokenCreation(onRevealChange);
  const [revokingToken, setRevokingToken] = useState<AccessTokenSummary | null>(
    null,
  );
  const [now] = useState(() => new Date());

  const { savedTokens, listStatus } = describeTokenList(
    tokens.data,
    tokens.isPending,
    tokens.isError,
  );

  const handleRetry = () => void tokens.refetch();

  const handleCloseRevoke = () => setRevokingToken(null);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <TokensHeader />
      <CreateTokenCard
        createdToken={creation.createdToken}
        isPending={creation.createToken.isPending}
        error={creation.createToken.error}
        autoFocus={creation.shouldFocusName}
        onCreate={creation.handleCreate}
        onDone={creation.handleDone}
      />
      <TokenListCard
        listStatus={listStatus}
        savedTokens={savedTokens}
        now={now}
        onRetry={handleRetry}
        onRevoke={setRevokingToken}
      />
      <ConnectionsCard />
      {creation.createdToken === null && <ConnectCard />}
      <RevokeTokenDialog token={revokingToken} onClose={handleCloseRevoke} />
    </div>
  );
}
