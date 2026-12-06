import { isEntityId } from "@/domain/ids";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import type { VerifiedEmbedScope } from "./embedLinkCodec";
import {
  findProjectPage,
  readProjectRevision,
  type ProjectPageRead,
  type VerifiedProjectPage,
} from "./projectPages";

export type EmbedPageRead =
  | { readonly kind: "ok"; readonly page: VerifiedProjectPage<"private"> }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable" }
  | { readonly kind: "unstable" };

async function readOnce(
  scope: VerifiedEmbedScope,
  rev: number,
): Promise<ProjectPageRead<"private">> {
  return findProjectPage(
    "private",
    scope.projectId,
    scope.pageId,
    rev,
    () => readProjectRevision(scope.projectId),
    NO_SERVER_TIMING,
  );
}

export async function findEmbedPage(
  scope: VerifiedEmbedScope,
): Promise<EmbedPageRead> {
  if (!isEntityId(scope.projectId)) return { kind: "not-found" };
  const revision = await readProjectRevision(scope.projectId);
  if (revision === null) return { kind: "not-found" };
  const first = await readOnce(scope, revision.rev);
  if (first.kind !== "moved") return first;
  const second = await readOnce(scope, first.rev);
  return second.kind === "moved" ? { kind: "unstable" } : second;
}
