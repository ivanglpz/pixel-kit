import { Types } from "mongoose";
import type {
  NewSlugClaim,
  SlugClaimRecord,
  SlugClaimResult,
  SlugClaimTarget,
} from "@/db/ports/records";
import type { ShareSlugsRepository } from "@/db/ports/repositories";
import {
  SHARE_SLUG_MAX_LENGTH,
  decideSlugClaim,
  pickFreeSlug,
  type ShareSlugKind,
} from "@/domain/share-slug";
import { escapeRegExp } from "@/utils/regex";
import { rethrowAsSlugConflict } from "./duplicateKey";
import { ShareSlug } from "./schemas/shareSlugs";
import { sessionOptions, type MongoSession } from "./session";

const SUFFIX_ROOM = 6;

interface StoredClaim {
  readonly kind: ShareSlugKind;
  readonly scope: string;
  readonly slug: string;
  readonly targetId: Types.ObjectId;
  readonly createdAt: Date;
}

function toClaimRecord(row: StoredClaim): SlugClaimRecord {
  return {
    kind: row.kind,
    scope: row.scope,
    slug: row.slug,
    targetId: row.targetId.toString(),
    createdAt: row.createdAt,
  };
}

async function findClaim(
  session: MongoSession,
  target: SlugClaimTarget,
): Promise<StoredClaim | null> {
  return ShareSlug.findOne({
    kind: target.kind,
    scope: target.scope,
    slug: target.slug,
  })
    .session(session)
    .lean<StoredClaim>();
}

export async function claimSlug(
  session: MongoSession,
  input: NewSlugClaim,
): Promise<SlugClaimResult> {
  const existing = await findClaim(session, input);
  const decision = decideSlugClaim(
    existing === null ? null : { targetId: existing.targetId.toString() },
    input.targetId,
  );
  if (decision.kind === "taken") return decision;
  if (decision.kind === "reuse") return { kind: "reused" };
  await rethrowAsSlugConflict(() =>
    ShareSlug.create(
      [
        {
          kind: input.kind,
          scope: input.scope,
          slug: input.slug,
          targetId: new Types.ObjectId(input.targetId),
        },
      ],
      sessionOptions(session),
    ),
  );
  return { kind: "claimed" };
}

export type SlugOccupied = (slug: string) => Promise<boolean>;

async function claimFirstFree(
  session: MongoSession,
  input: Omit<NewSlugClaim, "slug"> & { readonly slugBase: string },
  isOccupied: SlugOccupied,
  skipped: ReadonlySet<string>,
): Promise<string> {
  const slug = pickFreeSlug(
    input.slugBase,
    skipped,
    SHARE_SLUG_MAX_LENGTH[input.kind],
  );
  const next = new Set([...skipped, slug]);
  if (await isOccupied(slug)) {
    return claimFirstFree(session, input, isOccupied, next);
  }
  const claim = await claimSlug(session, { ...input, slug });
  return claim.kind === "taken"
    ? claimFirstFree(session, input, isOccupied, next)
    : slug;
}

export async function claimFreeSlug(
  session: MongoSession,
  input: Omit<NewSlugClaim, "slug"> & { readonly slugBase: string },
  isOccupied: SlugOccupied,
): Promise<string> {
  const max = SHARE_SLUG_MAX_LENGTH[input.kind];
  const prefix = input.slugBase.slice(0, Math.max(0, max - SUFFIX_ROOM));
  const rows = await ShareSlug.find({
    kind: input.kind,
    scope: input.scope,
    slug: { $regex: `^${escapeRegExp(prefix)}` },
  })
    .session(session)
    .select("slug -_id")
    .lean<readonly { readonly slug: string }[]>();
  return claimFirstFree(
    session,
    input,
    isOccupied,
    new Set(rows.map((row) => row.slug)),
  );
}

function resolveClaim(session: MongoSession) {
  return async (target: SlugClaimTarget): Promise<SlugClaimRecord | null> => {
    const row = await findClaim(session, target);
    return row === null ? null : toClaimRecord(row);
  };
}

function releaseProjectSlugs(session: MongoSession) {
  return async (projectIds: readonly string[]): Promise<void> => {
    await ShareSlug.deleteMany(
      {
        kind: "project",
        targetId: { $in: projectIds.map((id) => new Types.ObjectId(id)) },
      },
      sessionOptions(session),
    );
  };
}

export function createMongoShareSlugs(
  session: MongoSession,
): ShareSlugsRepository {
  return {
    claim: (input) => claimSlug(session, input),
    resolve: resolveClaim(session),
    releaseProjectSlugs: releaseProjectSlugs(session),
  };
}
