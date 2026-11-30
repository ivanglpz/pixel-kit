export interface GuestTabsClose {
  readonly tabs: readonly string[];
  readonly activeId: string | null;
}

export function openGuestTab(
  tabs: readonly string[],
  projectId: string,
): readonly string[] {
  return tabs.includes(projectId) ? tabs : [...tabs, projectId];
}

function pickNeighbor(
  tabs: readonly string[],
  closedIndex: number,
): string | null {
  return tabs.at(closedIndex) ?? tabs.at(closedIndex - 1) ?? null;
}

export function closeGuestTab(
  tabs: readonly string[],
  projectId: string,
  activeId: string | null,
): GuestTabsClose {
  const closedIndex = tabs.indexOf(projectId);
  if (closedIndex === -1) return { tabs, activeId };
  const remaining = tabs.filter((id) => id !== projectId);
  if (activeId !== projectId) return { tabs: remaining, activeId };
  return { tabs: remaining, activeId: pickNeighbor(remaining, closedIndex) };
}

export function pruneGuestTabs(
  tabs: readonly string[],
  existingIds: readonly string[],
): readonly string[] {
  const kept = tabs.filter((id) => existingIds.includes(id));
  return kept.length === tabs.length ? tabs : kept;
}
