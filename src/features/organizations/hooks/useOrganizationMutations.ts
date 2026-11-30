import { track } from "@/analytics/client";
import {
  createOrganization,
  OrganizationNameRejectedError,
} from "@/features/organizations/services/organizations";
import { lastOrganizationStore } from "@/features/organizations/stores/last-organization";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import type { OrganizationSummary } from "@/utils/organizations";
import { addOrganization } from "@/utils/organizations";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { ORGANIZATIONS_QUERY_KEY } from "./useOrganizations";
import { useTranslations } from "next-intl";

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
  const t = useTranslations("toasts");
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
      track("organization_created");
      lastOrganizationStore.remember(organization._id);
      toast.success(t("organizationCreated"));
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
