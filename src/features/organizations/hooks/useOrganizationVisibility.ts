import type {
  UpdateOrganizationVisibilityInput,
  VisibilityErrorReason,
} from "@/features/organizations/services/organizations";
import {
  fetchOrganizationVisibility,
  updateOrganizationVisibility,
  VisibilityUpdateError,
} from "@/features/organizations/services/organizations";
import type { OrganizationVisibility } from "@/domain/organization-visibility";
import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { track } from "@/analytics/client";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

export const ORGANIZATION_VISIBILITY_QUERY_KEY = "organization-visibility";

const ORGANIZATION_VISIBILITY_STALE_TIME_MS = 30 * 1000;

export type VisibilityUpdateErrorKind =
  | Exclude<VisibilityErrorReason, null>
  | "failed";

export function toAvailableAt(error: Error | null): string | null {
  return error instanceof VisibilityUpdateError ? error.availableAt : null;
}

export function toVisibilityUpdateErrorKind(
  error: Error | null,
): VisibilityUpdateErrorKind | null {
  if (error === null) return null;
  return error instanceof VisibilityUpdateError && error.reason !== null
    ? error.reason
    : "failed";
}

export function useOrganizationVisibility(organizationId: string | null) {
  return useQuery({
    queryKey: [ORGANIZATION_VISIBILITY_QUERY_KEY, organizationId],
    queryFn:
      organizationId === null
        ? skipToken
        : ({ signal }) => fetchOrganizationVisibility(organizationId, signal),
    staleTime: ORGANIZATION_VISIBILITY_STALE_TIME_MS,
  });
}

export function useUpdateOrganizationVisibility(organizationId: string) {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (
      input: Omit<UpdateOrganizationVisibilityInput, "organizationId">,
    ) => updateOrganizationVisibility({ organizationId, ...input }),
    onSuccess: (visibility) => {
      queryClient.setQueryData<OrganizationVisibility>(
        [ORGANIZATION_VISIBILITY_QUERY_KEY, organizationId],
        visibility,
      );
      track("organization_visibility_saved", { isPublic: visibility.isPublic });
      toast.success(
        visibility.isPublic
          ? t("organizationPublished")
          : t("organizationSettingsSaved"),
      );
    },
    onError: (error) => {
      const reason = toVisibilityUpdateErrorKind(error);
      if (reason !== null) track("organization_visibility_failed", { reason });
    },
  });

  return {
    save: mutation.mutate,
    reset: mutation.reset,
    isPending: mutation.isPending,
    errorKind: toVisibilityUpdateErrorKind(mutation.error),
    errorAvailableAt: toAvailableAt(mutation.error),
  };
}
