import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCreateAccessToken } from "@/hooks/useAccessTokenMutations";
import { useAccessTokens } from "@/hooks/useAccessTokens";
import {
  resolveTokenListStatus,
  type AccessTokenSummary,
  type CreatedAccessToken,
} from "@/utils/accessTokens";
import { useState } from "react";
import { ConnectInstructions } from "./ConnectInstructions";
import { CreateTokenForm } from "./CreateTokenForm";
import { NewTokenReveal } from "./NewTokenReveal";
import { RevokeTokenDialog } from "./RevokeTokenDialog";
import { TokenRow } from "./TokenRow";

interface AccessTokensSettingsProps {
  readonly onRevealChange: (isRevealed: boolean) => void;
}

const CARD_CLASS = "max-w-lg gap-4 border-edge bg-bg/50 p-4 shadow-none";
const SKELETON_ROWS = ["first", "second"] as const;

function TokenListSkeleton() {
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">Loading tokens</span>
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

export function AccessTokensSettings({
  onRevealChange,
}: AccessTokensSettingsProps) {
  const tokens = useAccessTokens();
  const createToken = useCreateAccessToken();

  const [createdToken, setCreatedToken] = useState<CreatedAccessToken | null>(
    null,
  );
  const [revokingToken, setRevokingToken] = useState<AccessTokenSummary | null>(
    null,
  );
  const [shouldFocusName, setShouldFocusName] = useState(false);
  const [now] = useState(() => new Date());

  const savedTokens: readonly AccessTokenSummary[] = tokens.data ?? [];
  const listStatus = resolveTokenListStatus({
    isPending: tokens.isPending,
    isError: tokens.isError,
    tokenCount: savedTokens.length,
  });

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

  const handleRetry = () => void tokens.refetch();

  const handleCloseRevoke = () => setRevokingToken(null);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-col gap-1 pr-8">
        <h2 className="text-sm font-semibold">Access tokens</h2>
        <p className="text-xs text-subtle">
          Personal tokens let AI tools like Claude Code, Codex, Cursor or VS
          Code read and edit your projects. Treat them like a password.
        </p>
      </div>
      <Card className={CARD_CLASS}>
        <p className="text-xs font-medium">Create token</p>
        {createdToken === null ? (
          <CreateTokenForm
            isPending={createToken.isPending}
            error={createToken.error}
            autoFocus={shouldFocusName}
            onCreate={handleCreate}
          />
        ) : (
          <NewTokenReveal token={createdToken} onDone={handleDone} />
        )}
      </Card>
      <Card className={CARD_CLASS}>
        <p className="text-xs font-medium">Your tokens</p>
        {listStatus === "loading" && <TokenListSkeleton />}
        {listStatus === "error" && (
          <div className="flex flex-col items-start gap-2">
            <Alert variant="destructive" className="py-2 text-xs">
              We couldn&apos;t load your tokens.
            </Alert>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={handleRetry}
            >
              Try again
            </Button>
          </div>
        )}
        {listStatus === "empty" && (
          <p role="status" className="text-xs text-subtle">
            No tokens yet. Create one to connect Claude Code, Codex, Cursor or
            VS Code.
          </p>
        )}
        {listStatus === "ready" && (
          <ul className="flex flex-col">
            {savedTokens.map((token) => (
              <TokenRow
                key={token.id}
                token={token}
                now={now}
                onRevoke={setRevokingToken}
              />
            ))}
          </ul>
        )}
      </Card>
      {createdToken === null && (
        <Card className={CARD_CLASS}>
          <p className="text-xs font-medium">How to connect</p>
          <ConnectInstructions token={null} />
        </Card>
      )}
      <RevokeTokenDialog token={revokingToken} onClose={handleCloseRevoke} />
    </div>
  );
}
