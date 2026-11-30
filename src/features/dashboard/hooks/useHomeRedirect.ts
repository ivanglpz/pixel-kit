import {
  buildOrganizationHref,
  resolveHomeOrganization,
} from "@/utils/organizationRoutes";
import { useIsMutating } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { useLastOrganization } from "@/hooks/useLastOrganization";
import { useOrganizations } from "@/hooks/useOrganizations";
import { CREATE_ORGANIZATION_MUTATION_KEY } from "@/hooks/useOrganizationMutations";

export type HomeRedirect =
  | { readonly kind: "pending" }
  | { readonly kind: "error"; readonly retry: () => void }
  | { readonly kind: "no-organization" };

export function useHomeRedirect(): HomeRedirect {
  const router = useRouter();
  const organizations = useOrganizations();
  const lastOrganizationId = useLastOrganization();
  const isCreatingOrganization =
    useIsMutating({ mutationKey: [CREATE_ORGANIZATION_MUTATION_KEY] }) > 0;

  const target =
    organizations.isSuccess && !isCreatingOrganization
      ? resolveHomeOrganization(organizations.data, lastOrganizationId)
      : null;
  const targetId = target?._id ?? null;

  useEffect(() => {
    if (targetId === null) return;
    void router.replace(buildOrganizationHref(targetId));
  }, [router, targetId]);

  if (organizations.isError) {
    return { kind: "error", retry: () => void organizations.refetch() };
  }
  if (organizations.isPending || targetId !== null) return { kind: "pending" };
  if (isCreatingOrganization && organizations.data.length > 0) {
    return { kind: "pending" };
  }
  return { kind: "no-organization" };
}
