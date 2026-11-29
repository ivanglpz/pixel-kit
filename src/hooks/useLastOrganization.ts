import { lastOrganizationStore } from "@/stores/lastOrganization";
import { useEffect, useSyncExternalStore } from "react";

export type OrganizationAvailability = "pending" | "available" | "unavailable";

export function useLastOrganization(): string | null {
  return useSyncExternalStore(
    lastOrganizationStore.subscribe,
    lastOrganizationStore.getSnapshot,
    lastOrganizationStore.getServerSnapshot,
  );
}

export function useRememberOrganization(
  organizationId: string | null,
  availability: OrganizationAvailability,
) {
  useEffect(() => {
    if (organizationId === null) return;
    if (availability === "available") {
      lastOrganizationStore.remember(organizationId);
    }
    if (availability === "unavailable") {
      lastOrganizationStore.forget(organizationId);
    }
  }, [organizationId, availability]);
}
