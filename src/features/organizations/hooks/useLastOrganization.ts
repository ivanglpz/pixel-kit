import { useStore } from "@/hooks/useStore";
import { lastOrganizationStore } from "@/features/organizations/stores/last-organization";
import { useEffect } from "react";

export type OrganizationAvailability = "pending" | "available" | "unavailable";

export function useLastOrganization(): string | null {
  return useStore(lastOrganizationStore);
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
