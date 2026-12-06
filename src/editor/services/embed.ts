import { isRecord } from "@/editor/document";

const EMBED_TIMEOUT_MS = 30_000;
const EXPIRED_STATUS = 410;
const NOT_FOUND_STATUS = 404;

export type EmbedFetchFailure = "expired" | "invalid" | "failed";

export class EmbedFetchError extends Error {
  override readonly name = "EmbedFetchError";

  constructor(
    readonly failure: EmbedFetchFailure,
    message: string,
  ) {
    super(message);
  }
}

export interface EmbedPageResponse {
  readonly rev: number;
  readonly document: unknown;
}

function failureOf(status: number): EmbedFetchFailure {
  if (status === EXPIRED_STATUS) return "expired";
  if (status === NOT_FOUND_STATUS) return "invalid";
  return "failed";
}

function toEmbedPageResponse(body: unknown): EmbedPageResponse {
  const data = isRecord(body) ? body.data : null;
  if (!isRecord(data) || typeof data.rev !== "number") {
    throw new EmbedFetchError(
      "failed",
      "The embedded page response has an unexpected shape",
    );
  }
  return { rev: data.rev, document: data.document };
}

export async function fetchEmbedPage(
  token: string,
  signal: AbortSignal,
): Promise<EmbedPageResponse> {
  const response = await fetch(`/api/embed/${encodeURIComponent(token)}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(EMBED_TIMEOUT_MS)]),
    credentials: "omit",
  });
  if (!response.ok) {
    throw new EmbedFetchError(
      failureOf(response.status),
      `Embedded page request failed (${response.status})`,
    );
  }
  return toEmbedPageResponse(await response.json());
}
