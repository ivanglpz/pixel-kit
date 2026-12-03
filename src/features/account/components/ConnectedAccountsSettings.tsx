import { PROVIDER_MARKS } from "./OAuthProviderButton";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useConnectOAuthAccount } from "@/features/account/hooks/useAccount";
import { useBfcacheRestore } from "@/hooks/useBfcacheRestore";
import { useOAuthProviders } from "@/features/account/hooks/useOAuthProviders";
import { useUser } from "@/features/account/hooks/useUser";
import {
  toConnectionRows,
  type ConnectedAccount,
  type ConnectionRow,
} from "@/domain/account-linking";
import { OAUTH_PROVIDER_LABELS, type OAuthProvider } from "@/domain/oauth";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DisconnectAccountDialog } from "./DisconnectAccountDialog";

const CARD_CLASS = "max-w-lg gap-0 border-edge bg-bg/50 px-4 py-1 shadow-none";
const SKELETON_ROWS = ["first", "second"] as const;
const SKELETON_BAR =
  "animate-pulse rounded bg-field motion-reduce:animate-none";

type ConnectionsStatus = "loading" | "error" | "empty" | "ready";

function toConnectionsStatus(
  isPending: boolean,
  isError: boolean,
  rowCount: number,
): ConnectionsStatus {
  if (isPending) return "loading";
  if (isError) return "error";
  return rowCount === 0 ? "empty" : "ready";
}

function ConnectionsSkeleton() {
  const t = useTranslations("settings.connections");
  return (
    <div role="status" aria-label={t("loading")} className="flex flex-col">
      {SKELETON_ROWS.map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex items-center justify-between gap-3 border-b border-edge py-3 last:border-b-0"
        >
          <div className="flex items-center gap-3">
            <span className={`size-8 ${SKELETON_BAR}`} />
            <div className="flex flex-col gap-1.5">
              <span className={`h-3 w-20 ${SKELETON_BAR}`} />
              <span className={`h-3 w-40 ${SKELETON_BAR}`} />
            </div>
          </div>
          <span className={`h-7 w-20 ${SKELETON_BAR}`} />
        </div>
      ))}
    </div>
  );
}

interface ConnectionRowItemProps {
  readonly row: ConnectionRow;
  readonly isLastProvider: boolean;
  readonly isConnecting: boolean;
  readonly onConnect: (provider: OAuthProvider) => void;
  readonly onDisconnect: (provider: OAuthProvider) => void;
}

function useConnectionStatus() {
  const t = useTranslations("settings.connections");
  return (account: ConnectedAccount | null): string => {
    if (account === null) return t("notConnected");
    if (account.email === null) return t("connected");
    return t("connectedAs", { email: account.email });
  };
}

interface ConnectionActionProps {
  readonly row: ConnectionRow;
  readonly isLastProvider: boolean;
  readonly isConnecting: boolean;
  readonly lastMethodId: string;
  readonly onConnect: (provider: OAuthProvider) => void;
  readonly onDisconnect: (provider: OAuthProvider) => void;
}

function ConnectButton({
  row,
  isConnecting,
  onConnect,
}: Pick<ConnectionActionProps, "row" | "isConnecting" | "onConnect">) {
  const t = useTranslations("settings.connections");
  const label = OAUTH_PROVIDER_LABELS[row.provider];

  const handleClick = () => onConnect(row.provider);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="text-xs"
      aria-label={t("connectLabel", { provider: label })}
      disabled={isConnecting}
      onClick={handleClick}
    >
      {isConnecting && (
        <Loader2
          aria-hidden="true"
          className="size-3.5 animate-spin motion-reduce:animate-none"
        />
      )}
      {isConnecting ? t("connecting") : t("connect")}
    </Button>
  );
}

function DisconnectButton({
  row,
  isLastProvider,
  lastMethodId,
  onDisconnect,
}: Pick<
  ConnectionActionProps,
  "row" | "isLastProvider" | "lastMethodId" | "onDisconnect"
>) {
  const t = useTranslations("settings.connections");
  const label = OAUTH_PROVIDER_LABELS[row.provider];

  const handleClick = () => onDisconnect(row.provider);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="text-xs"
      aria-label={t("disconnectLabel", { provider: label })}
      aria-describedby={isLastProvider ? lastMethodId : undefined}
      disabled={isLastProvider}
      onClick={handleClick}
    >
      {t("disconnect")}
    </Button>
  );
}

function ConnectionAction(props: ConnectionActionProps) {
  if (props.row.account === null) {
    return (
      <ConnectButton
        row={props.row}
        isConnecting={props.isConnecting}
        onConnect={props.onConnect}
      />
    );
  }
  return (
    <DisconnectButton
      row={props.row}
      isLastProvider={props.isLastProvider}
      lastMethodId={props.lastMethodId}
      onDisconnect={props.onDisconnect}
    />
  );
}

interface ConnectionIdentityProps {
  readonly provider: OAuthProvider;
  readonly status: string;
  readonly isLastProvider: boolean;
  readonly lastMethodId: string;
}

function ConnectionIdentity({
  provider,
  status,
  isLastProvider,
  lastMethodId,
}: ConnectionIdentityProps) {
  const t = useTranslations("settings.connections");
  const Mark = PROVIDER_MARKS[provider];
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-md border border-edge bg-panel [&_svg]:size-4"
      >
        <Mark />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="text-xs font-medium">
          {OAUTH_PROVIDER_LABELS[provider]}
        </span>
        <span title={status} className="truncate text-2xs text-subtle">
          {status}
        </span>
        {isLastProvider && (
          <p id={lastMethodId} className="text-2xs text-subtle">
            {t("lastMethod")}
          </p>
        )}
      </div>
    </div>
  );
}

function ConnectionRowItem({
  row,
  isLastProvider,
  isConnecting,
  onConnect,
  onDisconnect,
}: ConnectionRowItemProps) {
  const readConnectionStatus = useConnectionStatus();
  const lastMethodId = `connection-${row.provider}-last`;

  const status = readConnectionStatus(row.account);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-b border-edge py-3 last:border-b-0">
      <ConnectionIdentity
        provider={row.provider}
        status={status}
        isLastProvider={isLastProvider}
        lastMethodId={lastMethodId}
      />
      <ConnectionAction
        row={row}
        isLastProvider={isLastProvider}
        isConnecting={isConnecting}
        lastMethodId={lastMethodId}
        onConnect={onConnect}
        onDisconnect={onDisconnect}
      />
    </li>
  );
}

function ConnectionsError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("settings.connections");
  return (
    <div className="flex flex-col items-start gap-2 py-3">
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

interface ConnectionsBodyProps {
  readonly status: ConnectionsStatus;
  readonly rows: readonly ConnectionRow[];
  readonly isLastProvider: boolean;
  readonly connectingProvider: OAuthProvider | null;
  readonly onRetry: () => void;
  readonly onConnect: (provider: OAuthProvider) => void;
  readonly onDisconnect: (provider: OAuthProvider) => void;
}

function ConnectionsBody({
  status,
  rows,
  isLastProvider,
  connectingProvider,
  onRetry,
  onConnect,
  onDisconnect,
}: ConnectionsBodyProps) {
  const t = useTranslations("settings.connections");

  switch (status) {
    case "loading":
      return <ConnectionsSkeleton />;
    case "error":
      return <ConnectionsError onRetry={onRetry} />;
    case "empty":
      return (
        <p role="status" className="py-3 text-xs text-subtle">
          {t("empty")}
        </p>
      );
    case "ready":
      return (
        <ul aria-label={t("title")} className="flex flex-col">
          {rows.map((row) => (
            <ConnectionRowItem
              key={row.provider}
              row={row}
              isLastProvider={row.account !== null && isLastProvider}
              isConnecting={connectingProvider === row.provider}
              onConnect={onConnect}
              onDisconnect={onDisconnect}
            />
          ))}
        </ul>
      );
  }
}

function useConnections() {
  const user = useUser();
  const providers = useOAuthProviders();
  const connect = useConnectOAuthAccount();

  const isPending = user.isPending || providers.isPending;
  const isError = user.isError || providers.isError;
  const connectedAccounts = user.data?.connectedAccounts ?? [];
  const rows = toConnectionRows(providers.data ?? [], connectedAccounts);
  const isLastProvider = connectedAccounts.length <= 1;
  const connectingProvider =
    connect.isPending || connect.isSuccess ? connect.variables.provider : null;
  const status = toConnectionsStatus(isPending, isError, rows.length);

  const handleRetry = () => {
    if (user.isError) void user.refetch();
    if (providers.isError) void providers.refetch();
  };

  const handleConnect = (provider: OAuthProvider) => {
    connect.mutate({
      provider,
      returnPath: `${window.location.pathname}${window.location.search}`,
    });
  };

  useBfcacheRestore(() => connect.reset());

  return {
    status,
    rows,
    isLastProvider,
    connectingProvider,
    handleRetry,
    handleConnect,
  };
}

export function ConnectedAccountsSettings() {
  const t = useTranslations("settings.connections");
  const connections = useConnections();

  const [disconnecting, setDisconnecting] = useState<OAuthProvider | null>(
    null,
  );

  const handleCloseDisconnect = () => setDisconnecting(null);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-col gap-1 pr-8">
        <h2 className="text-sm font-semibold">{t("title")}</h2>
        <p className="text-xs text-subtle">{t("description")}</p>
      </div>
      <Card className={CARD_CLASS}>
        <ConnectionsBody
          status={connections.status}
          rows={connections.rows}
          isLastProvider={connections.isLastProvider}
          connectingProvider={connections.connectingProvider}
          onRetry={connections.handleRetry}
          onConnect={connections.handleConnect}
          onDisconnect={setDisconnecting}
        />
      </Card>
      <p className="max-w-lg text-2xs text-subtle">{t("footnote")}</p>
      <DisconnectAccountDialog
        provider={disconnecting}
        onClose={handleCloseDisconnect}
      />
    </div>
  );
}
