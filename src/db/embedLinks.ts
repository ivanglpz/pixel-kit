import { hkdfSync } from "node:crypto";
import { EMBED_LINK_TTL_SECONDS } from "@/config/embed";
import { jwtSecret } from "@/config/env";
import type { EmbedProps } from "@/domain/embed";
import {
  signEmbedToken,
  verifyEmbedToken,
  type EmbedTokenRead,
  type SignedEmbedToken,
} from "./embedLinkCodec";

const EMBED_KEY_INFO = "pixel-kit/embed-link/v1";
const EMBED_KEY_BYTES = 32;

function embedKey(): Uint8Array {
  return new Uint8Array(
    hkdfSync("sha256", jwtSecret(), "", EMBED_KEY_INFO, EMBED_KEY_BYTES),
  );
}

export function issueEmbedLink(
  projectId: string,
  pageId: string,
): SignedEmbedToken {
  return signEmbedToken(
    { projectId, pageId },
    {
      key: embedKey(),
      now: Date.now(),
      ttlSeconds: EMBED_LINK_TTL_SECONDS,
    },
  );
}

export function readEmbedToken(token: string): EmbedTokenRead {
  return verifyEmbedToken(token, { key: embedKey(), now: Date.now() });
}

export function planEmbedLink(token: string | null): EmbedProps {
  if (token === null) return { kind: "invalid" };
  const read = readEmbedToken(token);
  if (read.kind === "expired") return { kind: "expired" };
  if (read.kind === "invalid") return { kind: "invalid" };
  return { kind: "ready", token };
}
