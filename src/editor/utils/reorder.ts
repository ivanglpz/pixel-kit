export interface MovedItem {
  readonly id: string;
  readonly index: number;
}

function without(ids: readonly string[], id: string): readonly string[] {
  return ids.filter((candidate) => candidate !== id);
}

function isSameOrder(
  left: readonly string[],
  right: readonly string[],
): boolean {
  return (
    left.length === right.length &&
    left.every((id, index) => id === right[index])
  );
}

export function findMovedItem(
  previousIds: readonly string[],
  nextIds: readonly string[],
): MovedItem | null {
  if (previousIds.length !== nextIds.length) return null;
  const firstDifference = nextIds.findIndex(
    (id, index) => id !== previousIds[index],
  );
  if (firstDifference === -1) return null;

  const movedId =
    [nextIds[firstDifference], previousIds[firstDifference]]
      .flatMap((id) => (id === undefined ? [] : [id]))
      .find((id) =>
        isSameOrder(without(previousIds, id), without(nextIds, id)),
      ) ?? null;
  if (movedId === null) return null;

  return { id: movedId, index: nextIds.indexOf(movedId) };
}
