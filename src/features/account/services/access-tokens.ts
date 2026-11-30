import { isAxiosError } from "axios";
import { isRecord } from "@/editor/document";
import type {
  AccessTokenSummary,
  CreatedAccessToken,
} from "@/domain/access-tokens";
import { api } from "@/services/axios";

const READ_TIMEOUT_MS = 30_000;
const TOKEN_WRITE_TIMEOUT_MS = 15 * 1000;
const LIMIT_REACHED_STATUS = 409;
const NOT_FOUND_STATUS = 404;

export class TokenLimitError extends Error {
  readonly limit: number;

  constructor(limit: number) {
    super("The access token limit was reached");
    this.name = "TokenLimitError";
    this.limit = limit;
  }
}

function unexpectedShape(): Error {
  return new Error("The access tokens response has an unexpected shape");
}

function readData(body: unknown): unknown {
  return isRecord(body) ? body.data : null;
}

function readOptionalDate(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value === "string") return value;
  throw unexpectedShape();
}

function toAccessTokenSummary(value: unknown): AccessTokenSummary {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.prefix !== "string" ||
    typeof value.createdAt !== "string"
  ) {
    throw unexpectedShape();
  }
  return {
    id: value.id,
    name: value.name,
    prefix: value.prefix,
    createdAt: value.createdAt,
    lastUsedAt: readOptionalDate(value.lastUsedAt),
  };
}

function toCreatedAccessToken(value: unknown): CreatedAccessToken {
  if (!isRecord(value) || typeof value.token !== "string") {
    throw unexpectedShape();
  }
  return { ...toAccessTokenSummary(value), token: value.token };
}

function readLimit(error: unknown): number | null {
  if (!isAxiosError(error)) return null;
  if (error.response?.status !== LIMIT_REACHED_STATUS) return null;
  const body: unknown = error.response.data;
  return isRecord(body) && typeof body.limit === "number" ? body.limit : null;
}

export const fetchAccessTokens = async (
  signal: AbortSignal,
): Promise<readonly AccessTokenSummary[]> => {
  const response = await api.get<unknown>("/users/tokens/list", {
    signal,
    timeout: READ_TIMEOUT_MS,
  });
  const data = readData(response.data);
  if (!Array.isArray(data)) throw unexpectedShape();
  return data.map(toAccessTokenSummary);
};

export const createAccessToken = async (
  name: string,
): Promise<CreatedAccessToken> => {
  try {
    const response = await api.post<unknown>(
      "/users/tokens/create",
      { name },
      { timeout: TOKEN_WRITE_TIMEOUT_MS },
    );
    return toCreatedAccessToken(readData(response.data));
  } catch (error) {
    const limit = readLimit(error);
    if (limit !== null) throw new TokenLimitError(limit);
    throw error;
  }
};

function isAlreadyRevoked(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === NOT_FOUND_STATUS;
}

export const revokeAccessToken = async (tokenId: string): Promise<string> => {
  try {
    const response = await api.post<unknown>(
      "/users/tokens/revoke",
      { tokenId },
      { timeout: TOKEN_WRITE_TIMEOUT_MS },
    );
    const data = readData(response.data);
    if (!isRecord(data) || typeof data.tokenId !== "string") {
      throw unexpectedShape();
    }
    return data.tokenId;
  } catch (error) {
    if (isAlreadyRevoked(error)) return tokenId;
    throw error;
  }
};
