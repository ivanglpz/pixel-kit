const FREE_SLUG_CHANGES = 3;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const COOLDOWN_DAYS_AFTER_FREE = [10, 15] as const;

const LONG_COOLDOWN_DAYS = 30;

export type SlugCooldownDecision =
  | { readonly kind: "allowed" }
  | { readonly kind: "wait"; readonly availableAt: Date };

function cooldownDays(changeCount: number): number {
  return (
    COOLDOWN_DAYS_AFTER_FREE[changeCount - FREE_SLUG_CHANGES] ??
    LONG_COOLDOWN_DAYS
  );
}

export function nextSlugChangeAllowedAt(
  changeCount: number,
  lastChangedAt: Date | null,
): Date | null {
  if (lastChangedAt === null || changeCount < FREE_SLUG_CHANGES) return null;
  return new Date(
    lastChangedAt.getTime() + cooldownDays(changeCount) * MILLISECONDS_PER_DAY,
  );
}

export function checkSlugCooldown(
  now: Date,
  changeCount: number,
  lastChangedAt: Date | null,
): SlugCooldownDecision {
  const availableAt = nextSlugChangeAllowedAt(changeCount, lastChangedAt);
  return availableAt === null || availableAt.getTime() <= now.getTime()
    ? { kind: "allowed" }
    : { kind: "wait", availableAt };
}
