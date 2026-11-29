import type { OrganizationSummary } from "@/services/organizations";
import {
  createOrganization,
  OrganizationNameRejectedError,
} from "@/services/organizations";
import { lastOrganizationStore } from "@/stores/lastOrganization";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import { addOrganization } from "@/utils/organizations";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { ORGANIZATIONS_QUERY_KEY } from "./useOrganizations";

export const CREATE_ORGANIZATION_MUTATION_KEY = "create-organization";

export type CreateOrganizationErrorKind = "invalid-name" | "failed";

function toCreateOrganizationErrorKind(
  error: Error | null,
): CreateOrganizationErrorKind | null {
  if (error === null) return null;
  return error instanceof OrganizationNameRejectedError
    ? "invalid-name"
    : "failed";
}

export function useCreateOrganization() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: [CREATE_ORGANIZATION_MUTATION_KEY],
    mutationFn: createOrganization,
    onSuccess: async (organization) => {
      queryClient.setQueryData<readonly OrganizationSummary[]>(
        [ORGANIZATIONS_QUERY_KEY],
        (current) =>
          current === undefined
            ? current
            : addOrganization(current, organization),
      );
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATIONS_QUERY_KEY],
      });
      lastOrganizationStore.remember(organization._id);
      toast.success("Organization created");
      await router
        .push(buildOrganizationHref(organization._id))
        .catch(() => false);
    },
  });

  return {
    create: mutation.mutate,
    isPending: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorKind: toCreateOrganizationErrorKind(mutation.error),
  };
}
