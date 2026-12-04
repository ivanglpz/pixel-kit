import {
  SHARE_SLUG_MAX_LENGTH,
  pickFreeSlug,
  suggestShareSlug,
  type ShareSlugKind,
} from "./share-slug";

export interface BackfillRow {
  readonly id: string;
  readonly name: string;
  readonly slug: string | null;
  readonly createdAt: Date | null;
}

export interface BackfillProjectRow extends BackfillRow {
  readonly organizationId: string;
}

export interface BackfillClaim {
  readonly kind: ShareSlugKind;
  readonly scope: string;
  readonly slug: string;
}

export interface SlugAssignment {
  readonly kind: ShareSlugKind;
  readonly scope: string;
  readonly targetId: string;
  readonly slug: string;
}

export interface SlugBackfillPlan {
  readonly organizations: readonly SlugAssignment[];
  readonly projects: readonly SlugAssignment[];
}

const ORGANIZATION_SCOPE = "";

function createdAtOf(row: BackfillRow): number {
  return row.createdAt === null
    ? Number.MAX_SAFE_INTEGER
    : row.createdAt.getTime();
}

function byAge(a: BackfillRow, b: BackfillRow): number {
  return createdAtOf(a) - createdAtOf(b) || a.id.localeCompare(b.id);
}

function takenIn(
  kind: ShareSlugKind,
  scope: string,
  rows: readonly BackfillRow[],
  claims: readonly BackfillClaim[],
): ReadonlySet<string> {
  return new Set([
    ...claims
      .filter((claim) => claim.kind === kind && claim.scope === scope)
      .map((claim) => claim.slug),
    ...rows.flatMap((row) => (row.slug === null ? [] : [row.slug])),
  ]);
}

function assignScope(
  kind: ShareSlugKind,
  scope: string,
  rows: readonly BackfillRow[],
  claims: readonly BackfillClaim[],
): readonly SlugAssignment[] {
  const max = SHARE_SLUG_MAX_LENGTH[kind];
  return rows
    .filter((row) => row.slug === null)
    .toSorted(byAge)
    .reduce<{
      readonly taken: ReadonlySet<string>;
      readonly assigned: readonly SlugAssignment[];
    }>(
      (state, row) => {
        const slug = pickFreeSlug(
          suggestShareSlug(kind, row.name),
          state.taken,
          max,
        );
        return {
          taken: new Set([...state.taken, slug]),
          assigned: [
            ...state.assigned,
            { kind, scope, targetId: row.id, slug },
          ],
        };
      },
      { taken: takenIn(kind, scope, rows, claims), assigned: [] },
    ).assigned;
}

export function planSlugBackfill(
  rows: {
    readonly organizations: readonly BackfillRow[];
    readonly projects: readonly BackfillProjectRow[];
  },
  claims: readonly BackfillClaim[],
): SlugBackfillPlan {
  return {
    organizations: assignScope(
      "organization",
      ORGANIZATION_SCOPE,
      rows.organizations,
      claims,
    ),
    projects: [
      ...Map.groupBy(rows.projects, (row) => row.organizationId),
    ].flatMap(([organizationId, group]) =>
      assignScope("project", organizationId, group, claims),
    ),
  };
}
