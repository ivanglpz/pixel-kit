import { fetchAccessTokens } from "@/features/account/services/access-tokens";
import {
  resolveConnectStatus,
  type AccessTokenSummary,
  type ConnectStatus,
} from "@/domain/access-tokens";
import { skipToken, useQuery } from "@tanstack/react-query";

export const ACCESS_TOKENS_QUERY_KEY = "access-tokens";

const ACCESS_TOKENS_STALE_TIME_MS = 30 * 1000;

const CONNECT_POLL_INTERVAL_MS = 5 * 1000;

export interface TokenConnectionTarget {
  readonly tokenId: string;
  readonly startedAt: number;
}

export function useAccessTokens() {
  return useQuery({
    queryKey: [ACCESS_TOKENS_QUERY_KEY],
    queryFn: ({ signal }) => fetchAccessTokens(signal),
    staleTime: ACCESS_TOKENS_STALE_TIME_MS,
  });
}

function findToken(
  tokens: readonly AccessTokenSummary[] | undefined,
  tokenId: string,
): AccessTokenSummary | null {
  return tokens?.find((token) => token.id === tokenId) ?? null;
}

function connectionStatusOf(
  target: TokenConnectionTarget,
  tokens: readonly AccessTokenSummary[] | undefined,
  dataUpdatedAt: number,
  errorUpdatedAt: number,
): ConnectStatus {
  return resolveConnectStatus(
    findToken(tokens, target.tokenId),
    Math.max(dataUpdatedAt, errorUpdatedAt, target.startedAt),
    target.startedAt,
  );
}

export function useTokenConnection(
  target: TokenConnectionTarget | null,
): ConnectStatus {
  const tokens = useQuery({
    queryKey: [ACCESS_TOKENS_QUERY_KEY],
    queryFn:
      target === null ? skipToken : ({ signal }) => fetchAccessTokens(signal),
    staleTime: ACCESS_TOKENS_STALE_TIME_MS,
    refetchInterval: (query) =>
      target !== null &&
      connectionStatusOf(
        target,
        query.state.data,
        query.state.dataUpdatedAt,
        query.state.errorUpdatedAt,
      ).kind === "waiting"
        ? CONNECT_POLL_INTERVAL_MS
        : false,
    refetchIntervalInBackground: false,
  });

  if (target === null) return { kind: "idle" };
  return connectionStatusOf(
    target,
    tokens.data,
    tokens.dataUpdatedAt,
    tokens.errorUpdatedAt,
  );
}
