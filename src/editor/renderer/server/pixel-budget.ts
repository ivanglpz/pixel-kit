export interface PixelBudgetEntry {
  readonly pixels: number;
}

export type PixelBudgetPick<T extends PixelBudgetEntry> =
  | { readonly kind: "decode"; readonly entry: T }
  | { readonly kind: "over-budget"; readonly entry: T };

interface BudgetState<T extends PixelBudgetEntry> {
  readonly used: number;
  readonly picks: readonly PixelBudgetPick<T>[];
}

export function pickWithinPixelBudget<T extends PixelBudgetEntry>(
  entries: readonly T[],
  budget: number,
): readonly PixelBudgetPick<T>[] {
  const initial: BudgetState<T> = { used: 0, picks: [] };
  return entries.reduce<BudgetState<T>>((state, entry) => {
    const used = state.used + entry.pixels;
    return used <= budget
      ? { used, picks: [...state.picks, { kind: "decode", entry }] }
      : {
          used: state.used,
          picks: [...state.picks, { kind: "over-budget", entry }],
        };
  }, initial).picks;
}
