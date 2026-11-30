import { organizationsQueryOptions } from "@/hooks/useOrganizations";
import { hasSessionCookie } from "@/hooks/useSessionState";
import { useQuery } from "@tanstack/react-query";

export function useIsOrganizationMember(
  organizationId: string | null,
): boolean {
  const { data: organizations } = useQuery({
    ...organizationsQueryOptions(),
    enabled: organizationId !== null && hasSessionCookie(),
    retry: false,
  });

  return (
    organizations?.some(
      (organization) => organization._id === organizationId,
    ) ?? false
  );
}
