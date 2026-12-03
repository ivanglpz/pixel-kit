import { lookup } from "node:dns";
import { request, type RequestOptions } from "node:https";
import type { IncomingMessage } from "node:http";
import type { LookupFunction } from "node:net";
import { isPublicAddress, parseRemoteImageUrl } from "./image-url";

export type ImageDownload =
  | {
      readonly kind: "ok";
      readonly bytes: Buffer;
      readonly contentType: string | null;
    }
  | { readonly kind: "failed"; readonly reason: string };

type BodyRead =
  | { readonly kind: "ok"; readonly bytes: Buffer }
  | { readonly kind: "failed"; readonly reason: string };

interface CollectedBody {
  readonly chunks: readonly Buffer[];
  readonly size: number;
}

export interface ImageDownloadLimits {
  readonly timeoutMs: number;
  readonly maxBytes: number;
  readonly maxRedirects: number;
}

const REDIRECT_STATUSES = [301, 302, 303, 307, 308];

interface ResolvedAddress {
  readonly address: string;
  readonly family: number;
}

const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  lookup(
    hostname,
    { family: options.family, hints: options.hints, all: true },
    (error, addresses: readonly ResolvedAddress[]) => {
      if (error !== null) {
        callback(error, "", 0);
        return;
      }
      const blocked = addresses.find(
        (entry) => !isPublicAddress(entry.address),
      );
      const [first] = addresses;
      if (first === undefined || blocked !== undefined) {
        callback(new Error(`${hostname} resolves to a private address`), "", 0);
        return;
      }
      if (options.all === true) {
        callback(null, [...addresses]);
        return;
      }
      callback(null, first.address, first.family);
    },
  );
};

const EMPTY_BODY: CollectedBody = { chunks: [], size: 0 };
const TOO_LARGE: BodyRead = {
  kind: "failed",
  reason: "image is larger than the limit",
};

async function collectChunks(
  chunks: AsyncIterator<unknown>,
  maxBytes: number,
  collected: CollectedBody,
): Promise<BodyRead> {
  const next = await chunks.next();
  if (next.done === true) {
    return { kind: "ok", bytes: Buffer.concat(collected.chunks) };
  }
  if (!Buffer.isBuffer(next.value)) {
    return { kind: "failed", reason: "the download was not binary" };
  }
  const size = collected.size + next.value.length;
  if (size > maxBytes) return TOO_LARGE;
  return collectChunks(chunks, maxBytes, {
    chunks: [...collected.chunks, next.value],
    size,
  });
}

async function readBody(
  response: IncomingMessage,
  maxBytes: number,
): Promise<BodyRead> {
  const declared = response.headers["content-length"];
  if (declared !== undefined && Number(declared) > maxBytes) {
    response.destroy();
    return TOO_LARGE;
  }
  try {
    const body = await collectChunks(
      response[Symbol.asyncIterator](),
      maxBytes,
      EMPTY_BODY,
    );
    if (body.kind === "failed") response.destroy();
    return body;
  } catch {
    response.destroy();
    return { kind: "failed", reason: "the download was interrupted" };
  }
}

function requestOnce(
  url: URL,
  signal: AbortSignal,
): Promise<IncomingMessage | Error> {
  const options: RequestOptions = {
    method: "GET",
    lookup: publicOnlyLookup,
    signal,
    headers: { accept: "image/*" },
  };
  return new Promise((resolve) => {
    const outgoing = request(url, options, resolve);
    outgoing.on("error", (error) => resolve(error));
    outgoing.end();
  });
}

type Redirect =
  | { readonly kind: "none" }
  | { readonly kind: "failed"; readonly reason: string }
  | { readonly kind: "to"; readonly src: string };

function failure(reason: string): ImageDownload {
  return { kind: "failed", reason };
}

function redirectTarget(
  response: IncomingMessage,
  limits: ImageDownloadLimits,
  base: URL,
  redirects: number,
): Redirect {
  const status = response.statusCode;
  const location = response.headers.location ?? null;
  if (
    status === undefined ||
    location === null ||
    !REDIRECT_STATUSES.includes(status)
  ) {
    return { kind: "none" };
  }
  response.resume();
  if (redirects >= limits.maxRedirects) {
    return { kind: "failed", reason: "too many redirects" };
  }
  if (!URL.canParse(location, base.href)) {
    return { kind: "failed", reason: "invalid redirect" };
  }
  return { kind: "to", src: new URL(location, base).href };
}

async function readSuccess(
  response: IncomingMessage,
  status: number,
  limits: ImageDownloadLimits,
): Promise<ImageDownload> {
  if (status < 200 || status >= 300) {
    response.resume();
    return failure(`the server answered ${status}`);
  }
  const contentType = response.headers["content-type"] ?? null;
  const body = await readBody(response, limits.maxBytes);
  return body.kind === "ok"
    ? { kind: "ok", bytes: body.bytes, contentType }
    : body;
}

async function follow(
  src: string,
  limits: ImageDownloadLimits,
  signal: AbortSignal,
  redirects: number,
): Promise<ImageDownload> {
  const url = parseRemoteImageUrl(src);
  if (url === null) return failure("only public https URLs are allowed");
  const response = await requestOnce(url, signal);
  if (response instanceof Error) return failure(response.message);
  const status = response.statusCode;
  if (status === undefined) {
    response.resume();
    return failure("the server sent no status");
  }
  const redirect = redirectTarget(response, limits, url, redirects);
  if (redirect.kind === "failed") return redirect;
  if (redirect.kind === "to") {
    return follow(redirect.src, limits, signal, redirects + 1);
  }
  return readSuccess(response, status, limits);
}

export function downloadImage(
  src: string,
  limits: ImageDownloadLimits,
): Promise<ImageDownload> {
  return follow(src, limits, AbortSignal.timeout(limits.timeoutMs), 0);
}
